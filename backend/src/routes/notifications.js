import { Router } from 'express'
import { prisma } from '../config.js'
import { paginate } from '../helpers.js'

const router = Router()

router.get('/notifications', async (req, res) => {
  try {
    const userId = req.user.id
    const page = Math.max(1, parseInt(req.query.page) || 1)

    const nonLues = await prisma.notification.count({
      where: { userId, readAt: null },
    })

    const all = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })

    const notifications = paginate(
      all.map(n => ({
        id: n.id,
        type: n.type,
        data: JSON.parse(n.data || '{}'),
        read_at: n.readAt,
        created_at: n.createdAt,
        updated_at: n.updatedAt,
      })),
      page,
      20,
    )

    res.json({ non_lues: nonLues, notifications })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/notifications/:id/lue', async (req, res) => {
  try {
    const userId = req.user.id
    await prisma.notification.update({
      where: { id: req.params.id, userId },
      data: { readAt: new Date() },
    })
    const nonLues = await prisma.notification.count({
      where: { userId, readAt: null },
    })
    res.json({ non_lues: nonLues })
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ message: 'Notification introuvable.' })
    res.status(500).json({ message: err.message })
  }
})

router.delete('/notifications/:id', async (req, res) => {
  try {
    const { count } = await prisma.notification.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    })
    if (!count) return res.status(404).json({ message: 'Notification introuvable.' })
    res.json({ message: 'Notification supprimée.' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/notifications/tout-lire', async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    })
    res.json({ non_lues: 0 })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
