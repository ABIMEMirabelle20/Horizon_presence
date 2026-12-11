// Services de l'espace Élèves, branchés sur l'API Laravel (GET /api/student/bootstrap).
// Les données sont chargées par StudentLayout avant l'affichage des pages (load()).
import api from './api'
import { createStore } from './mockStore'
import { createNotificationStore } from './notifications'

export const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']
export const creneaux = ['08h – 10h', '10h – 12h', '14h – 16h', '16h – 18h']

export let emploiDuTemps = []
export let baseProfile = { matricule: '', nom: '', prenom: '', niveau: '', filiere: '', dateNaissance: null, email: '', telephone: '', parents: [] }
export let classInfo = { prenom: '', classe: '' }
export const historyStore = createStore([])
export const requestsStore = createStore([])
export const notificationsStore = createNotificationStore()

export async function load() {
  const data = await api.get('/student/bootstrap')
  emploiDuTemps = data.emploiDuTemps
  baseProfile = data.profil
  classInfo = data.classInfo
  historyStore.set(data.historique)
  requestsStore.set(data.demandes)
  notificationsStore.load(data.notifications)
}

/** Cumuls calculés sur l'historique des séances validées. */
export function computeStats(history) {
  const presences = history.filter((h) => h.statut === 'present').length
  const absences = history.filter((h) => h.statut === 'absent').length
  const retards = history.filter((h) => h.statut === 'retard').length
  const total = presences + absences + retards
  return { presences, absences, retards, taux: total ? Math.floor(((presences + retards) / total) * 100) : 100 }
}

/** Absences non justifiées et sans demande en cours ou acceptée. */
export const justifiableAbsences = (history, requests) =>
  history.filter((h) => h.statut === 'absent' && !h.justifie && !requests.some((d) => d.type === 'justification' && d.absenceId === h.id && d.statut !== 'refusee'))

export async function createRequest(payload) {
  const created = await api.post('/student/requests', payload)
  requestsStore.set((r) => [created, ...r])
  return created
}
