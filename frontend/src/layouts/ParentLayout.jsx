import { Bell, ClipboardCheck, FilePlus2, LayoutDashboard, UserRound, Users } from 'lucide-react'
import PortalLayout from '../components/portal/PortalLayout'
import { useStore } from '../services/mockStore'
import { load, notificationsStore } from '../services/parentService'

const nav = [
  { group: 'Mes enfants', items: [
    { to: '/parent/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/parent/enfants', label: 'Mes enfants', icon: Users },
    { to: '/parent/assiduite', label: 'Assiduité', icon: ClipboardCheck },
    { to: '/parent/justifier-absence', label: 'Justifier une absence', icon: FilePlus2 },
  ] },
  { group: 'Communication', items: [{ to: '/parent/notifications', label: 'Notifications', icon: Bell, badge: 'unread' }] },
  { group: 'Compte', items: [{ to: '/parent/profil', label: 'Mon profil', icon: UserRound }] },
]

/** Espace Parents : mise en page commune (voir components/portal/PortalLayout). */
export default function ParentLayout() {
  const unread = useStore(notificationsStore).filter((n) => !n.read).length
  const config = {
    role: 'Espace parent', nav, load, profilePath: '/parent/profil', counts: { unread },
    bell: { label: 'Notifications', to: '/parent/notifications', count: unread },
  }
  return <PortalLayout config={config} />
}
