import { Router } from 'express'
import { prisma } from '../config.js'
import { paginate, statistiques, absencesConsecutives, isoWeekday } from '../helpers.js'

const router = Router()

async function canAccessEleve(user, eleveId) {
  if (user.role === 'admin') return true

  const eleve = await prisma.eleve.findUnique({ where: { id: eleveId } })
  if (!eleve) return false

  if (user.role === 'eleve') {
    const own = await prisma.eleve.findUnique({ where: { userId: user.id } })
    return own?.id === eleveId
  }

  if (user.role === 'parent') {
    const tuteur = await prisma.tuteur.findUnique({ where: { userId: user.id } })
    if (!tuteur) return false
    const link = await prisma.eleveTuteur.findUnique({
      where: { eleveId_tuteurId: { eleveId, tuteurId: tuteur.id } },
    })
    return !!link
  }

  if (user.role === 'enseignant') {
    const ens = await prisma.enseignant.findUnique({ where: { userId: user.id } })
    if (!ens) return false
    const cours = await prisma.cours.findFirst({
      where: { enseignantId: ens.id, classeId: eleve.classeId },
    })
    return !!cours
  }

  return false
}

router.get('/eleves/:eleve/resume', async (req, res) => {
  try {
    const eleveId = Number(req.params.eleve)
    if (!(await canAccessEleve(req.user, eleveId))) {
      return res.status(403).json({ message: 'Accès non autorisé.' })
    }

    const eleve = await prisma.eleve.findUnique({
      where: { id: eleveId },
      include: {
        user: { select: { id: true, nom: true, prenom: true, photo: true } },
        classe: true,
      },
    })
    if (!eleve) return res.status(404).json({ message: 'Élève introuvable.' })

    if (eleve.user) {
      eleve.user.nom_complet = `${eleve.user.prenom} ${eleve.user.nom}`.trim()
      eleve.user.photo_url = eleve.user.photo ? `/storage/photos/${eleve.user.photo}` : null
    }

    const stats = await statistiques(eleveId)
    const absConsec = await absencesConsecutives(eleveId)

    const today = new Date()
    const jour = isoWeekday(today)
    const coursDuJour = await prisma.creneau.findMany({
      where: { cours: { classeId: eleve.classeId }, jourSemaine: jour },
      include: {
        cours: {
          include: {
            matiere: true,
            enseignant: {
              include: { user: { select: { id: true, nom: true, prenom: true } } },
            },
          },
        },
      },
      orderBy: { heureDebut: 'asc' },
    })
    for (const c of coursDuJour) {
      if (c.cours?.enseignant?.user) {
        c.cours.enseignant.user.nom_complet = `${c.cours.enseignant.user.prenom} ${c.cours.enseignant.user.nom}`.trim()
        c.cours.enseignant.user.photo_url = null
      }
    }

    const derniersEcarts = await prisma.presence.findMany({
      where: {
        eleveId,
        statut: { in: ['absent', 'retard'] },
        seance: { statut: 'cloturee' },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        seance: { include: { cours: { include: { matiere: true } } } },
      },
    })

    res.json({
      eleve,
      statistiques: stats,
      absences_consecutives: absConsec,
      cours_du_jour: coursDuJour,
      derniers_ecarts: derniersEcarts,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/eleves/:eleve/emploi-du-temps', async (req, res) => {
  try {
    const eleveId = Number(req.params.eleve)
    if (!(await canAccessEleve(req.user, eleveId))) {
      return res.status(403).json({ message: 'Accès non autorisé.' })
    }

    const eleve = await prisma.eleve.findUnique({
      where: { id: eleveId },
      include: { classe: true },
    })
    if (!eleve) return res.status(404).json({ message: 'Élève introuvable.' })

    const creneaux = await prisma.creneau.findMany({
      where: { cours: { classeId: eleve.classeId } },
      include: {
        cours: {
          include: {
            matiere: true,
            enseignant: {
              include: { user: { select: { id: true, nom: true, prenom: true } } },
            },
          },
        },
      },
      orderBy: [{ jourSemaine: 'asc' }, { heureDebut: 'asc' }],
    })
    for (const c of creneaux) {
      if (c.cours?.enseignant?.user) {
        c.cours.enseignant.user.nom_complet = `${c.cours.enseignant.user.prenom} ${c.cours.enseignant.user.nom}`.trim()
        c.cours.enseignant.user.photo_url = null
      }
    }

    res.json({ classe: eleve.classe, creneaux })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/eleves/:eleve/presences', async (req, res) => {
  try {
    const eleveId = Number(req.params.eleve)
    if (!(await canAccessEleve(req.user, eleveId))) {
      return res.status(403).json({ message: 'Accès non autorisé.' })
    }

    const page = Math.max(1, parseInt(req.query.page) || 1)
    const where = { eleveId, seance: { statut: 'cloturee' } }

    if (req.query.statut) {
      where.statut = { in: req.query.statut.split(',') }
    }
    if (req.query.du || req.query.au) {
      where.seance.date = {}
      if (req.query.du) where.seance.date.gte = new Date(req.query.du)
      if (req.query.au) where.seance.date.lte = new Date(req.query.au)
    }

    const stats = await statistiques(eleveId, req.query.du, req.query.au)

    const all = await prisma.presence.findMany({
      where,
      orderBy: { seance: { date: 'desc' } },
      include: {
        seance: {
          include: {
            cours: {
              include: {
                matiere: true,
                enseignant: {
                  include: { user: { select: { id: true, nom: true, prenom: true } } },
                },
              },
            },
          },
        },
        requetes: { select: { id: true, presenceId: true, statut: true } },
      },
    })

    for (const p of all) {
      if (p.seance?.cours?.enseignant?.user) {
        const u = p.seance.cours.enseignant.user
        u.nom_complet = `${u.prenom} ${u.nom}`.trim()
        u.photo_url = null
      }
    }

    res.json({ statistiques: stats, presences: paginate(all, page, 20) })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/eleves/:eleve/demandes', async (req, res) => {
  try {
    const eleveId = Number(req.params.eleve)
    if (!(await canAccessEleve(req.user, eleveId))) {
      return res.status(403).json({ message: 'Accès non autorisé.' })
    }

    const permissions = await prisma.demandePermission.findMany({
      where: { eleveId },
      orderBy: { createdAt: 'desc' },
      include: {
        demandeur: { select: { id: true, nom: true, prenom: true } },
      },
    })

    const requetes = await prisma.requete.findMany({
      where: { presence: { eleveId } },
      orderBy: { createdAt: 'desc' },
      include: {
        presence: {
          include: { seance: { include: { cours: { include: { matiere: true } } } } },
        },
        demandeur: { select: { id: true, nom: true, prenom: true } },
      },
    })

    res.json({ permissions, requetes })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
