// Outils de calcul sur les créneaux (« 08h – 10h »), partagés par les espaces Élèves et Enseignants.
export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']
export const CRENEAUX = ['08h – 10h', '10h – 12h', '14h – 16h', '16h – 18h']

export const bounds = (creneau) => {
  const [a, b] = creneau.match(/\d+/g).map(Number)
  return [a * 60, b * 60]
}
export const dayIndex = (date) => (date.getDay() + 6) % 7 // 0 = lundi

/**
 * Prochain cours à partir de `now` (ms) : { slot, offset (jours), ongoing, date } ou null.
 * slots : [{ jour, creneau, ... }]
 */
export function nextCourse(slots, now) {
  const base = new Date(now)
  const minutes = base.getHours() * 60 + base.getMinutes()
  for (let offset = 0; offset < 8; offset += 1) {
    const date = new Date(base)
    date.setDate(base.getDate() + offset)
    const idx = dayIndex(date)
    if (idx > 4) continue
    const found = slots
      .filter((s) => s.jour === JOURS[idx])
      .sort((a, b) => bounds(a.creneau)[0] - bounds(b.creneau)[0])
      .find((s) => offset > 0 || bounds(s.creneau)[1] > minutes)
    if (found) return { slot: found, offset, date, ongoing: offset === 0 && bounds(found.creneau)[0] <= minutes }
  }
  return null
}

export const whenLabel = (next) => {
  if (!next) return ''
  if (next.ongoing) return 'En cours'
  if (next.offset === 0) return "Aujourd'hui"
  if (next.offset === 1) return 'Demain'
  return next.slot.jour
}

export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)

/** Les `count` prochains cours à partir de `now` : [{ slot, offset, ongoing }]. */
export function upcomingCourses(slots, now, count = 3) {
  const base = new Date(now)
  const minutes = base.getHours() * 60 + base.getMinutes()
  const out = []
  for (let offset = 0; offset < 8 && out.length < count; offset += 1) {
    const date = new Date(base)
    date.setDate(base.getDate() + offset)
    const idx = dayIndex(date)
    if (idx > 4) continue
    slots
      .filter((s) => s.jour === JOURS[idx] && (offset > 0 || bounds(s.creneau)[1] > minutes))
      .sort((a, b) => bounds(a.creneau)[0] - bounds(b.creneau)[0])
      .forEach((slot) => { if (out.length < count) out.push({ slot, offset, ongoing: offset === 0 && bounds(slot.creneau)[0] <= minutes }) })
  }
  return out
}
