import { CalendarDays, ClipboardCheck, FileText, LayoutDashboard, Bell, ScanLine, TriangleAlert, UserRound } from 'lucide-react'
import PortalLayout from '../components/portal/PortalLayout'
import { useStore } from '../services/mockStore'
import { load, notificationsStore } from '../services/studentService'

const nav = [
  { group: 'Mon suivi', items: [
    { to: '/student/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/student/scanner', label: 'Scanner ma présence', icon: ScanLine },
    { to: '/student/emploi-du-temps', label: 'Emploi du temps', icon: CalendarDays },
    { to: '/student/presences', label: 'Mes présences', icon: ClipboardCheck },
    { to: '/student/absences', label: 'Absences et retards', icon: TriangleAlert },
  ] },
  { group: 'Démarches', items: [
    { to: '/student/demandes', label: 'Mes demandes', icon: FileText },
    { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
  ] },
  { group: 'Compte', items: [{ to: '/student/profil', label: 'Mon profil', icon: UserRound }] },
]

/** Espace Élèves : mise en page commune (voir components/portal/PortalLayout). */
export default function StudentLayout() {
  const unread = useStore(notificationsStore).filter((n) => !n.read).length
  const config = {
    role: 'Espace élève', nav, load, profilePath: '/student/profil', counts: { unread },
    bell: { label: 'Notifications', to: '/student/notifications', count: unread },
  }
  return <PortalLayout config={config} />
}
