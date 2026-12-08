import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function ParentNotifications() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load(1) }, [])

  async function load(p) {
    try {
      const { data: res } = await api.get(`/notifications?page=${p}`)
      setData(res)
    } catch { /* erreur ignorée */ } finally {
      setLoading(false)
    }
  }

  async function markRead(id) {
    try {
      await api.post(`/notifications/${id}/lue`)
      setData(prev => ({
        ...prev,
        non_lues: Math.max(0, (prev?.non_lues || 1) - 1),
        notifications: {
          ...prev.notifications,
          data: prev.notifications.data.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n),
        },
      }))
    } catch { /* erreur ignorée */ }
  }

  async function markAllRead() {
    try {
      await api.post('/notifications/tout-lire')
      setData(prev => ({
        ...prev,
        non_lues: 0,
        notifications: {
          ...prev.notifications,
          data: prev.notifications.data.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() })),
        },
      }))
    } catch { /* erreur ignorée */ }
  }

  if (loading && !data) return <div className="hp-loading">Chargement...</div>

  const notifications = data?.notifications?.data || []
  const { current_page = 1, last_page = 1 } = data?.notifications || {}

  return (
    <div>
      <div className="hp-page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>Notifications {data?.non_lues ? <span className="hp-notif-badge">{data.non_lues}</span> : null}</h1>
          {data?.non_lues > 0 && <button className="hp-btn hp-btn--secondary" onClick={markAllRead}>Tout marquer comme lu</button>}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="hp-empty">Aucune notification</div>
      ) : (
        <div className="hp-notif-list">
          {notifications.map(n => {
            const d = n.data || {}
            return (
              <div key={n.id} className={`hp-notif-item ${!n.read_at ? 'hp-notif-item--unread' : ''}`} onClick={() => !n.read_at && markRead(n.id)}>
                <div className="hp-notif-icon">{d.type === 'absence' ? '⚠️' : d.type === 'alerte_absences' ? '🚨' : '📩'}</div>
                <div className="hp-notif-body">
                  <div className="hp-notif-text">
                    {d.type === 'absence' && `${d.eleve} a été absent(e) en ${d.matiere} le ${d.date} (${d.heure_debut}–${d.heure_fin})`}
                    {d.type === 'alerte_absences' && `Alerte : ${d.eleve} (${d.classe}) a cumulé ${d.nombre_absences} absences consécutives`}
                    {!['absence', 'alerte_absences'].includes(d.type) && (d.message || JSON.stringify(d))}
                  </div>
                  <div className="hp-notif-time">{new Date(n.created_at).toLocaleString('fr-FR')}</div>
                </div>
                {!n.read_at && <span className="hp-notif-dot" />}
              </div>
            )
          })}
        </div>
      )}

      {last_page > 1 && (
        <div className="hp-pagination">
          <button className="hp-btn hp-btn--secondary" disabled={current_page <= 1} onClick={() => load(current_page - 1)}>Précédent</button>
          <span>Page {current_page} / {last_page}</span>
          <button className="hp-btn hp-btn--secondary" disabled={current_page >= last_page} onClick={() => load(current_page + 1)}>Suivant</button>
        </div>
      )}
    </div>
  )
}
