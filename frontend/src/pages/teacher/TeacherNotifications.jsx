import { useEffect, useState, useCallback } from 'react'
import api from '../../services/api'

function notifText(n) {
  const d = n.data || {}
  if (d.type === 'absence') return `${d.eleve} absent(e) en ${d.matiere} (${d.classe}) le ${d.date}`
  if (d.type === 'alerte_absences') return `Alerte : ${d.eleve} (${d.classe}) a ${d.nombre_absences} absences consécutives`
  if (d.type === 'requete_traitee') return `Requête traitée pour ${d.eleve} — statut : ${d.statut}`
  if (d.type === 'permission_traitee') return `Permission traitée pour ${d.eleve} — statut : ${d.statut}`
  return d.message || 'Notification'
}

export default function TeacherNotifications() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    api.get('/notifications')
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
  }, [])

  useEffect(() => { load() }, [load])

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/lue`)
    load()
  }

  const markAllRead = async () => {
    await api.post('/notifications/tout-lire')
    load()
  }

  if (error) return <div className="hp-error"><p>{error}</p><button className="hp-btn hp-btn-primary" onClick={load}>Réessayer</button></div>
  if (!data) return <div className="hp-loading">Chargement...</div>

  const notifications = data.notifications?.data || []

  return (
    <>
      <div className="hp-flex" style={{ justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 className="hp-page-title">Notifications</h1>
          <p className="hp-page-subtitle">{data.non_lues} non lue{data.non_lues > 1 ? 's' : ''}</p>
        </div>
        {data.non_lues > 0 && (
          <button className="hp-btn hp-btn-outline hp-btn-sm" onClick={markAllRead}>Tout marquer comme lu</button>
        )}
      </div>

      <div className="hp-panel">
        {notifications.length === 0 ? (
          <p className="hp-empty">Aucune notification.</p>
        ) : (
          notifications.map(n => (
            <div key={n.id} className="hp-notification-item" style={{ opacity: n.read_at ? 0.6 : 1 }}>
              {!n.read_at && <span className="hp-notification-dot" />}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, marginBottom: 4 }}>{notifText(n)}</div>
                <div style={{ fontSize: 12, color: '#829AB1' }}>{new Date(n.created_at).toLocaleString('fr-FR')}</div>
              </div>
              {!n.read_at && (
                <button className="hp-btn hp-btn-sm hp-btn-outline" onClick={() => markRead(n.id)}>Lue</button>
              )}
            </div>
          ))
        )}
      </div>
    </>
  )
}
