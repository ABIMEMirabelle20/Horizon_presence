import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function StudentNotifications() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = () => {
    setLoading(true)
    api.get('/notifications')
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
      .finally(() => setLoading(false))
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement de données déclenché par l'effet
  useEffect(load, [])

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/lue`)
    load()
  }

  const markAllRead = async () => {
    await api.post('/notifications/tout-lire')
    load()
  }

  if (loading) return <div className="hp-loading">Chargement...</div>
  if (error) return <div className="hp-error">{error}</div>

  const notifs = data?.notifications?.data || []
  const nonLues = data?.non_lues || 0

  return (
    <div className="hp-page">
      <div className="hp-page-header">
        <h1>Notifications</h1>
        {nonLues > 0 && (
          <button className="hp-btn hp-btn--secondary" onClick={markAllRead}>Tout marquer comme lu ({nonLues})</button>
        )}
      </div>

      <div className="hp-card">
        {notifs.length === 0 && <p className="hp-empty-text">Aucune notification.</p>}
        <ul className="hp-notif-list">
          {notifs.map(n => {
            const d = n.data || {}
            return (
              <li key={n.id} className={`hp-notif-item ${!n.read_at ? 'hp-notif-item--unread' : ''}`}>
                <div className="hp-notif-content">
                  <div className="hp-notif-type">{d.type === 'absence' ? 'Absence enregistrée' : d.type === 'alerte_absences' ? 'Alerte absences' : d.type || 'Notification'}</div>
                  <div className="hp-notif-detail">
                    {d.matiere && <span>{d.matiere} · </span>}
                    {d.date && <span>{new Date(d.date).toLocaleDateString('fr-FR')} · </span>}
                    {d.eleve && <span>{d.eleve}</span>}
                    {d.nombre_absences && <span> · {d.nombre_absences} absences consécutives</span>}
                  </div>
                  <div className="hp-notif-time">{new Date(n.created_at).toLocaleString('fr-FR')}</div>
                </div>
                {!n.read_at && (
                  <button className="hp-btn hp-btn--small" onClick={() => markRead(n.id)}>Marquer lu</button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
