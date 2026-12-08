import { useEffect, useState } from 'react'
import api from '../services/api'

/** Liste déroulante des absences d'un élève, pour choisir celle à contester (au lieu de saisir un identifiant). */
export default function AbsenceSelect({ eleveId, value, onChange }) {
  const [absences, setAbsences] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function charger() {
      try {
        const toutes = []
        let page = 1
        let derniere = 1
        do {
          const { data } = await api.get(`/eleves/${eleveId}/presences?statut=absent&page=${page}`)
          toutes.push(...(data.presences?.data || []))
          derniere = data.presences?.last_page || 1
          page++
        } while (page <= derniere && page <= 5)
        if (!cancelled) setAbsences(toutes)
      } catch {
        if (!cancelled) setError('Impossible de charger les absences.')
      }
    }
    charger()
    return () => { cancelled = true }
  }, [eleveId])

  if (error) return <p className="hp-error-text">{error}</p>
  if (!absences) return <p className="hp-empty-text">Chargement des absences...</p>

  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="">{absences.length ? 'Choisir une absence' : 'Aucune absence à contester'}</option>
      {absences.map((p) => {
        const enCours = (p.requetes || []).some((r) => r.statut === 'en_attente')
        const date = p.seance?.date ? new Date(p.seance.date).toLocaleDateString('fr-FR') : ''
        return (
          <option key={p.id} value={p.id} disabled={enCours}>
            {date} — {p.seance?.cours?.matiere?.nom || 'Cours'} ({p.seance?.heure_debut}–{p.seance?.heure_fin}){enCours ? ' — requête en cours' : ''}
          </option>
        )
      })}
    </select>
  )
}
