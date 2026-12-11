// Services de l'espace Parents, branchés sur l'API Laravel (GET /api/parent/bootstrap).
import api from './api'
import { createStore } from './mockStore'
import { createNotificationStore } from './notifications'

export const dayNames = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export let children = []
export let attendanceRecords = []
export let scheduleSlots = {}
export let baseProfile = { memberSince: '', lastLogin: '', phone: '', address: '' }
export const notificationsStore = createNotificationStore()
export const justificationsStore = createStore([])

export async function load() {
  const data = await api.get('/parent/bootstrap')
  children = data.children
  attendanceRecords = data.attendanceRecords
  scheduleSlots = data.scheduleSlots
  baseProfile = data.profile
  justificationsStore.set(data.justifications)
  notificationsStore.load(data.notifications)
}

export const recordsForChild = (childId) => attendanceRecords.filter((record) => record.childId === Number(childId))
export const absencesForChild = (childId) => recordsForChild(childId).filter((record) => record.status !== 'present').reverse()
export const statusesForChild = (childId) => Object.fromEntries(recordsForChild(childId).map((record) => [record.date, record.status]))

/** Bilan d'un enfant (taux = présences / séances, les retards comptent comme présences). */
export function childStats(childId) {
  const records = recordsForChild(childId)
  const present = records.filter((r) => r.status === 'present').length
  const absent = records.filter((r) => r.status === 'absent').length
  const excused = records.filter((r) => r.status === 'excused').length
  return { present, absent, excused, total: records.length, rate: records.length ? Math.round((present / records.length) * 100) : 0 }
}

export async function addJustification(request) {
  const created = await api.post('/parent/justifications', request)
  justificationsStore.set((list) => [created, ...list])
  return created
}

export async function validateRequest(id, decision) {
  const updated = await api.post(`/parent/justifications/${id}/validate`, { decision })
  justificationsStore.set((list) => list.map((j) => (j.id === updated.id ? updated : j)))
  return updated
}

// Formate une date AAAA-MM-JJ en français, sans dépendre du fuseau horaire.
export const formatFrenchDate = (isoDate) => new Date(`${isoDate}T12:00:00`).toLocaleDateString('fr-FR')
export const formatLongDate = (isoDate) =>
  new Date(`${isoDate}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** Premier et dernier jour du mois courant (AAAA-MM-JJ). */
export function currentMonth() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return { start: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`, end: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(last)}`, today: d.toLocaleDateString('fr-CA'), label: d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) }
}
