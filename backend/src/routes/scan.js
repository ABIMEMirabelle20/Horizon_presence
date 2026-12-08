import { Router } from 'express'
import crypto from 'crypto'
import { prisma, getParametre } from '../config.js'
import { role } from '../middleware/auth.js'

const router = Router()

router.post('/presences/scan', role('eleve'), async (req, res) => {
  try {
    const { seance_id, token } = req.body
    if (!seance_id || !token || token.length !== 64) {
      return res.status(422).json({ message: 'Données de scan invalides.' })
    }

    const seance = await prisma.seance.findUnique({
      where: { id: Number(seance_id) },
      include: { cours: { include: { matiere: true, classe: true } } },
    })
    if (!seance) return res.status(404).json({ message: 'Séance introuvable.' })
    if (seance.statut !== 'ouverte') return res.status(422).json({ message: 'La séance n\'est pas ouverte.' })

    if (!seance.qrToken || !seance.qrExpireLe) {
      return res.status(422).json({ message: 'QR code invalide.' })
    }

    const tokenBuf = Buffer.from(token, 'utf8')
    const qrBuf = Buffer.from(seance.qrToken, 'utf8')
    if (tokenBuf.length !== qrBuf.length || !crypto.timingSafeEqual(tokenBuf, qrBuf)) {
      return res.status(422).json({ message: 'QR code invalide.' })
    }

    if (new Date() > seance.qrExpireLe) {
      return res.status(422).json({ message: 'QR code expiré.' })
    }

    const eleve = await prisma.eleve.findUnique({ where: { userId: req.user.id } })
    if (!eleve) return res.status(403).json({ message: 'Profil élève introuvable.' })
    if (eleve.classeId !== seance.cours.classeId) {
      return res.status(422).json({ message: 'Vous n\'êtes pas dans cette classe.' })
    }

    const existing = await prisma.presence.findUnique({
      where: { seanceId_eleveId: { seanceId: seance.id, eleveId: eleve.id } },
    })

    if (existing && (existing.statut === 'present' || existing.statut === 'retard')) {
      return res.json({ message: `Présence déjà enregistrée en ${seance.cours.matiere.nom}.`, statut: existing.statut, marque_le: existing.marqueLe })
    }

    const tolerance = Number(await getParametre('tolerance_retard_minutes', '15'))
    const [h, m] = seance.heureDebut.split(':').map(Number)
    const debutMin = h * 60 + m
    const now = new Date()
    const nowMin = now.getHours() * 60 + now.getMinutes()
    const statut = (nowMin - debutMin) > tolerance ? 'retard' : 'present'

    if (existing) {
      await prisma.presence.update({
        where: { id: existing.id },
        data: { statut, mode: 'qr', marqueLe: now, marquePar: req.user.id },
      })
    } else {
      await prisma.presence.create({
        data: { seanceId: seance.id, eleveId: eleve.id, statut, mode: 'qr', marqueLe: now, marquePar: req.user.id },
      })
    }

    res.json({ message: `Présence enregistrée en ${seance.cours.matiere.nom}.`, statut, marque_le: now.toISOString() })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
