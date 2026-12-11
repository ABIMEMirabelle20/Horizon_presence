import { useId, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton, pad } from './ui'

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const LABELS = { present: 'Présent', absent: 'Absent', excused: 'Justifié' }

/**
 * Calendrier mensuel des présences (parents).
 *  - statuses : { 'AAAA-MM-JJ': 'present' | 'absent' | 'excused' } colore les jours.
 *  - pick / selected / onSelect : mode « choisir une date » (boutons radio accessibles au clavier).
 *  - min / max : bornes sélectionnables ; start : mois affiché au départ.
 */
export default function AttendanceCalendar({ statuses = {}, selected, onSelect, pick = false, min, max, today, start = new Date().toLocaleDateString('fr-CA').slice(0, 8) + '01', name }) {
  const autoName = useId()
  const [view, setView] = useState(() => ({ year: Number(start.slice(0, 4)), month: Number(start.slice(5, 7)) - 1 }))
  const lead = (new Date(view.year, view.month, 1).getDay() + 6) % 7
  const total = new Date(view.year, view.month + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => `${view.year}-${pad(view.month + 1)}-${pad(i + 1)}`)]
  const label = new Date(view.year, view.month, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const shift = (d) => setView((v) => { const n = new Date(v.year, v.month + d, 1); return { year: n.getFullYear(), month: n.getMonth() } })
  const allowed = (k) => (!min || k >= min) && (!max || k <= max)
  const aria = (k) => `${new Date(`${k}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${statuses[k] ? ` : ${LABELS[statuses[k]]}` : ''}`

  return (
    <div className="pt-cal">
      <div className="pt-cal__head">
        <IconButton icon={ChevronLeft} label="Mois précédent" onClick={() => shift(-1)} />
        <span className="pt-cal__month" aria-live="polite">{label}</span>
        <IconButton icon={ChevronRight} label="Mois suivant" onClick={() => shift(1)} />
      </div>
      <div className="pt-cal__week" aria-hidden="true">{WEEKDAYS.map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="pt-cal__grid" role="grid" aria-label={`Calendrier ${label}`}>
        {cells.map((k, i) => {
          if (!k) return <span key={`e${i}`} className="pt-day is-empty" />
          const cls = `pt-day ${statuses[k] ? `is-${statuses[k]}` : ''} ${k === today ? 'is-today' : ''}`
          const n = Number(k.slice(-2))
          if (!pick) return <span key={k} className={cls} role="gridcell" aria-label={aria(k)} title={statuses[k] ? LABELS[statuses[k]] : undefined}>{n}</span>
          return (
            <label key={k} className={`${cls} pt-day--pick ${selected === k ? 'is-selected' : ''} ${allowed(k) ? '' : 'is-disabled'}`}>
              <input type="radio" name={name || autoName} value={k} checked={selected === k} disabled={!allowed(k)} aria-label={aria(k)} onChange={() => onSelect?.(k)} />
              {n}
            </label>
          )
        })}
      </div>
      {!pick && (
        <div className="pt-legend">
          <span><i style={{ background: 'var(--success)' }} />Présent</span><span><i style={{ background: 'var(--error)' }} />Absent</span><span><i style={{ background: 'var(--warning)' }} />Justifié</span>
        </div>
      )}
    </div>
  )
}
