import { Router } from 'express'
import bcrypt from 'bcryptjs'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { prisma, STORAGE_PATH } from '../config.js'
import { profilComplet } from '../helpers.js'

const upload = multer({
  storage: multer.diskStorage({
    destination: STORAGE_PATH + '/photos/',
    filename: (_req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
})

const router = Router()

router.post('/profil', upload.single('photo'), async (req, res) => {
  try {
    const userId = req.user.id
    const data = {}

    if (req.body.email !== undefined) {
      const existing = await prisma.user.findFirst({
        where: { email: req.body.email, id: { not: userId } },
      })
      if (existing) return res.status(422).json({ message: 'Cet email est déjà utilisé.' })
      data.email = req.body.email
    }

    if (req.body.telephone !== undefined) {
      const existing = await prisma.user.findFirst({
        where: { telephone: req.body.telephone, id: { not: userId } },
      })
      if (existing) return res.status(422).json({ message: 'Ce téléphone est déjà utilisé.' })
      data.telephone = req.body.telephone
    }

    for (const [champ, cle] of [['nom', 'nom'], ['prenom', 'prenom']]) {
      if (req.body[champ] !== undefined) {
        const valeur = String(req.body[champ]).trim()
        if (!valeur) return res.status(422).json({ message: 'Le nom et le prénom ne peuvent pas être vides.' })
        data[cle] = valeur
      }
    }

    if (req.body.retirer_photo === '1' && !req.file) {
      const oldUser = await prisma.user.findUnique({ where: { id: userId } })
      if (oldUser?.photo) {
        const oldPath = path.join(STORAGE_PATH, 'photos', oldUser.photo)
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath)
      }
      data.photo = null
    }

    if (req.file) {
      const oldUser = await prisma.user.findUnique({ where: { id: userId } })
      if (oldUser?.photo) {
        const oldPath = path.join(STORAGE_PATH, 'photos', oldUser.photo)
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath)
      }
      data.photo = req.file.filename
    }

    if (Object.keys(data).length > 0) {
      await prisma.user.update({ where: { id: userId }, data })
    }

    const profil = await profilComplet(userId)
    res.json(profil)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.put('/profil/mot-de-passe', async (req, res) => {
  try {
    const { mot_de_passe_actuel, password, password_confirmation } = req.body || {}

    if (!mot_de_passe_actuel || !password || !password_confirmation) {
      return res.status(422).json({ message: 'Tous les champs sont requis.' })
    }
    if (password !== password_confirmation) {
      return res.status(422).json({ message: 'Les mots de passe ne correspondent pas.' })
    }
    if (password.length < 8) {
      return res.status(422).json({ message: 'Le mot de passe doit contenir au moins 8 caractères.' })
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    if (!(await bcrypt.compare(mot_de_passe_actuel, user.password))) {
      return res.status(422).json({ message: 'Le mot de passe actuel est incorrect.' })
    }

    const hashed = await bcrypt.hash(password, 10)
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } })

    await prisma.token.deleteMany({
      where: { userId: req.user.id, id: { not: req.tokenRecord.id } },
    })

    res.json({ message: 'Mot de passe modifié.' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
