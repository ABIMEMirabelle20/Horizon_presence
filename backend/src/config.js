import { PrismaClient } from '@prisma/client'
import { fileURLToPath } from 'node:url'

export const prisma = new PrismaClient()

const SECRET_PAR_DEFAUT = 'horizon-presence-secret-key-change-in-production'

export const JWT_SECRET = process.env.JWT_SECRET || SECRET_PAR_DEFAUT

if (JWT_SECRET === SECRET_PAR_DEFAUT) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET doit être défini en production (voir backend/.env.example).')
  }

  console.warn('[sécurité] JWT_SECRET non défini : secret de développement utilisé.')
}

export const JWT_EXPIRES_IN = '30d'
export const PORT = process.env.PORT || 8000

export const STORAGE_PATH = fileURLToPath(
  new URL('../storage/', import.meta.url)
)

export async function getParametre(cle, defaultValue = null) {
  const p = await prisma.parametre.findUnique({ where: { cle } })
  return p?.valeur ?? defaultValue
}