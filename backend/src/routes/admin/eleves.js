import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../../config.js'
import { paginate, generatePassword } from '../../helpers.js'

const router = Router()

async function loadEleve(id) {
  return prisma.eleve.findUnique({
    where: { id },
    include: {
      user: true,
      classe: true,
      tuteurs: { include: { tuteur: { include: { user: true } } } },
    },
  })
}

function formatEleve(e) {
  if (!e) return null
  return {
    ...e,
    tuteurs: e.tuteurs?.map(et => ({
      ...et.tuteur,
      pivot: { lien: et.lien, contact_principal: et.contactPrincipal },
    })),
  }
}

router.get('/admin/eleves', async (req, res) => {
  try {
    const { classe_id, q, page } = req.query
    const parPage = Math.min(Math.max(Number(req.query.per_page) || 20, 1), 1000)
    const where = {}
    if (classe_id) where.classeId = Number(classe_id)
    if (q) {
      const needle = q.trim()
      where.OR = [
        { user: { nom: { contains: needle } } },
        { user: { prenom: { contains: needle } } },
        { matricule: { contains: needle } },
      ]
    }

    const all = await prisma.eleve.findMany({
      where,
      include: {
        user: true,
        classe: true,
        tuteurs: { include: { tuteur: { include: { user: true } } } },
      },
      orderBy: { user: { nom: 'asc' } },
    })

    const formatted = all.map(formatEleve)
    res.json(paginate(formatted, Number(page) || 1, parPage))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/eleves', async (req, res) => {
  try {
    const { nom, prenom, email, telephone, matricule, classe_id, date_naissance, sexe, parent } = req.body
    if (!nom || !prenom || !matricule) {
      return res.status(422).json({ message: 'Nom, prénom et matricule sont requis.' })
    }

    const pwd = generatePassword()
    const hash = await bcrypt.hash(pwd, 10)

    const user = await prisma.user.create({
      data: {
        nom, prenom, email: email || null, telephone: telephone || null,
        password: hash, role: 'eleve',
      },
    })

    const eleve = await prisma.eleve.create({
      data: {
        userId: user.id,
        classeId: classe_id ? Number(classe_id) : null,
        matricule,
        dateNaissance: date_naissance ? new Date(date_naissance) : null,
        sexe: sexe || null,
      },
    })

    const identifiants = [{ nom: `${prenom} ${nom}`, identifiant: email || telephone || matricule, mot_de_passe: pwd }]

    if (parent) {
      const parentResult = await rattacherParent(eleve, parent)
      if (parentResult.identifiants) identifiants.push(parentResult.identifiants)
    }

    const full = formatEleve(await loadEleve(eleve.id))
    res.status(201).json({ eleve: full, identifiants })
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Doublon détecté (email, téléphone ou matricule).' })
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/eleves/:eleve', async (req, res) => {
  try {
    const id = Number(req.params.eleve)
    const { nom, prenom, email, telephone, matricule, classe_id, date_naissance, sexe, reinitialiser_mot_de_passe, actif, parent } = req.body

    const eleve = await prisma.eleve.findUnique({ where: { id }, include: { user: true } })
    if (!eleve) return res.status(404).json({ message: 'Élève introuvable.' })

    const userData = {}
    if (nom !== undefined) userData.nom = nom
    if (prenom !== undefined) userData.prenom = prenom
    if (email !== undefined) userData.email = email || null
    if (telephone !== undefined) userData.telephone = telephone || null
    if (actif !== undefined) userData.actif = actif

    const identifiants = []
    let newPwd = null
    if (reinitialiser_mot_de_passe) {
      newPwd = generatePassword()
      userData.password = await bcrypt.hash(newPwd, 10)
      await prisma.token.deleteMany({ where: { userId: eleve.userId } })
      identifiants.push({
        nom: `${eleve.user.prenom} ${eleve.user.nom}`,
        identifiant: eleve.user.email || eleve.user.telephone || eleve.matricule,
        mot_de_passe: newPwd,
      })
    }

    if (Object.keys(userData).length) {
      await prisma.user.update({ where: { id: eleve.userId }, data: userData })
    }

    const eleveData = {}
    if (matricule !== undefined) eleveData.matricule = matricule
    if (classe_id !== undefined) eleveData.classeId = classe_id ? Number(classe_id) : null
    if (date_naissance !== undefined) eleveData.dateNaissance = date_naissance ? new Date(date_naissance) : null
    if (sexe !== undefined) eleveData.sexe = sexe || null

    if (Object.keys(eleveData).length) {
      await prisma.eleve.update({ where: { id }, data: eleveData })
    }

    if (parent) {
      const parentResult = await rattacherParent({ id, userId: eleve.userId }, parent)
      if (parentResult.identifiants) identifiants.push(parentResult.identifiants)
    }

    const full = formatEleve(await loadEleve(id))
    res.json({ eleve: full, identifiants })
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Doublon détecté.' })
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/eleves/:eleve', async (req, res) => {
  try {
    const id = Number(req.params.eleve)
    const eleve = await prisma.eleve.findUnique({ where: { id } })
    if (!eleve) return res.status(404).json({ message: 'Élève introuvable.' })
    await prisma.user.delete({ where: { id: eleve.userId } })
    res.json({ message: 'Élève supprimé.' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/eleves/:eleve/tuteurs/:tuteur', async (req, res) => {
  try {
    const eleveId = Number(req.params.eleve)
    const tuteurId = Number(req.params.tuteur)
    await prisma.eleveTuteur.deleteMany({ where: { eleveId, tuteurId } })
    const full = formatEleve(await loadEleve(eleveId))
    res.json(full)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

async function rattacherParent(eleve, parentData) {
  const { nom, prenom, telephone, email, lien } = parentData
  let parentUser = null

  if (email) parentUser = await prisma.user.findUnique({ where: { email } })
  if (!parentUser && telephone) parentUser = await prisma.user.findUnique({ where: { telephone } })

  let identifiants = null
  if (!parentUser) {
    const pwd = generatePassword()
    const hash = await bcrypt.hash(pwd, 10)
    parentUser = await prisma.user.create({
      data: { nom, prenom, email: email || null, telephone: telephone || null, password: hash, role: 'parent' },
    })
    identifiants = { nom: `${prenom} ${nom}`, identifiant: email || telephone, mot_de_passe: pwd }
  }

  let tuteur = await prisma.tuteur.findUnique({ where: { userId: parentUser.id } })
  if (!tuteur) {
    tuteur = await prisma.tuteur.create({ data: { userId: parentUser.id, profession: 'Non renseigné' } })
  }

  const existing = await prisma.eleveTuteur.findUnique({
    where: { eleveId_tuteurId: { eleveId: eleve.id, tuteurId: tuteur.id } },
  })
  if (!existing) {
    await prisma.eleveTuteur.create({
      data: { eleveId: eleve.id, tuteurId: tuteur.id, lien: lien || 'tuteur', contactPrincipal: true },
    })
  }

  return { identifiants }
}

export default router
