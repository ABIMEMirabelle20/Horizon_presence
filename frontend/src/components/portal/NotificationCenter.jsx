import { useState } from 'react'
import { motion as Motion } from 'framer-motion'
import { CalendarDays, CheckCheck, CircleCheck, Clock, FileText, Info, TriangleAlert, UserX } from 'lucide-react'
import { Badge, Button, Card, EmptyState, FilterChips, PageHeader, formatDateTime, useToast } from './ui'
import { useStore } from '../../services/mockStore'

const ICONS = { absence: UserX, retard: Clock, demande: FileText, emploi: CalendarDays, alert: TriangleAlert, info: Info, success: CircleCheck }
const TONES = { absence: 'error', retard: 'warning', demande: 'info', emploi: 'info', alert: 'warning', info: 'info', success: 'success' }

/** Centre de notifications partagé par les espaces Élèves et Parents. `store` = createNotificationStore() (services/notifications.js). */
export default function NotificationCenter({ store, subtitle }) {
  const items = useStore(store)
  const [filter, setFilter] = useState('all')
  const unread = items.filter((n) => !n.read).length
  const list = items.filter((n) => filter === 'all' || !n.read).sort((a, b) => b.date.localeCompare(a.date))
  const toast = useToast()
  const fail = (e) => { toast.error('Action impossible', e.message); store.refresh().catch(() => {}) }
  const setRead = (id, read) => store.setRead(id, read).catch(fail)
  const readAll = () => store.readAll().catch(fail)

  return (
    <>
      <PageHeader title="Notifications" subtitle={`${subtitle ? `${subtitle} · ` : ''}${unread} non lue${unread > 1 ? 's' : ''}`}
        actions={<Button variant="secondary" icon={CheckCheck} onClick={readAll} disabled={unread === 0}>Tout marquer comme lu</Button>} />
      <div style={{ marginBottom: 18 }}>
        <FilterChips value={filter} onChange={setFilter} options={[{ value: 'all', label: 'Toutes', count: items.length }, { value: 'unread', label: 'Non lues', count: unread }]} />
      </div>
      {list.length === 0 ? <Card><EmptyState title="Aucune notification" text="Vous êtes à jour : rien à afficher pour ce filtre." /></Card> : (
        <div className="stack stack--sm">
          {list.map((n, i) => {
            const Icon = ICONS[n.type] || Info
            const tone = TONES[n.type] || 'info'
            return (
              <Motion.article key={n.id} className={`pt-notif ${n.read ? '' : 'is-unread'}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.3) }}>
                <span className={`list-row__icon list-row__icon--${tone}`}><Icon size={19} /></span>
                <div className="grow">
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><h3 className="pt-notif__title">{n.title}</h3>{!n.read && <Badge tone="info" dot={false}>Nouveau</Badge>}</div>
                  <p className="text-sm" style={{ marginTop: 2 }}>{n.message}</p>
                  <p className="text-xs text-muted" style={{ marginTop: 4 }}>{formatDateTime(n.date)}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setRead(n.id, !n.read)}>{n.read ? 'Marquer non lue' : 'Marquer lue'}</Button>
              </Motion.article>
            )
          })}
        </div>
      )}
    </>
  )
}
