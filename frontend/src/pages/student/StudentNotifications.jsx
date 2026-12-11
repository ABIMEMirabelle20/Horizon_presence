import NotificationCenter from '../../components/portal/NotificationCenter'
import { classInfo, notificationsStore } from '../../services/studentService'

export default function StudentNotifications() {
  return <NotificationCenter store={notificationsStore} subtitle={`Classe ${classInfo.classe}`} />
}
