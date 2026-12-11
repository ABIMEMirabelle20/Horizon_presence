/** Notifications et alertes (API Laravel). */
import { http } from './http';

export const listNotifications = () => http.get('/notifications');
export const setNotificationRead = (id, read) => http.patch(`/notifications/${id}`, { read });
export const markAllNotificationsRead = () => http.post('/notifications/read-all');
export const deleteNotification = (id) => http.delete(`/notifications/${id}`);

export const listAlerts = () => http.get('/admin/alerts');
export const updateAlert = (id, { status, note }) => http.patch(`/admin/alerts/${id}`, { status, note });
export const contactParent = (alertId) => http.post(`/admin/alerts/${alertId}/contact`);

/* Pastilles (barre latérale, barre supérieure) : chargées depuis l'API et gardées en cache pour les lectures synchrones. */
let cache = { unread: 0, pendingRequests: 0, openAlerts: 0, latest: [] };
export async function fetchBadges() {
  cache = await http.get('/admin/badges');
  return cache;
}
export const getBadgeCounts = () => ({ unread: cache.unread, pendingRequests: cache.pendingRequests, openAlerts: cache.openAlerts });
export const getUnreadCountSync = () => cache.unread;
export const getLatestNotifications = (n = 4) => cache.latest.slice(0, n);
