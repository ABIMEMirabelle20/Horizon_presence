import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma, JWT_SECRET, JWT_EXPIRES_IN } from '../config.js'
import { profilComplet } from '../helpers.js'
import { auth } from '../middleware/auth.js'

const router = Router()

router.post('/login', async (req, res) => {
  try {
    const { identifiant, password } = req.body || {}
    if (!identifiant || !password) {
      return res.status(422).json({
        message: 'Identifiant et mot de passe requis.',
        errors: { identifiant: ['Identifiant et mot de passe requis.'] },
      })
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifiant }, { telephone: identifiant }],
      },
    })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(422).json({
        message: 'Identifiant ou mot de passe incorrect.',
        errors: { identifiant: ['Identifiant ou mot de passe incorrect.'] },
      })
    }

    if (!user.actif) {
      return res.status(422).json({
        message: 'Ce compte est désactivé.',
        errors: { identifiant: ['Ce compte est désactivé.'] },
      })
    }

    const tokenStr = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
    await prisma.token.create({ data: { userId: user.id, token: tokenStr } })

    const profil = await profilComplet(user.id)
    res.json({ token: tokenStr, user: profil })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/me', auth, async (req, res) => {
  try {
    const profil = await profilComplet(req.user.id)
    res.json(profil)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/logout', auth, async (req, res) => {
  try {
    await prisma.token.delete({ where: { id: req.tokenRecord.id } })
    res.json({ message: 'Déconnecté.' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
