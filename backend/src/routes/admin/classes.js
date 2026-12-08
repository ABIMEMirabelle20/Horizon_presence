import { Router } from 'express'
import { prisma } from '../../config.js'

const router = Router()

router.get('/admin/classes', async (req, res) => {
  try {
    let anneeScolaireId = req.query.annee_scolaire_id ? Number(req.query.annee_scolaire_id) : null
    if (!anneeScolaireId) {
      const active = await prisma.anneeScolaire.findFirst({ where: { active: true } })
      anneeScolaireId = active?.id
    }
    const where = anneeScolaireId ? { anneeScolaireId } : {}
    const classes = await prisma.classe.findMany({
      where,
      include: { anneeScolaire: true, _count: { select: { eleves: true, cours: true } } },
      orderBy: { nom: 'asc' },
    })
    const depuis = new Date()
    depuis.setDate(depuis.getDate() - 30)
    const avecTaux = []
    for (const c of classes) {
      const presences = await prisma.presence.findMany({
        where: { seance: { statut: 'cloturee', date: { gte: depuis }, cours: { classeId: c.id } } },
        select: { statut: true },
      })
      const comptes = presences.filter(p => p.statut !== 'excuse')
      const presents = comptes.filter(p => p.statut === 'present' || p.statut === 'retard').length
      avecTaux.push({ ...c, taux_presence_30j: comptes.length ? Math.round((presents / comptes.length) * 1000) / 10 : null })
    }
    res.json(avecTaux)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/classes', async (req, res) => {
  try {
    const { nom, niveau, annee_scolaire_id } = req.body
    if (!nom || !niveau) return res.status(422).json({ message: 'Nom et niveau sont requis.' })

    let asId = annee_scolaire_id ? Number(annee_scolaire_id) : null
    if (!asId) {
      const active = await prisma.anneeScolaire.findFirst({ where: { active: true } })
      asId = active?.id
    }
    if (!asId) return res.status(422).json({ message: 'Aucune année scolaire active.' })

    const classe = await prisma.classe.create({
      data: { nom, niveau, anneeScolaireId: asId },
      include: { _count: { select: { eleves: true, cours: true } } },
    })
    res.status(201).json(classe)
  } catch (err) {
    if (err.code === 'P2002') return res.status(422).json({ message: 'Cette classe existe déjà pour cette année.' })
    res.status(500).json({ message: err.message })
  }
})

router.put('/admin/classes/:classe', async (req, res) => {
  try {
    const id = Number(req.params.classe)
    const { nom, niveau } = req.body
    const data = {}
    if (nom !== undefined) data.nom = nom
    if (niveau !== undefined) data.niveau = niveau
    const classe = await prisma.classe.update({
      where: { id },
      data,
      include: { _count: { select: { eleves: true, cours: true } } },
    })
    res.json(classe)
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Classe introuvable.' })
    if (err.code === 'P2002') return res.status(422).json({ message: 'Cette classe existe déjà pour cette année.' })
    res.status(500).json({ message: err.message })
  }
})

router.delete('/admin/classes/:classe', async (req, res) => {
  try {
    const id = Number(req.params.classe)
    const elevesCount = await prisma.eleve.count({ where: { classeId: id } })
    if (elevesCount > 0) return res.status(422).json({ message: 'Impossible de supprimer une classe qui contient des élèves.' })

    const seancesCount = await prisma.seance.count({ where: { cours: { classeId: id } } })
    if (seancesCount > 0) return res.status(422).json({ message: 'Impossible de supprimer une classe qui a des séances.' })

    await prisma.classe.delete({ where: { id } })
    res.json({ message: 'Classe supprimée.' })
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Classe introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

export default router
