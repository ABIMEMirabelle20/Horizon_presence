import jwt from 'jsonwebtoken'
import { prisma, JWT_SECRET } from '../config.js'

export async function auth(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Non authentifié.' })
  }
  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    const dbToken = await prisma.token.findUnique({ where: { token } })
    if (!dbToken) return res.status(401).json({ message: 'Token invalide.' })

    const user = await prisma.user.findUnique({ where: { id: payload.userId } })
    if (!user || !user.actif) return res.status(401).json({ message: 'Compte désactivé.' })

    req.user = user
    req.tokenRecord = dbToken
    next()
  } catch {
    return res.status(401).json({ message: 'Token invalide.' })
  }
}

export function role(...roles) {
  return (req, res, next) => {
    const flat = roles.flatMap(r => r.split('|'))
    if (!flat.includes(req.user.role)) {
      return res.status(403).json({ message: 'Accès non autorisé.' })
    }
    next()
  }
}
