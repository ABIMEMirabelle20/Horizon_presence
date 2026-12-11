import { Card } from './ui'

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const TONES = { blue: 'blue', royal: 'blue', teal: 'teal', fresh: 'teal', sky: 'sky', steel: 'sky' }

/**
 * Emploi du temps hebdomadaire, partagé par les trois espaces.
 * slots : [{ day (1 = lundi … 6 = samedi), order, time, title, meta, tone }]
 * Ordinateur : une colonne par jour ; tablette : 3 colonnes ; mobile : liste de jours empilés. Le jour courant est mis en avant.
 */
export default function WeekGrid({ slots, days = 5, todayIndex }) {
  const labels = DAYS.slice(0, days)
  return (
    <div className="pt-week" style={{ '--pt-days': days }}>
      {labels.map((label, i) => {
        const items = slots.filter((s) => s.day === i + 1).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        return (
          <section key={label} className={`pt-week__day ${todayIndex === i + 1 ? 'is-today' : ''}`} aria-label={label}>
            <header><h3>{label}</h3>{todayIndex === i + 1 && <span className="pt-week__now">Aujourd’hui</span>}</header>
            {items.length === 0 ? <p className="pt-week__empty">Aucun cours</p> : items.map((s, k) => (
              <div key={`${s.title}-${s.time}-${k}`} className={`pt-block pt-block--${TONES[s.tone] || 'blue'}`}>
                <strong>{s.title}</strong>
                <span className="pt-block__time">{s.time}</span>
                {s.meta && <span>{s.meta}</span>}
              </div>
            ))}
          </section>
        )
      })}
    </div>
  )
}

/** Carte « légende » facultative : un puce colorée par matière ou classe. */
export function WeekLegend({ items }) {
  return (
    <Card className="pt-legend-card">
      <div className="row row--wrap" style={{ gap: 8 }}>
        {items.map((it) => <span key={it.label} className={`pt-chip-tone pt-block--${TONES[it.tone] || 'blue'}`}>{it.label}</span>)}
      </div>
    </Card>
  )
}
