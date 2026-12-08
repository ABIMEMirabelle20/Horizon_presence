import { Router } from 'express'
import { prisma } from '../config.js'
import { role } from '../middleware/auth.js'
import { planifierJour, statistiques, absencesConsecutives, isoWeekday, paginate, userJson } from '../helpers.js'

const router = Router()

router.get('/enseignant/tableau-de-bord', role('enseignant'), async (req, res) => {
  try {
    await planifierJour(new Date())

    const enseignant = await prisma.enseignant.findUnique({
      where: { userId: req.user.id },
      include: { cours: true },
    })
    if (!enseignant) return res.status(404).json({ message: 'Profil enseignant introuvable.' })

    const coursIds = enseignant.cours.map(c => c.id)
    const today = new Date().toISOString().slice(0, 10)

    const seances = await prisma.seance.findMany({
      where: { coursId: { in: coursIds }, date: new Date(today) },
      include: {
        cours: { include: { matiere: true, classe: true } },
        presences: true,
      },
      orderBy: { heureDebut: 'asc' },
    })

    const seances_du_jour = seances.map(s => ({
      ...s,
      presences: undefined,
      nb_eleves: s.presences.length,
      nb_presents: s.presences.filter(p => p.statut === 'present' || p.statut === 'retard').length,
    }))

    const classeIds = [...new Set(enseignant.cours.map(c => c.classeId))]
    const nb_classes = classeIds.length
    const nb_eleves = await prisma.eleve.count({ where: { classeId: { in: classeIds } } })

    const du30 = new Date()
    du30.setDate(du30.getDate() - 30)
    const statistiques_30_jours = await statistiques(null, du30.toISOString().slice(0, 10), today, coursIds)

    const absences_recentes = await prisma.presence.findMany({
      where: { statut: 'absent', seance: { coursId: { in: coursIds }, statut: 'cloturee' } },
      include: {
        eleve: { include: { user: { select: { id: true, nom: true, prenom: true, photo: true } } } },
        seance: { include: { cours: { include: { matiere: true, classe: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    })

    res.json({
      seances_du_jour,
      nb_classes,
      nb_eleves,
      statistiques_30_jours,
      absences_recentes: absences_recentes.map(p => ({
        ...p,
        eleve: { ...p.eleve, user: { ...p.eleve.user, nom_complet: `${p.eleve.user.prenom} ${p.eleve.user.nom}`.trim(), photo_url: p.eleve.user.photo ? `/storage/photos/${p.eleve.user.photo}` : null } },
      })),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/enseignant/classes', role('enseignant'), async (req, res) => {
  try {
    const enseignant = await prisma.enseignant.findUnique({
      where: { userId: req.user.id },
      include: { cours: true },
    })
    if (!enseignant) return res.status(404).json({ message: 'Profil enseignant introuvable.' })

    const classeIds = [...new Set(enseignant.cours.map(c => c.classeId))]
    const classes = await prisma.classe.findMany({
      where: { id: { in: classeIds } },
      include: {
        _count: { select: { eleves: true } },
        cours: {
          where: { enseignantId: enseignant.id },
          include: { matiere: true },
        },
      },
      orderBy: { nom: 'asc' },
    })
    res.json(classes)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/enseignant/emploi-du-temps', role('enseignant'), async (req, res) => {
  try {
    const enseignant = await prisma.enseignant.findUnique({
      where: { userId: req.user.id },
      include: { cours: true },
    })
    if (!enseignant) return res.status(404).json({ message: 'Profil enseignant introuvable.' })

    const coursIds = enseignant.cours.map(c => c.id)
    const creneaux = await prisma.creneau.findMany({
      where: { coursId: { in: coursIds } },
      include: { cours: { include: { matiere: true, classe: true } } },
      orderBy: [{ jourSemaine: 'asc' }, { heureDebut: 'asc' }],
    })
    res.json({ creneaux })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/classes/:classe/eleves', role('admin', 'enseignant'), async (req, res) => {
  try {
    const classeId = Number(req.params.classe)
    const { du, au } = req.query

    const classe = await prisma.classe.findUnique({
      where: { id: classeId },
      include: { anneeScolaire: true },
    })
    if (!classe) return res.status(404).json({ message: 'Classe introuvable.' })

    let coursIds = null
    if (req.user.role === 'enseignant') {
      const enseignant = await prisma.enseignant.findUnique({ where: { userId: req.user.id }, include: { cours: true } })
      coursIds = enseignant?.cours.filter(c => c.classeId === classeId).map(c => c.id) || []
    }

    const eleves = await prisma.eleve.findMany({
      where: { classeId },
      include: { user: { select: { id: true, nom: true, prenom: true, photo: true } } },
    })

    const result = []
    for (const eleve of eleves) {
      const stats = await statistiques(eleve.id, du, au, coursIds)
      const absConsec = await absencesConsecutives(eleve.id)
      result.push({
        id: eleve.id,
        matricule: eleve.matricule,
        user: { ...eleve.user, nom_complet: `${eleve.user.prenom} ${eleve.user.nom}`.trim(), photo_url: eleve.user.photo ? `/storage/photos/${eleve.user.photo}` : null },
        statistiques: stats,
        absences_consecutives: absConsec,
      })
    }

    result.sort((a, b) => (a.user.nom + a.user.prenom).localeCompare(b.user.nom + b.user.prenom, 'fr'))

    res.json({ classe, eleves: result })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
