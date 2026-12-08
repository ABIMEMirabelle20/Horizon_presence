import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../../config.js'
import { generatePassword } from '../../helpers.js'

const router = Router()

router.get('/admin/enseignants', async (req, res) => {
  try {
    const { q } = req.query
    const where = {}
    if (q) {
      const needle = q.trim()
      where.OR = [
        { user: { nom: { contains: needle } } },
        { user: { prenom: { contains: needle } } },
        { matricule: { contains: needle } },
        { specialite: { contains: needle } },
      ]
    }
    const list = await prisma.enseignant.findMany({
      where,
      include: {
        user: true,
        cours: { include: { matiere: true, classe: true } },
      },
      orderBy: { user: { nom: 'asc' } },
    })
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/enseignants', async (req, res) => {
  try {
    const { nom, prenom, email, telephone, matricule, specialite } = req.body
    if (!nom || !prenom || !matricule) {
      return res.status(422).json({ message: 'Nom, prénom et matricule sont requis.' })
    }

    const pwd = generatePassword()
    const hash = await bcrypt.hash(pwd, 10)

    const user = await prisma.user.create({
      data: { nom, prenom, email: email || null, telephone: telephone || null, password: hash, role: 'enseignant' },
    })

    const enseignant = await prisma.enseignant.create({
      data: { userId: user.id, matricule, specialite: specialite || null },
      include: { user: true },
    })

    res.status(201).json({
      enseignant,
      identifiants: [{ nom: `${prenom} ${nom}`, identifiant: email || telephone || matricule, mot_de_passe: pwd }],
    })
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Doublon détecté (email, téléphone ou matricule).' })
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/enseignants/:enseignant', async (req, res) => {
  try {
    const id = Number(req.params.enseignant)
    const { nom, prenom, email, telephone, matricule, specialite, reinitialiser_mot_de_passe, actif } = req.body

    const ens = await prisma.enseignant.findUnique({ where: { id }, include: { user: true } })
    if (!ens) return res.status(404).json({ message: 'Enseignant introuvable.' })

    const userData = {}
    if (nom !== undefined) userData.nom = nom
    if (prenom !== undefined) userData.prenom = prenom
    if (email !== undefined) userData.email = email || null
    if (telephone !== undefined) userData.telephone = telephone || null
    if (actif !== undefined) userData.actif = actif

    const identifiants = []
    if (reinitialiser_mot_de_passe) {
      const pwd = generatePassword()
      userData.password = await bcrypt.hash(pwd, 10)
      await prisma.token.deleteMany({ where: { userId: ens.userId } })
      identifiants.push({
        nom: `${ens.user.prenom} ${ens.user.nom}`,
        identifiant: ens.user.email || ens.user.telephone || ens.matricule,
        mot_de_passe: pwd,
      })
    }

    if (Object.keys(userData).length) {
      await prisma.user.update({ where: { id: ens.userId }, data: userData })
    }

    const ensData = {}
    if (matricule !== undefined) ensData.matricule = matricule
    if (specialite !== undefined) ensData.specialite = specialite || null
    if (Object.keys(ensData).length) {
      await prisma.enseignant.update({ where: { id }, data: ensData })
    }

    const updated = await prisma.enseignant.findUnique({ where: { id }, include: { user: true } })
    res.json({ enseignant: updated, identifiants })
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Doublon détecté.' })
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/enseignants/:enseignant', async (req, res) => {
  try {
    const id = Number(req.params.enseignant)
    const ens = await prisma.enseignant.findUnique({ where: { id } })
    if (!ens) return res.status(404).json({ message: 'Enseignant introuvable.' })
    await prisma.user.delete({ where: { id: ens.userId } })
    res.json({ message: 'Enseignant supprimé.' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
