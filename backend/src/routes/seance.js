import { Router } from 'express'
import { prisma, getParametre } from '../config.js'
import { role } from '../middleware/auth.js'
import { planifierJour, randomToken, paginate, absencesConsecutives, creerAlerteAbsences } from '../helpers.js'

const router = Router()

router.get('/seances', role('admin', 'enseignant'), async (req, res) => {
  try {
    const { du, au } = req.query
    const dateStr = req.query.date || new Date().toISOString().slice(0, 10)
    const classeId = req.query.classe_id ? Number(req.query.classe_id) : null

    // Plage de dates (supervision) ou journée unique (appel quotidien)
    let where
    if (du || au) {
      where = { date: {} }
      if (du) where.date.gte = new Date(du)
      if (au) where.date.lte = new Date(au)
    } else {
      await planifierJour(new Date(dateStr))
      where = { date: new Date(dateStr) }
    }
    if (classeId) where.cours = { classeId }

    if (req.user.role === 'enseignant') {
      const ens = await prisma.enseignant.findUnique({ where: { userId: req.user.id } })
      if (!ens) return res.json([])
      where.cours = { ...where.cours, enseignantId: ens.id }
    }

    const seances = await prisma.seance.findMany({
      where,
      include: {
        cours: { include: { matiere: true, classe: true, enseignant: { include: { user: { select: { id: true, nom: true, prenom: true } } } } } },
        creneau: true,
        presences: true,
      },
      orderBy: [{ date: 'desc' }, { heureDebut: 'asc' }],
    })

    res.json(seances.map(s => ({
      ...s,
      presences: undefined,
      nb_eleves: s.presences.length,
      nb_presents: s.presences.filter(p => p.statut === 'present' || p.statut === 'retard').length,
      nb_retards: s.presences.filter(p => p.statut === 'retard').length,
      nb_absents: s.presences.filter(p => p.statut === 'absent').length,
    })))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/seances/historique', role('admin', 'enseignant'), async (req, res) => {
  try {
    const { classe_id, du, au } = req.query
    const where = { statut: 'cloturee' }
    if (classe_id) where.cours = { classeId: Number(classe_id) }
    if (du || au) {
      where.date = {}
      if (du) where.date.gte = new Date(du)
      if (au) where.date.lte = new Date(au)
    }

    if (req.user.role === 'enseignant') {
      const ens = await prisma.enseignant.findUnique({ where: { userId: req.user.id } })
      if (ens) where.cours = { ...where.cours, enseignantId: ens.id }
    }

    const seances = await prisma.seance.findMany({
      where,
      include: {
        cours: { include: { matiere: true, classe: true } },
        presences: true,
      },
      orderBy: { date: 'desc' },
    })

    const items = seances.map(s => ({
      ...s,
      presences: undefined,
      nb_eleves: s.presences.length,
      nb_presents: s.presences.filter(p => p.statut === 'present').length,
      nb_retards: s.presences.filter(p => p.statut === 'retard').length,
      nb_absents: s.presences.filter(p => p.statut === 'absent').length,
      nb_excuses: s.presences.filter(p => p.statut === 'excuse').length,
    }))

    const page = Number(req.query.page) || 1
    res.json(paginate(items, page, 20))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/seances', role('admin', 'enseignant'), async (req, res) => {
  try {
    const { cours_id, date, heure_debut, heure_fin } = req.body
    if (!cours_id || !date || !heure_debut || !heure_fin) {
      return res.status(422).json({ message: 'Tous les champs sont requis.' })
    }

    const cours = await prisma.cours.findUnique({ where: { id: Number(cours_id) } })
    if (!cours) return res.status(404).json({ message: 'Cours introuvable.' })

    if (req.user.role === 'enseignant') {
      const ens = await prisma.enseignant.findUnique({ where: { userId: req.user.id } })
      if (!ens || cours.enseignantId !== ens.id) return res.status(403).json({ message: 'Ce cours ne vous appartient pas.' })
    }

    const seance = await prisma.seance.create({
      data: { coursId: Number(cours_id), date: new Date(date), heureDebut: heure_debut, heureFin: heure_fin },
      include: { cours: { include: { matiere: true, classe: true } } },
    })
    res.status(201).json(seance)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/seances/:seance', role('admin', 'enseignant'), async (req, res) => {
  try {
    const id = Number(req.params.seance)
    const seance = await prisma.seance.findUnique({
      where: { id },
      include: {
        cours: { include: { matiere: true, classe: true, enseignant: { include: { user: { select: { id: true, nom: true, prenom: true } } } } } },
        creneau: true,
        presences: {
          include: { eleve: { include: { user: { select: { id: true, nom: true, prenom: true, photo: true } } } } },
        },
      },
    })
    if (!seance) return res.status(404).json({ message: 'Séance introuvable.' })

    seance.presences.sort((a, b) =>
      (a.eleve.user.nom + a.eleve.user.prenom).localeCompare(b.eleve.user.nom + b.eleve.user.prenom, 'fr')
    )
    const corrections = await prisma.correctionPresence.findMany({ where: { seanceId: id }, orderBy: { createdAt: 'desc' } })
    const auteurs = await prisma.user.findMany({ where: { id: { in: [...new Set(corrections.map(c => c.auteurId))] } }, select: { id: true, nom: true, prenom: true } })
    seance.corrections = corrections.map(c => {
      const a = auteurs.find(u => u.id === c.auteurId)
      return { ...c, auteur: a ? `${a.prenom} ${a.nom}`.trim() : 'Administrateur' }
    })
    res.json(seance)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/seances/:seance/ouvrir', role('admin', 'enseignant'), async (req, res) => {
  try {
    const id = Number(req.params.seance)
    const seance = await prisma.seance.findUnique({
      where: { id },
      include: { cours: { include: { classe: true } } },
    })
    if (!seance) return res.status(404).json({ message: 'Séance introuvable.' })
    if (seance.statut === 'cloturee') return res.status(422).json({ message: 'Séance déjà clôturée.' })

    const dureeQr = Number(await getParametre('duree_validite_qr_minutes', '5'))
    const token = randomToken(64)
    const expireLe = new Date(Date.now() + dureeQr * 60000)

    const updated = await prisma.seance.update({
      where: { id },
      data: {
        statut: 'ouverte',
        ouvertePar: req.user.id,
        ouverteLe: new Date(),
        qrToken: token,
        qrExpireLe: expireLe,
      },
    })

    const eleves = await prisma.eleve.findMany({ where: { classeId: seance.cours.classeId } })

    for (const eleve of eleves) {
      const existing = await prisma.presence.findUnique({
        where: { seanceId_eleveId: { seanceId: id, eleveId: eleve.id } },
      })
      if (existing) continue

      const permission = await prisma.demandePermission.findFirst({
        where: {
          eleveId: eleve.id,
          statut: 'acceptee',
          dateDebut: { lte: seance.date },
          dateFin: { gte: seance.date },
        },
      })

      await prisma.presence.create({
        data: {
          seanceId: id,
          eleveId: eleve.id,
          statut: permission ? 'excuse' : 'absent',
        },
      })
    }

    const full = await prisma.seance.findUnique({
      where: { id },
      include: {
        cours: { include: { matiere: true, classe: true } },
        presences: {
          include: { eleve: { include: { user: { select: { id: true, nom: true, prenom: true, photo: true } } } } },
        },
      },
    })

    res.json({
      seance: full,
      qr: {
        contenu: JSON.stringify({ seance_id: id, token }),
        expire_le: expireLe.toISOString(),
      },
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/seances/:seance/qr', role('admin', 'enseignant'), async (req, res) => {
  try {
    const id = Number(req.params.seance)
    const seance = await prisma.seance.findUnique({ where: { id } })
    if (!seance) return res.status(404).json({ message: 'Séance introuvable.' })
    if (seance.statut !== 'ouverte') return res.status(422).json({ message: 'La séance doit être ouverte.' })

    const dureeQr = Number(await getParametre('duree_validite_qr_minutes', '5'))
    const token = randomToken(64)
    const expireLe = new Date(Date.now() + dureeQr * 60000)

    await prisma.seance.update({
      where: { id },
      data: { qrToken: token, qrExpireLe: expireLe },
    })

    res.json({
      contenu: JSON.stringify({ seance_id: id, token }),
      expire_le: expireLe.toISOString(),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.patch('/seances/:seance/presences', role('admin', 'enseignant'), async (req, res) => {
  try {
    const id = Number(req.params.seance)
    const seance = await prisma.seance.findUnique({ where: { id } })
    if (!seance) return res.status(404).json({ message: 'Séance introuvable.' })
    if (seance.statut !== 'ouverte') return res.status(422).json({ message: 'La séance doit être ouverte.' })

    const { presences } = req.body
    if (!Array.isArray(presences)) return res.status(422).json({ message: 'Format invalide.' })

    for (const { eleve_id, statut } of presences) {
      const data = { statut }
      if (statut === 'present' || statut === 'retard') {
        data.mode = 'manuel'
        data.marqueLe = new Date()
        data.marquePar = req.user.id
      }
      await prisma.presence.updateMany({
        where: { seanceId: id, eleveId: Number(eleve_id) },
        data,
      })
    }

    const all = await prisma.seance.findUnique({
      where: { id },
      include: {
        presences: {
          include: { eleve: { include: { user: { select: { id: true, nom: true, prenom: true } } } } },
        },
      },
    })
    res.json(all.presences)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/seances/:seance/cloturer', role('admin', 'enseignant'), async (req, res) => {
  try {
    const id = Number(req.params.seance)
    const seance = await prisma.seance.findUnique({
      where: { id },
      include: {
        cours: { include: { matiere: true, classe: true } },
        presences: {
          where: { statut: 'absent' },
          include: {
            eleve: {
              include: {
                user: true,
                classe: true,
                tuteurs: { include: { tuteur: { include: { user: true } } } },
              },
            },
          },
        },
      },
    })
    if (!seance) return res.status(404).json({ message: 'Séance introuvable.' })
    if (seance.statut !== 'ouverte') return res.status(422).json({ message: 'La séance doit être ouverte.' })

    await prisma.seance.update({
      where: { id },
      data: { statut: 'cloturee', clotureeeLe: new Date(), qrToken: null, qrExpireLe: null },
    })

    const seuil = Number(await getParametre('seuil_absences_successives', '3'))
    let nbNotified = 0

    for (const pres of seance.presences) {
      const eleve = pres.eleve
      for (const et of eleve.tuteurs) {
        await prisma.notification.create({
          data: {
            userId: et.tuteur.userId,
            type: 'App\\Notifications\\AbsenceEleve',
            data: JSON.stringify({
              type: 'absence',
              presence_id: pres.id,
              eleve_id: eleve.id,
              eleve: `${eleve.user.prenom} ${eleve.user.nom}`,
              classe: seance.cours.classe.nom,
              matiere: seance.cours.matiere.nom,
              date: seance.date.toISOString().slice(0, 10),
              heure_debut: seance.heureDebut,
              heure_fin: seance.heureFin,
            }),
          },
        })
      }
      nbNotified++

      const absConsec = await absencesConsecutives(eleve.id)
      if (absConsec >= seuil && absConsec % seuil === 0) {
        await creerAlerteAbsences(eleve, absConsec)
      }
    }

    const updated = await prisma.seance.findUnique({ where: { id }, include: { cours: { include: { matiere: true, classe: true } } } })
    res.json({ message: `Séance clôturée. ${nbNotified} absence(s) notifiée(s) aux parents.`, seance: updated })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
