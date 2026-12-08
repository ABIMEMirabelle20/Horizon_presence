import { useEffect, useState } from 'react'
import { useAuth } from '../../context/auth'
import api from '../../services/api'

const STATUT_LABEL = { planifiee: 'Planifiée', ouverte: 'Ouverte', cloturee: 'Clôturée' }

export default function TeacherDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/enseignant/tableau-de-bord')
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
  }, [])

  if (error) return <div className="hp-error"><p>{error}</p><button className="hp-btn hp-btn-primary" onClick={() => window.location.reload()}>Réessayer</button></div>
  if (!data) return <div className="hp-loading">Chargement...</div>

  const taux = data.statistiques_30_jours?.taux_presence

  return (
    <>
      <h1 className="hp-page-title">Bonjour {user?.firstName}</h1>
      <p className="hp-page-subtitle">Tableau de bord enseignant</p>

      <div className="hp-stats">
        <div className="hp-stat-card">
          <div className="hp-stat-label">Mes classes</div>
          <div className="hp-stat-value">{data.nb_classes}</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-label">Mes élèves</div>
          <div className="hp-stat-value">{data.nb_eleves}</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-label">Taux de présence (30j)</div>
          <div className="hp-stat-value">{taux != null ? `${taux} %` : '—'}</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-label">Séances aujourd'hui</div>
          <div className="hp-stat-value">{data.seances_du_jour?.length || 0}</div>
        </div>
      </div>

      <div className="hp-grid-2">
        <div className="hp-panel">
          <div className="hp-panel-header">
            <h2 className="hp-panel-title">Séances du jour</h2>
          </div>
          {data.seances_du_jour?.length === 0 ? (
            <p className="hp-empty">Aucune séance prévue aujourd'hui.</p>
          ) : (
            <table className="hp-table">
              <thead>
                <tr>
                  <th>Matière</th>
                  <th>Classe</th>
                  <th>Horaire</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.seances_du_jour.map(s => (
                  <tr key={s.id}>
                    <td>{s.cours?.matiere?.nom}</td>
                    <td>{s.cours?.classe?.nom}</td>
                    <td>{s.heure_debut} – {s.heure_fin}</td>
                    <td><span className={`hp-badge hp-badge-${s.statut}`}>{STATUT_LABEL[s.statut] || s.statut}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="hp-panel">
          <div className="hp-panel-header">
            <h2 className="hp-panel-title">Absences récentes</h2>
          </div>
          {data.absences_recentes?.length === 0 ? (
            <p className="hp-empty">Aucune absence récente.</p>
          ) : (
            <table className="hp-table">
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Matière</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.absences_recentes.map(a => (
                  <tr key={a.id}>
                    <td>{a.eleve?.user?.nom_complet}</td>
                    <td>{a.seance?.cours?.matiere?.nom}</td>
                    <td>{a.seance?.date ? new Date(a.seance.date).toLocaleDateString('fr-FR') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}
