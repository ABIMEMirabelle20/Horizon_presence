import api from './api'

/**
 * Séance de présence (QR code + code manuel), servie par l'API Laravel.
 * Contrat : QR valable 120 s, code à 6 chiffres qui change toutes les 40 s (le précédent reste accepté pendant la saisie).
 * Le serveur génère le jeton et les codes ; seul l'enseignant les reçoit. L'élève les envoie pour vérification.
 */
export const VALIDITE_MS = 120 * 1000
const NB_CODES = 3
const INTERVALLE_MS = VALIDITE_MS / NB_CODES

/** Code manuel courant d'une séance ouverte par l'enseignant ({ debut, codes }). */
export function getManualCode(session, t = Date.now()) {
  const slot = Math.min(NB_CODES - 1, Math.max(0, Math.floor((t - session.debut) / INTERVALLE_MS)))
  return { code: session.codes?.[slot] ?? '------', expireDans: Math.max(0, session.debut + (slot + 1) * INTERVALLE_MS - t) }
}

/* ---------- Côté enseignant ---------- */
export const openSession = (slotId) => api.post('/teacher/sessions', { slotId })
export const regenerateSession = (id) => api.post(`/teacher/sessions/${id}/regenerate`)
export const pollSession = (id) => api.get(`/teacher/sessions/${id}`)
export const closeSession = (id, statuts) => api.post(`/teacher/sessions/${id}/close`, { statuts })
export const cancelSession = (id) => api.delete(`/teacher/sessions/${id}`)

/* ---------- Côté élève ---------- */
export const fetchActiveSession = () => api.get('/student/active-session').then((r) => r.session)

/** Vérification par le serveur : { type: 'qr' | 'code', value } -> { ok, message }. */
export async function verifyPresence({ type, value }) {
  try {
    return await api.post('/student/scan', { type, value })
  } catch (e) {
    return { ok: false, message: e.message }
  }
}
