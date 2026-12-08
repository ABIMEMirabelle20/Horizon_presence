import { Fragment, useEffect, useState } from 'react'
import api from '../../services/api'

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

function timeSlots(creneaux) {
  const times = new Set()
  for (const c of creneaux) {
    times.add(c.heure_debut)
  }
  return [...times].sort()
}

export default function TeacherTimetable() {
  const [creneaux, setCreneaux] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/enseignant/emploi-du-temps')
      .then(r => setCreneaux(r.data.creneaux))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
  }, [])

  if (error) return <div className="hp-error"><p>{error}</p><button className="hp-btn hp-btn-primary" onClick={() => window.location.reload()}>Réessayer</button></div>
  if (!creneaux) return <div className="hp-loading">Chargement...</div>

  if (creneaux.length === 0) return (
    <>
      <h1 className="hp-page-title">Emploi du temps</h1>
      <p className="hp-empty">Aucun créneau configuré.</p>
    </>
  )

  const slots = timeSlots(creneaux)
  const grid = {}
  for (const c of creneaux) {
    const key = `${c.heure_debut}-${c.jour_semaine}`
    if (!grid[key]) grid[key] = []
    grid[key].push(c)
  }

  return (
    <>
      <h1 className="hp-page-title">Emploi du temps</h1>
      <p className="hp-page-subtitle">Vos créneaux de cours hebdomadaires</p>

      <div className="hp-timetable">
        <div className="hp-timetable-header"></div>
        {JOURS.map((j, i) => (
          <div key={i} className="hp-timetable-header">{j}</div>
        ))}

        {slots.map(time => (
          <Fragment key={time}>
            <div className="hp-timetable-time">{time}</div>
            {JOURS.map((_, dayIdx) => {
              const items = grid[`${time}-${dayIdx + 1}`] || []
              return (
                <div key={dayIdx} className="hp-timetable-cell">
                  {items.map(c => (
                    <div key={c.id} className="hp-timetable-slot">
                      <strong>{c.cours?.matiere?.nom}</strong>
                      <span>{c.cours?.classe?.nom}</span>
                      <span>{c.heure_debut} – {c.heure_fin}</span>
                    </div>
                  ))}
                </div>
              )
            })}
          </Fragment>
        ))}
      </div>
    </>
  )
}
