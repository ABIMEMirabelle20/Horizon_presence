import { Router } from 'express'
import { prisma } from '../../config.js'
import { paginate } from '../../helpers.js'

const router = Router()

router.get('/admin/alertes', async (req, res) => {
  try {
    const { statut, page } = req.query
    const where = {}
    if (statut) where.statut = statut

    const all = await prisma.alerteAbsence.findMany({
      where,
      include: {
        eleve: {
          include: {
            user: { select: { id: true, nom: true, prenom: true, photo: true } },
            classe: true,
            tuteurs: { include: { tuteur: { include: { user: { select: { id: true, nom: true, prenom: true, telephone: true } } } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const formatted = all.map(a => ({
      ...a,
      eleve: {
        ...a.eleve,
        tuteurs: a.eleve.tuteurs?.map(et => ({ ...et.tuteur, pivot: { lien: et.lien, contact_principal: et.contactPrincipal } })),
      },
    }))

    res.json(paginate(formatted, Number(page) || 1, 20))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.patch('/admin/alertes/:alerte', async (req, res) => {
  try {
    const id = Number(req.params.alerte)
    const { statut } = req.body
    if (!['vue', 'traitee'].includes(statut)) {
      return res.status(422).json({ message: 'Statut invalide.' })
    }
    const alerte = await prisma.alerteAbsence.update({ where: { id }, data: { statut } })
    res.json(alerte)
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Alerte introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

router.post('/admin/alertes/:alerte/contacter-parent', async (req, res) => {
  try {
    const id = Number(req.params.alerte)
    const alerte = await prisma.alerteAbsence.findUnique({
      where: { id },
      include: {
        eleve: {
          include: {
            user: { select: { nom: true, prenom: true } },
            tuteurs: { include: { tuteur: { include: { user: { select: { id: true, nom: true, prenom: true } } } } } },
          },
        },
      },
    })
    if (!alerte) return res.status(404).json({ message: 'Alerte introuvable.' })

    const tuteurs = alerte.eleve.tuteurs
    if (!tuteurs.length) return res.status(422).json({ message: 'Aucun parent ou tuteur rattaché à cet élève.' })

    const eleve = `${alerte.eleve.user.prenom} ${alerte.eleve.user.nom}`
    for (const et of tuteurs) {
      await prisma.notification.create({
        data: {
          userId: et.tuteur.userId,
          type: 'ContactAdministration',
          data: JSON.stringify({
            type: 'contact_administration',
            nature_libelle: 'Message de l\'administration',
            alerte_id: id,
            eleve_id: alerte.eleveId,
            eleve,
            nombre_absences: alerte.nombreAbsences,
            commentaire: `L'administration vous contacte au sujet des absences répétées de ${eleve} (${alerte.nombreAbsences} absences).`,
          }),
        },
      })
    }

    res.json({
      sent: true,
      to: tuteurs.map(et => `${et.tuteur.user.prenom} ${et.tuteur.user.nom}`).join(', '),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
