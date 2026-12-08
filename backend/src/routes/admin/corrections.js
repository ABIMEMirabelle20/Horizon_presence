import { Router } from 'express'
import { prisma } from '../../config.js'

const router = Router()
const STATUTS = ['present', 'retard', 'absent', 'excuse']

// Correction a posteriori d'une présence (séance clôturée ou non), tracée avec le motif et l'auteur.
router.patch('/admin/seances/:seance/presences/:eleve', async (req, res) => {
  try {
    const seanceId = Number(req.params.seance)
    const eleveId = Number(req.params.eleve)
    const { statut, motif } = req.body
    if (!STATUTS.includes(statut)) return res.status(422).json({ message: 'Statut invalide.' })
    if (!motif || motif.trim().length < 8) return res.status(422).json({ message: 'Le motif de correction est obligatoire (8 caractères minimum).' })

    const presence = await prisma.presence.findUnique({ where: { seanceId_eleveId: { seanceId, eleveId } } })
    if (!presence) return res.status(404).json({ message: 'Présence introuvable.' })
    if (presence.statut === statut) return res.status(422).json({ message: 'Le statut est déjà celui demandé.' })

    const data = { statut }
    if (statut === 'present' || statut === 'retard') {
      data.mode = 'manuel'
      data.marqueLe = new Date()
      data.marquePar = req.user.id
    } else {
      data.marqueLe = null
    }
    const [maj] = await prisma.$transaction([
      prisma.presence.update({ where: { id: presence.id }, data }),
      prisma.correctionPresence.create({
        data: { seanceId, eleveId, ancienStatut: presence.statut, nouveauStatut: statut, motif: motif.trim(), auteurId: req.user.id },
      }),
    ])
    res.json(maj)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
