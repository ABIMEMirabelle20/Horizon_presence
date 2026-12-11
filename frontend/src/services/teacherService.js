// Services de l'espace Enseignants, branchés sur l'API Laravel (GET /api/teacher/bootstrap).
// Une « classe » de l'espace correspond à un cours de l'enseignant (classe + matière).
import api from './api'
import { createStore } from './mockStore'

export const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']
export const creneaux = ['08h – 10h', '10h – 12h', '14h – 16h', '16h – 18h']

export let baseProfile = { titre: '', prenom: '', nom: '', email: '', telephone: '', departement: '', matricule: '' }
export let classes = []
export let emploiDuTemps = []
// Nombre d'absences consécutives à partir duquel un élève est signalé (paramètre de l'administration)
export let SEUIL_ALERTE = 3
export const programmesStore = createStore({})
export const appelsStore = createStore([])

export async function load() {
  const data = await api.get('/teacher/bootstrap')
  baseProfile = data.profile
  classes = data.classes
  emploiDuTemps = data.emploiDuTemps
  SEUIL_ALERTE = data.seuil
  programmesStore.set(Object.fromEntries(data.classes.map((c) => [c.id, c.programme])))
  appelsStore.set(data.appels)
}

export const getClasse = (id) => classes.find((c) => c.id === id)

/** Enregistre le programme d'un cours (mise à jour immédiate, puis confirmation par le serveur). */
export async function saveProgramme(classeId, programme) {
  const previous = programmesStore.get()[classeId]
  programmesStore.set((cur) => ({ ...cur, [classeId]: programme }))
  try {
    const saved = await api.put(`/teacher/courses/${classeId}/programme`, { programme })
    programmesStore.set((cur) => ({ ...cur, [classeId]: saved }))
  } catch (e) {
    programmesStore.set((cur) => ({ ...cur, [classeId]: previous }))
    throw e
  }
}

export const enregistrerAppel = (appel) => appelsStore.set((list) => [...list.filter((a) => a.id !== appel.id), appel])

// Pourcentage d'avancement d'un programme (heures des chapitres terminés / heures totales)
export const progression = (programme) => {
  const total = programme.reduce((s, ch) => s + ch.heures, 0)
  const faites = programme.filter((ch) => ch.statut === 'termine').reduce((s, ch) => s + ch.heures, 0)
  return total === 0 ? 0 : Math.round((faites / total) * 100)
}

export const tauxMoyen = (etudiants) =>
  etudiants.length === 0 ? 0 : Math.round(etudiants.reduce((s, e) => s + e.taux, 0) / etudiants.length)

// Élèves ayant atteint le seuil d'absences consécutives, toutes classes confondues (un élève n'apparaît qu'une fois)
export const elevesASurveiller = () => {
  const seen = new Set()
  return classes.flatMap((c) => c.etudiants.filter((e) => e.absencesConsecutives >= SEUIL_ALERTE).map((e) => ({ ...e, classe: c.nom })))
    .filter((e) => (seen.has(e.id) ? false : seen.add(e.id)))
}

// Classe de badge selon le taux de présence
export const badgeTaux = (taux) => (taux >= 90 ? 'badge--present' : taux >= 80 ? 'badge--retard' : 'badge--absent')

/** Rapport de présence d'une classe sur une période (calculé à partir de l'historique des appels). */
export function buildReport(appels, classeId, du, au) {
  const classe = getClasse(classeId)
  const valid = Boolean(du && au && du <= au)
  const seances = valid
    ? appels.filter((s) => s.classeId === classeId && s.date >= du && s.date <= au)
        .sort((a, b) => a.date.localeCompare(b.date) || a.creneau.localeCompare(b.creneau))
    : []
  const lignes = classe.etudiants.map((e) => {
    const abs = seances.filter((s) => s.absents.includes(e.id)).length
    const ret = seances.filter((s) => s.retards.includes(e.id)).length
    const pres = seances.length - abs - ret
    const taux = seances.length === 0 ? null : Math.round(((pres + ret) / seances.length) * 100)
    return { ...e, abs, ret, pres, taux }
  }).sort((a, b) => a.nom.localeCompare(b.nom))
  const avecTaux = lignes.filter((l) => l.taux !== null)
  return {
    classe, valid, seances, lignes,
    tauxMoyen: avecTaux.length ? Math.round(avecTaux.reduce((s, l) => s + l.taux, 0) / avecTaux.length) : null,
    totalAbsences: lignes.reduce((s, l) => s + l.abs, 0),
  }
}
