import { useEffect, useState } from 'react'
import { useAuth } from '../../context/auth'
import api from '../../services/api'

const BADGE = { present: 'hp-badge--present', absent: 'hp-badge--absent', retard: 'hp-badge--retard', excuse: 'hp-badge--excuse' }
const LABEL = { present: 'Présent', absent: 'Absent', retard: 'Retard', excuse: 'Excusé' }

export default function StudentDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const eleveId = user?.eleve?.id

  useEffect(() => {
    if (!eleveId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement de données déclenché par l'effet
    setLoading(true)
    api.get(`/eleves/${eleveId}/resume`)
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
      .finally(() => setLoading(false))
  }, [eleveId])

  if (!eleveId) return <div className="hp-error">Profil élève introuvable.</div>
  if (loading) return <div className="hp-loading">Chargement...</div>
  if (error) return <div className="hp-error">{error}</div>

  const { eleve, statistiques: stats, cours_du_jour, derniers_ecarts } = data

  return (
    <div className="hp-page">
      <div className="hp-page-header">
        <h1>Bonjour {user.firstName}</h1>
        <p>Classe : {eleve?.classe?.nom || '—'}</p>
      </div>

      <div className="hp-stats-grid">
        <div className="hp-stat-card">
          <div className="hp-stat-value">{stats?.taux_presence != null ? `${stats.taux_presence} %` : '—'}</div>
          <div className="hp-stat-label">Taux de présence</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-value">{stats?.total ?? 0}</div>
          <div className="hp-stat-label">Séances total</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-value">{stats?.absences ?? 0}</div>
          <div className="hp-stat-label">Absences</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-value">{stats?.retards ?? 0}</div>
          <div className="hp-stat-label">Retards</div>
        </div>
      </div>

      <div className="hp-grid-2">
        <div className="hp-card">
          <h2 className="hp-card-title">Cours du jour</h2>
          {cours_du_jour?.length === 0 && <p className="hp-empty-text">Aucun cours aujourd'hui.</p>}
          <ul className="hp-list">
            {cours_du_jour?.map((c, i) => (
              <li key={i} className="hp-list-item">
                <div className="hp-list-primary">{c.cours?.matiere?.nom}</div>
                <div className="hp-list-secondary">
                  {c.heure_debut} – {c.heure_fin}
                  {c.cours?.enseignant?.user?.nom_complet && ` · ${c.cours.enseignant.user.nom_complet}`}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="hp-card">
          <h2 className="hp-card-title">Derniers écarts</h2>
          {derniers_ecarts?.length === 0 && <p className="hp-empty-text">Aucun écart récent.</p>}
          <ul className="hp-list">
            {derniers_ecarts?.map((p, i) => (
              <li key={i} className="hp-list-item">
                <div className="hp-list-primary">
                  {p.seance?.cours?.matiere?.nom}
                  <span className={`hp-badge ${BADGE[p.statut] || ''}`}>{LABEL[p.statut] || p.statut}</span>
                </div>
                <div className="hp-list-secondary">
                  {p.seance?.date && new Date(p.seance.date).toLocaleDateString('fr-FR')}
                  {' · '}{p.seance?.heure_debut} – {p.seance?.heure_fin}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
