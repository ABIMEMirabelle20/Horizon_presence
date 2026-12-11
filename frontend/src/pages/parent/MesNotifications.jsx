import NotificationCenter from '../../components/portal/NotificationCenter'
import { notificationsStore } from '../../services/parentService'

export default function MesNotifications() {
  return <NotificationCenter store={notificationsStore} subtitle="Vos enfants" />
}
