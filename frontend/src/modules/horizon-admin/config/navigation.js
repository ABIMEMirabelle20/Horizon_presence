import { LayoutDashboard, GraduationCap, School, CalendarDays, ClipboardCheck, Inbox, Bell, ChartColumn, Settings } from 'lucide-react';
import { adminPath } from './moduleConfig';

/** Navigation du module d'administration. `badge` référence une clé de getBadgeCounts(). */
export function getAdminNavigation() {
  return [
    { group: 'Pilotage', items: [
      { to: adminPath('/dashboard'), label: 'Tableau de bord', icon: LayoutDashboard },
      { to: adminPath('/attendance'), label: 'Présences', icon: ClipboardCheck },
      { to: adminPath('/requests'), label: 'Demandes', icon: Inbox, badge: 'pendingRequests' },
      { to: adminPath('/notifications'), label: 'Notifications', icon: Bell, badge: 'unread' },
      { to: adminPath('/reports'), label: 'Rapports', icon: ChartColumn },
    ] },
    { group: 'Gestion', items: [
      { to: adminPath('/students'), label: 'Élèves', icon: GraduationCap },
      { to: adminPath('/classes'), label: 'Classes et cours', icon: School },
      { to: adminPath('/timetable'), label: 'Emploi du temps', icon: CalendarDays },
    ] },
    { group: 'Plateforme', items: [
      { to: adminPath('/settings'), label: 'Paramètres', icon: Settings },
    ] },
  ];
}
