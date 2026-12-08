import { useEffect, useState } from 'react'
import { useAuth } from '../../context/auth'
import api from '../../services/api'

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export default function StudentTimetable() {
  const { user } = useAuth()
  const eleveId = user?.eleve?.id
  const [creneaux, setCreneaux] = useState([])
  const [classe, setClasse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!eleveId) return
    api.get(`/eleves/${eleveId}/emploi-du-temps`)
      .then(r => { setCreneaux(r.data.creneaux); setClasse(r.data.classe) })
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
      .finally(() => setLoading(false))
  }, [eleveId])

  if (!eleveId) return <div className="hp-error">Profil élève introuvable.</div>
  if (loading) return <div className="hp-loading">Chargement...</div>
  if (error) return <div className="hp-error">{error}</div>

  const byDay = {}
  for (const c of creneaux) {
    const j = c.jour_semaine
    if (!byDay[j]) byDay[j] = []
    byDay[j].push(c)
  }

  return (
    <div className="hp-page">
      <div className="hp-page-header">
        <h1>Emploi du temps</h1>
        {classe && <p>{classe.nom}</p>}
      </div>

      <div className="hp-timetable-grid">
        {JOURS.map((jour, i) => {
          const jourNum = i + 1
          const slots = byDay[jourNum] || []
          return (
            <div key={jourNum} className="hp-timetable-day">
              <div className="hp-timetable-day-header">{jour}</div>
              {slots.length === 0 && <div className="hp-timetable-empty">—</div>}
              {slots.map(s => (
                <div key={s.id} className="hp-timetable-slot">
                  <div className="hp-timetable-slot-time">{s.heure_debut} – {s.heure_fin}</div>
                  <div className="hp-timetable-slot-subject">{s.cours?.matiere?.nom}</div>
                  {s.cours?.enseignant?.user?.nom_complet && (
                    <div className="hp-timetable-slot-teacher">{s.cours.enseignant.user.nom_complet}</div>
                  )}
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
