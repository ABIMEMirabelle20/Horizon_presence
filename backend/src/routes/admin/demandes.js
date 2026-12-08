import { Router } from 'express'
import { prisma } from '../../config.js'

const router = Router()

router.get('/admin/demandes', async (req, res) => {
  try {
    const statut = req.query.statut || 'en_attente'
    const [permissions, requetes] = await Promise.all([
      prisma.demandePermission.findMany({
        where: { statut },
        include: {
          eleve: {
            include: {
              user: { select: { id: true, nom: true, prenom: true } },
              classe: true,
            },
          },
          demandeur: { select: { id: true, nom: true, prenom: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.requete.findMany({
        where: { statut },
        include: {
          presence: {
            include: {
              seance: { include: { cours: { include: { matiere: true } } } },
              eleve: {
                include: {
                  user: { select: { id: true, nom: true, prenom: true } },
                  classe: true,
                },
              },
            },
          },
          demandeur: { select: { id: true, nom: true, prenom: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ])
    res.json({ permissions, requetes })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/demandes-permission/:demande/traiter', async (req, res) => {
  try {
    const id = Number(req.params.demande)
    const { decision, commentaire } = req.body
    if (!['acceptee', 'refusee'].includes(decision)) {
      return res.status(422).json({ message: 'Décision invalide.' })
    }

    const demande = await prisma.demandePermission.findUnique({ where: { id }, include: { eleve: { include: { user: true } } } })
    if (!demande) return res.status(404).json({ message: 'Demande introuvable.' })

    await prisma.demandePermission.update({
      where: { id },
      data: {
        statut: decision,
        traiteePar: req.user.id,
        traiteeLe: new Date(),
        commentaire: commentaire || null,
      },
    })

    if (decision === 'acceptee') {
      await prisma.presence.updateMany({
        where: {
          eleveId: demande.eleveId,
          statut: 'absent',
          seance: {
            date: { gte: demande.dateDebut, lte: demande.dateFin },
          },
        },
        data: { statut: 'excuse' },
      })
    }

    const decisionLibelle = decision === 'acceptee' ? 'Acceptée' : 'Refusée'
    await prisma.notification.create({
      data: {
        userId: demande.demandeurId,
        type: 'DemandeTraitee',
        data: JSON.stringify({
          type: 'demande_traitee',
          nature: 'permission',
          nature_libelle: 'Demande de permission',
          demande_id: id,
          eleve: `${demande.eleve.user.prenom} ${demande.eleve.user.nom}`,
          decision,
          decision_libelle: decisionLibelle,
          commentaire: commentaire || null,
        }),
      },
    })

    const updated = await prisma.demandePermission.findUnique({ where: { id } })
    res.json(updated)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/requetes/:requete/traiter', async (req, res) => {
  try {
    const id = Number(req.params.requete)
    const { decision, reponse, statut_presence } = req.body
    if (!['acceptee', 'refusee'].includes(decision)) {
      return res.status(422).json({ message: 'Décision invalide.' })
    }
    if (decision === 'acceptee' && !statut_presence) {
      return res.status(422).json({ message: 'statut_presence requis quand la requête est acceptée.' })
    }

    const requete = await prisma.requete.findUnique({
      where: { id },
      include: { presence: { include: { eleve: { include: { user: true } } } } },
    })
    if (!requete) return res.status(404).json({ message: 'Requête introuvable.' })

    await prisma.requete.update({
      where: { id },
      data: {
        statut: decision,
        reponse: reponse || null,
        traiteePar: req.user.id,
        traiteeLe: new Date(),
      },
    })

    if (decision === 'acceptee' && statut_presence) {
      await prisma.presence.update({
        where: { id: requete.presenceId },
        data: { statut: statut_presence },
      })
    }

    const decisionLibelle = decision === 'acceptee' ? 'Acceptée' : 'Refusée'
    await prisma.notification.create({
      data: {
        userId: requete.demandeurId,
        type: 'DemandeTraitee',
        data: JSON.stringify({
          type: 'demande_traitee',
          nature: 'requete',
          nature_libelle: 'Requête',
          demande_id: id,
          eleve: `${requete.presence.eleve.user.prenom} ${requete.presence.eleve.user.nom}`,
          decision,
          decision_libelle: decisionLibelle,
          commentaire: reponse || null,
        }),
      },
    })

    const updated = await prisma.requete.findUnique({ where: { id }, include: { presence: true } })
    res.json(updated)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
