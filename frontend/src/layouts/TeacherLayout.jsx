import { Bell, CalendarDays, ChartColumn, ClipboardCheck, LayoutDashboard, School, UserRound } from 'lucide-react'
import PortalLayout from '../components/portal/PortalLayout'
import { useStore } from '../services/mockStore'
import { appelsStore, elevesASurveiller, load } from '../services/teacherService'

const nav = [
  { group: 'Enseignement', items: [
    { to: '/teacher/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/teacher/appel', label: "Faire l'appel", icon: ClipboardCheck },
    { to: '/teacher/classes', label: 'Mes classes', icon: School },
    { to: '/teacher/emploi-du-temps', label: 'Emploi du temps', icon: CalendarDays },
  ] },
  { group: 'Suivi', items: [{ to: '/teacher/rapports', label: 'Mes rapports', icon: ChartColumn }] },
  { group: 'Compte', items: [{ to: '/teacher/profil', label: 'Mon profil', icon: UserRound }] },
]

/** Espace Enseignants : la cloche signale les élèves à surveiller (absences consécutives). */
export default function TeacherLayout() {
  useStore(appelsStore) // recalcule la pastille une fois les données chargées
  const alerts = elevesASurveiller().length
  const config = {
    role: 'Espace enseignant', nav, load, profilePath: '/teacher/profil', counts: {},
    bell: { label: 'Élèves à surveiller', to: '/teacher/dashboard', count: alerts, icon: Bell },
  }
  return <PortalLayout config={config} />
}
