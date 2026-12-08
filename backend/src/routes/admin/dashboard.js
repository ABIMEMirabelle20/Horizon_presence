import { Router } from 'express'
import { prisma } from '../../config.js'
import { planifierJour, depuisComptes } from '../../helpers.js'

const router = Router()

router.get('/admin/tableau-de-bord', async (req, res) => {
  try {
    await planifierJour(new Date())

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10)
    const todayStart = new Date(dateStr)
    const todayEnd = new Date(dateStr + 'T23:59:59.999Z')

    const [eleves, enseignants, classesCount] = await Promise.all([
      prisma.eleve.count(),
      prisma.enseignant.count(),
      prisma.classe.count(),
    ])

    const seancesToday = await prisma.seance.findMany({
      where: { date: { gte: todayStart, lte: todayEnd } },
      select: { statut: true },
    })
    const seances_du_jour = {
      planifiees: seancesToday.filter(s => s.statut === 'planifiee').length,
      ouvertes: seancesToday.filter(s => s.statut === 'ouverte').length,
      cloturees: seancesToday.filter(s => s.statut === 'cloturee').length,
    }

    const absentsToday = await prisma.presence.findMany({
      where: {
        statut: 'absent',
        seance: { date: { gte: todayStart, lte: todayEnd } },
      },
      select: { eleveId: true },
      distinct: ['eleveId'],
    })

    // Élèves distincts par statut parmi les appels du jour (un élève compte une fois par statut)
    const presencesToday = await prisma.presence.findMany({
      where: { seance: { date: { gte: todayStart, lte: todayEnd }, statut: { in: ['ouverte', 'cloturee'] } } },
      select: { eleveId: true, statut: true },
    })
    const distinct = (statut) => new Set(presencesToday.filter(p => p.statut === statut).map(p => p.eleveId)).size
    const jour = { presents: distinct('present'), retards: distinct('retard'), absents: distinct('absent') }

    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const allPresences30 = await prisma.presence.findMany({
      where: { seance: { statut: 'cloturee', date: { gte: thirtyDaysAgo } } },
      select: { statut: true },
    })
    const comptes30 = {}
    for (const p of allPresences30) comptes30[p.statut] = (comptes30[p.statut] || 0) + 1

    const classes = await prisma.classe.findMany({
      select: { id: true, nom: true },
    })
    const classesWithStats = []
    for (const c of classes) {
      const presences = await prisma.presence.findMany({
        where: { seance: { statut: 'cloturee', cours: { classeId: c.id }, date: { gte: thirtyDaysAgo } } },
        select: { statut: true },
      })
      const comptes = {}
      for (const p of presences) comptes[p.statut] = (comptes[p.statut] || 0) + 1
      classesWithStats.push({ ...c, statistiques: depuisComptes(comptes) })
    }

    const [permCount, reqCount] = await Promise.all([
      prisma.demandePermission.count({ where: { statut: 'en_attente' } }),
      prisma.requete.count({ where: { statut: 'en_attente' } }),
    ])

    const alertes = await prisma.alerteAbsence.findMany({
      where: { statut: { not: 'traitee' } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        eleve: {
          include: {
            user: { select: { id: true, nom: true, prenom: true, photo: true } },
            classe: true,
          },
        },
      },
    })

    res.json({
      effectifs: { eleves, enseignants, classes: classesCount },
      seances_du_jour,
      absents_du_jour: absentsToday.length,
      jour,
      statistiques_30_jours: depuisComptes(comptes30),
      classes: classesWithStats,
      demandes_en_attente: permCount + reqCount,
      alertes,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/admin/badges', async (req, res) => {
  try {
    const [unread, permissions, requetes, openAlerts] = await Promise.all([
      prisma.notification.count({ where: { userId: req.user.id, readAt: null } }),
      prisma.demandePermission.count({ where: { statut: 'en_attente' } }),
      prisma.requete.count({ where: { statut: 'en_attente' } }),
      prisma.alerteAbsence.count({ where: { statut: { not: 'traitee' } } }),
    ])
    res.json({ unread, pendingRequests: permissions + requetes, openAlerts })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
