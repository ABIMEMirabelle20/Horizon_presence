import { Router } from 'express'
import { prisma } from '../../config.js'

const router = Router()

async function getParametresResponse() {
  const [parametres, annees_scolaires] = await Promise.all([
    prisma.parametre.findMany(),
    prisma.anneeScolaire.findMany({
      include: { _count: { select: { classes: true } } },
      orderBy: { dateDebut: 'desc' },
    }),
  ])
  return { parametres, annees_scolaires }
}

router.get('/admin/parametres', async (req, res) => {
  try {
    res.json(await getParametresResponse())
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/parametres', async (req, res) => {
  try {
    const allowed = [
      'seuil_absences_successives', 'tolerance_retard_minutes', 'duree_validite_qr_minutes',
      'etablissement_nom', 'etablissement_devise', 'etablissement_adresse', 'etablissement_telephone',
      'etablissement_email', 'etablissement_site', 'preferences_notifications', 'preferences_securite',
    ]
    for (const cle of allowed) {
      if (req.body[cle] !== undefined) {
        await prisma.parametre.upsert({
          where: { cle },
          update: { valeur: typeof req.body[cle] === 'object' ? JSON.stringify(req.body[cle]) : String(req.body[cle]) },
          create: { cle, valeur: typeof req.body[cle] === 'object' ? JSON.stringify(req.body[cle]) : String(req.body[cle]) },
        })
      }
    }
    res.json(await getParametresResponse())
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/annees-scolaires', async (req, res) => {
  try {
    const { libelle, date_debut, date_fin } = req.body
    if (!libelle || !date_debut || !date_fin) {
      return res.status(422).json({ message: 'Libellé, date début et date fin sont requis.' })
    }

    const anyActive = await prisma.anneeScolaire.findFirst({ where: { active: true } })
    const annee = await prisma.anneeScolaire.create({
      data: {
        libelle,
        dateDebut: new Date(date_debut),
        dateFin: new Date(date_fin),
        active: !anyActive,
      },
    })
    res.status(201).json(annee)
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Ce libellé existe déjà.' })
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/annees-scolaires/:annee', async (req, res) => {
  try {
    const { libelle, date_debut, date_fin } = req.body
    if (!libelle || !date_debut || !date_fin) {
      return res.status(422).json({ message: 'Libellé, date début et date fin sont requis.' })
    }
    if (date_debut >= date_fin) return res.status(422).json({ message: 'La fin doit suivre le début.' })
    const annee = await prisma.anneeScolaire.update({
      where: { id: Number(req.params.annee) },
      data: { libelle, dateDebut: new Date(date_debut), dateFin: new Date(date_fin) },
    })
    res.json(annee)
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Année scolaire introuvable.' })
    if (err.code === 'P2002') return res.status(422).json({ message: 'Ce libellé existe déjà.' })
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/annees-scolaires/:annee/activer', async (req, res) => {
  try {
    const id = Number(req.params.annee)
    await prisma.$transaction([
      prisma.anneeScolaire.updateMany({ data: { active: false } }),
      prisma.anneeScolaire.update({ where: { id }, data: { active: true } }),
    ])
    res.json(await getParametresResponse())
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Année scolaire introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

export default router
