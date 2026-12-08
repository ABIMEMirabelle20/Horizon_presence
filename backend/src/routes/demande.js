import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { prisma, STORAGE_PATH } from '../config.js'
import { role } from '../middleware/auth.js'

const storage = multer.diskStorage({
  destination: path.join(STORAGE_PATH, 'justificatifs'),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
})
const upload = multer({ storage, limits: { fileSize: 4 * 1024 * 1024 } })

const router = Router()

router.post('/demandes-permission', role('eleve', 'parent'), upload.single('justificatif'), async (req, res) => {
  try {
    const { date_debut, date_fin, motif } = req.body
    let eleveId = req.body.eleve_id ? Number(req.body.eleve_id) : null

    if (!date_debut || !date_fin || !motif || motif.length < 5) {
      return res.status(422).json({ message: 'Date début, date fin et motif (min 5 car.) sont requis.' })
    }

    if (req.user.role === 'eleve') {
      const eleve = await prisma.eleve.findUnique({ where: { userId: req.user.id } })
      if (!eleve) return res.status(403).json({ message: 'Profil élève introuvable.' })
      eleveId = eleve.id
    } else {
      if (!eleveId) return res.status(422).json({ message: 'eleve_id est requis pour un parent.' })
      const tuteur = await prisma.tuteur.findUnique({ where: { userId: req.user.id } })
      if (!tuteur) return res.status(403).json({ message: 'Profil tuteur introuvable.' })
      const link = await prisma.eleveTuteur.findUnique({
        where: { eleveId_tuteurId: { eleveId, tuteurId: tuteur.id } },
      })
      if (!link) return res.status(403).json({ message: 'Cet élève n\'est pas rattaché à votre compte.' })
    }

    const demande = await prisma.demandePermission.create({
      data: {
        eleveId,
        demandeurId: req.user.id,
        dateDebut: new Date(date_debut),
        dateFin: new Date(date_fin),
        motif,
        justificatif: req.file?.filename || null,
      },
    })
    res.status(201).json(demande)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/requetes', role('eleve', 'parent'), async (req, res) => {
  try {
    const { presence_id, objet, message } = req.body
    if (!presence_id || !objet || !message) {
      return res.status(422).json({ message: 'Tous les champs sont requis.' })
    }

    const presence = await prisma.presence.findUnique({
      where: { id: Number(presence_id) },
      include: { eleve: true },
    })
    if (!presence) return res.status(404).json({ message: 'Présence introuvable.' })

    if (req.user.role === 'eleve') {
      const eleve = await prisma.eleve.findUnique({ where: { userId: req.user.id } })
      if (!eleve || eleve.id !== presence.eleveId) return res.status(403).json({ message: 'Accès refusé.' })
    } else {
      const tuteur = await prisma.tuteur.findUnique({ where: { userId: req.user.id } })
      if (!tuteur) return res.status(403).json({ message: 'Accès refusé.' })
      const link = await prisma.eleveTuteur.findFirst({
        where: { eleveId: presence.eleveId, tuteurId: tuteur.id },
      })
      if (!link) return res.status(403).json({ message: 'Accès refusé.' })
    }

    const existing = await prisma.requete.findFirst({
      where: { presenceId: Number(presence_id), statut: 'en_attente' },
    })
    if (existing) return res.status(422).json({ message: 'Une requête est déjà en attente pour cette présence.' })

    const requete = await prisma.requete.create({
      data: {
        presenceId: Number(presence_id),
        demandeurId: req.user.id,
        objet,
        message,
      },
    })
    res.status(201).json(requete)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/demandes-permission/:demande/justificatif', async (req, res) => {
  try {
    const demande = await prisma.demandePermission.findUnique({ where: { id: Number(req.params.demande) } })
    if (!demande || !demande.justificatif) return res.status(404).json({ message: 'Justificatif introuvable.' })

    const filePath = path.join(STORAGE_PATH, 'justificatifs', demande.justificatif)
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Fichier introuvable.' })

    res.download(filePath)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
