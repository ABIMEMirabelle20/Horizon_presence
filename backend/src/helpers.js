import { prisma } from './config.js'
import crypto from 'crypto'

export function userJson(user) {
  const { password, ...rest } = user
  return {
    ...rest,
    nom_complet: `${user.prenom} ${user.nom}`.trim(),
    photo_url: user.photo ? `/storage/photos/${user.photo}` : null,
    roles: [user.role],
  }
}

export async function profilComplet(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      enseignant: true,
      eleve: { include: { classe: true } },
      tuteur: {
        include: {
          eleves: {
            include: {
              eleve: {
                include: {
                  user: { select: { id: true, nom: true, prenom: true, photo: true } },
                  classe: true,
                },
              },
            },
          },
        },
      },
    },
  })
  if (!user) return null

  const json = userJson(user)
  if (json.tuteur?.eleves) {
    json.tuteur.eleves = json.tuteur.eleves.map(et => ({
      ...et.eleve,
      user: et.eleve.user,
      classe: et.eleve.classe,
      pivot: { lien: et.lien, contact_principal: et.contactPrincipal },
    }))
  }
  return json
}

export function paginate(items, page = 1, perPage = 20) {
  const total = items.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const currentPage = Math.min(Math.max(1, page), lastPage)
  const data = items.slice((currentPage - 1) * perPage, currentPage * perPage)
  return { data, current_page: currentPage, last_page: lastPage, per_page: perPage, total }
}

export function depuisComptes(comptes) {
  const presents = comptes.present || 0
  const retards = comptes.retard || 0
  const absences = comptes.absent || 0
  const excuses = comptes.excuse || 0
  const total = presents + retards + absences + excuses
  const base = total - excuses
  const taux_presence = base > 0 ? Math.round(((presents + retards) / base) * 1000) / 10 : null
  return { total, presents, retards, absences, excuses, taux_presence }
}

export async function statistiques(eleveId, du, au, coursIds) {
  const where = {
    seance: { statut: 'cloturee' },
  }
  if (eleveId != null) where.eleveId = eleveId
  if (du || au) {
    where.seance.date = {}
    if (du) where.seance.date.gte = new Date(du)
    if (au) where.seance.date.lte = new Date(au)
  }
  if (coursIds?.length) where.seance.coursId = { in: coursIds }

  const presences = await prisma.presence.findMany({
    where,
    select: { statut: true },
  })

  const comptes = {}
  for (const p of presences) {
    comptes[p.statut] = (comptes[p.statut] || 0) + 1
  }
  return depuisComptes(comptes)
}

export async function absencesConsecutives(eleveId) {
  const presences = await prisma.presence.findMany({
    where: { eleveId, seance: { statut: 'cloturee' } },
    orderBy: { seance: { date: 'desc' } },
    select: { statut: true },
  })
  let count = 0
  for (const p of presences) {
    if (p.statut === 'excuse') continue
    if (p.statut === 'absent') { count++; continue }
    break
  }
  return count
}

export function generatePassword(length = 10) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let pwd = ''
  for (let i = 0; i < length; i++) {
    pwd += chars[crypto.randomInt(chars.length)]
  }
  return pwd
}

export function randomToken(length = 64) {
  return crypto.randomBytes(length).toString('hex').slice(0, length)
}

export function isoWeekday(date) {
  const d = date.getDay()
  return d === 0 ? 7 : d
}

export async function planifierJour(date) {
  const dateStr = date.toISOString().slice(0, 10)
  const jour = isoWeekday(date)

  const creneaux = await prisma.creneau.findMany({
    where: { jourSemaine: jour },
    include: { cours: true },
  })

  for (const c of creneaux) {
    const existing = await prisma.seance.findFirst({
      where: { creneauId: c.id, date: new Date(dateStr) },
    })
    if (!existing) {
      await prisma.seance.create({
        data: {
          coursId: c.coursId,
          creneauId: c.id,
          date: new Date(dateStr),
          heureDebut: c.heureDebut,
          heureFin: c.heureFin,
          statut: 'planifiee',
        },
      })
    }
  }
}

/**
 * Crée une alerte d'absences consécutives et notifie les administrateurs et les parents.
 * `eleve` doit inclure `user`, `classe` et `tuteurs` (avec `tuteur`).
 */
export async function creerAlerteAbsences(eleve, nombreAbsences) {
  const alerte = await prisma.alerteAbsence.create({
    data: {
      eleveId: eleve.id,
      nombreAbsences,
      periodeDebut: new Date(Date.now() - 30 * 86400000),
      periodefin: new Date(),
    },
  })

  const data = JSON.stringify({
    type: 'alerte_absences',
    alerte_id: alerte.id,
    eleve_id: eleve.id,
    eleve: `${eleve.user.prenom} ${eleve.user.nom}`,
    classe: eleve.classe?.nom || '',
    nombre_absences: nombreAbsences,
    periode_debut: alerte.periodeDebut.toISOString().slice(0, 10),
    periode_fin: alerte.periodefin.toISOString().slice(0, 10),
  })
  const type = 'App\\Notifications\\AlerteAbsencesSuccessives'

  const admins = await prisma.user.findMany({ where: { role: 'admin', actif: true } })
  for (const admin of admins) {
    await prisma.notification.create({ data: { userId: admin.id, type, data } })
  }
  for (const et of eleve.tuteurs) {
    await prisma.notification.create({ data: { userId: et.tuteur.userId, type, data } })
  }
  return alerte
}
