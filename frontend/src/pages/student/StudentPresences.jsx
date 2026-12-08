import { useEffect, useState } from 'react'
import { useAuth } from '../../context/auth'
import api from '../../services/api'

const STATUTS = [
  { value: '', label: 'Tous' },
  { value: 'present', label: 'Présent' },
  { value: 'absent', label: 'Absent' },
  { value: 'retard', label: 'Retard' },
  { value: 'excuse', label: 'Excusé' },
]
const BADGE = { present: 'hp-badge--present', absent: 'hp-badge--absent', retard: 'hp-badge--retard', excuse: 'hp-badge--excuse' }
const LABEL = { present: 'Présent', absent: 'Absent', retard: 'Retard', excuse: 'Excusé' }

export default function StudentPresences() {
  const { user } = useAuth()
  const eleveId = user?.eleve?.id
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)
  const [statut, setStatut] = useState('')
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')

  useEffect(() => {
    if (!eleveId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement de données déclenché par l'effet
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (statut) params.set('statut', statut)
    if (du) params.set('du', du)
    if (au) params.set('au', au)
    api.get(`/eleves/${eleveId}/presences?${params}`)
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
      .finally(() => setLoading(false))
  }, [eleveId, page, statut, du, au])

  if (!eleveId) return <div className="hp-error">Profil élève introuvable.</div>

  const stats = data?.statistiques
  const presences = data?.presences

  return (
    <div className="hp-page">
      <div className="hp-page-header">
        <h1>Mes présences</h1>
      </div>

      {stats && (
        <div className="hp-stats-grid">
          <div className="hp-stat-card"><div className="hp-stat-value">{stats.taux_presence != null ? `${stats.taux_presence} %` : '—'}</div><div className="hp-stat-label">Taux de présence</div></div>
          <div className="hp-stat-card"><div className="hp-stat-value">{stats.presents}</div><div className="hp-stat-label">Présences</div></div>
          <div className="hp-stat-card"><div className="hp-stat-value">{stats.absences}</div><div className="hp-stat-label">Absences</div></div>
          <div className="hp-stat-card"><div className="hp-stat-value">{stats.retards}</div><div className="hp-stat-label">Retards</div></div>
        </div>
      )}

      <div className="hp-card">
        <div className="hp-filters">
          <select value={statut} onChange={e => { setStatut(e.target.value); setPage(1) }} className="hp-select">
            {STATUTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <input type="date" value={du} onChange={e => { setDu(e.target.value); setPage(1) }} className="hp-input" placeholder="Du" />
          <input type="date" value={au} onChange={e => { setAu(e.target.value); setPage(1) }} className="hp-input" placeholder="Au" />
        </div>

        {loading && <div className="hp-loading">Chargement...</div>}
        {error && <div className="hp-error">{error}</div>}

        {!loading && !error && (
          <>
            {presences?.data?.length === 0 && <p className="hp-empty-text">Aucune présence trouvée.</p>}
            {presences?.data?.length > 0 && (
              <table className="hp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Matière</th>
                    <th>Horaire</th>
                    <th>Statut</th>
                    <th>Requête</th>
                  </tr>
                </thead>
                <tbody>
                  {presences.data.map(p => (
                    <tr key={p.id}>
                      <td>{p.seance?.date && new Date(p.seance.date).toLocaleDateString('fr-FR')}</td>
                      <td>{p.seance?.cours?.matiere?.nom}</td>
                      <td>{p.seance?.heure_debut} – {p.seance?.heure_fin}</td>
                      <td><span className={`hp-badge ${BADGE[p.statut] || ''}`}>{LABEL[p.statut] || p.statut}</span></td>
                      <td>{p.requetes?.length > 0 ? '✓' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {presences && presences.last_page > 1 && (
              <div className="hp-pagination">
                <button className="hp-btn hp-btn--secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Précédent</button>
                <span>Page {presences.current_page} / {presences.last_page}</span>
                <button className="hp-btn hp-btn--secondary" disabled={page >= presences.last_page} onClick={() => setPage(p => p + 1)}>Suivant</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
