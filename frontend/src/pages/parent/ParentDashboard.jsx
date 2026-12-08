import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import api from '../../services/api'

export default function ParentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [childrenData, setChildrenData] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(null)

  const enfants = user?.tuteur?.eleves || []
  const loading = enfants.length > 0 && !loaded

  useEffect(() => {
    if (!enfants.length) return

    let cancelled = false
    async function load() {
      try {
        const results = await Promise.all(
          enfants.map(async (enfant) => {
            const { data } = await api.get(`/eleves/${enfant.id}/resume`)
            return { enfant, resume: data }
          })
        )
        if (!cancelled) setChildrenData(results)
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || err.message)
      } finally {
        if (!cancelled) setLoaded(true)
      }
    }
    load()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chargement unique au montage
  }, [])

  if (loading) return <div className="hp-loading">Chargement...</div>
  if (error) return <div className="hp-error">{error}<br /><button className="hp-btn hp-btn--primary" onClick={() => window.location.reload()}>Réessayer</button></div>

  return (
    <div>
      <div className="hp-page-header">
        <h1>Bonjour {user?.firstName}</h1>
        <p>Suivi de présence de vos enfants</p>
      </div>

      {enfants.length === 0 ? (
        <div className="hp-empty">Aucun enfant rattaché à votre compte.</div>
      ) : (
        <div className="hp-children-grid">
          {childrenData.map(({ enfant, resume }) => {
            const stats = resume.statistiques || {}
            return (
              <div key={enfant.id} className="hp-child-card" onClick={() => navigate(`/parent/enfants/${enfant.id}`)}>
                <div className="hp-child-card-header">
                  {enfant.user?.photo_url
                    ? <img src={enfant.user.photo_url} alt="" className="hp-child-avatar" />
                    : <span className="hp-child-avatar hp-child-avatar--initials">{(enfant.user?.prenom?.[0] || '') + (enfant.user?.nom?.[0] || '')}</span>
                  }
                  <div>
                    <h3>{enfant.user?.nom_complet || `${enfant.user?.prenom} ${enfant.user?.nom}`}</h3>
                    <span className="hp-child-class">{enfant.classe?.nom}</span>
                  </div>
                </div>
                <div className="hp-child-card-stats">
                  <div className="hp-child-stat">
                    <span className="hp-child-stat-value" style={{ color: (stats.taux_presence ?? 100) >= 80 ? '#27AE60' : '#E74C3C' }}>
                      {stats.taux_presence != null ? `${stats.taux_presence}%` : '—'}
                    </span>
                    <span className="hp-child-stat-label">Présence</span>
                  </div>
                  <div className="hp-child-stat">
                    <span className="hp-child-stat-value">{stats.total || 0}</span>
                    <span className="hp-child-stat-label">Séances</span>
                  </div>
                  <div className="hp-child-stat">
                    <span className="hp-child-stat-value" style={{ color: '#E74C3C' }}>{stats.absences || 0}</span>
                    <span className="hp-child-stat-label">Absences</span>
                  </div>
                  <div className="hp-child-stat">
                    <span className="hp-child-stat-value" style={{ color: '#F39C12' }}>{stats.retards || 0}</span>
                    <span className="hp-child-stat-label">Retards</span>
                  </div>
                </div>
                <div className="hp-child-card-footer">
                  <span>Voir le détail →</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
