import api from '../../../services/api';
import { ServiceError } from './mockDb';

const KIND_BY_TYPE = {
  absence: 'absence', alerte_absences: 'absence', demande_traitee: 'request', contact_administration: 'absence',
};

function mapNotif(n) {
  let data = {};
  try { data = typeof n.data === 'string' ? JSON.parse(n.data) : (n.data || {}); } catch { /* données illisibles */ }
  const kind = data.type || n.type || '';
  return {
    id: n.id,
    type: KIND_BY_TYPE[kind] || 'system',
    title: data.nature_libelle || (kind === 'alerte_absences' ? `Alerte d'absences : ${data.eleve}` : data.eleve) || 'Notification',
    message: data.commentaire || data.decision_libelle || data.message
      || (kind === 'alerte_absences' ? `${data.eleve} (${data.classe || 'sans classe'}) cumule ${data.nombre_absences} absences consécutives.` : ''),
    read: Boolean(n.read_at ?? n.readAt),
    createdAt: n.created_at || n.createdAt || new Date().toISOString(),
    link: null,
  };
}

export async function listNotifications() {
  const res = await api.get('/notifications');
  const items = res.data?.notifications?.data;
  return (Array.isArray(items) ? items : []).map(mapNotif);
}

export async function setNotificationRead(id, read) {
  if (read) await api.post(`/notifications/${id}/lue`);
  return { id, read };
}

export async function markAllNotificationsRead() {
  await api.post('/notifications/tout-lire');
  return { ok: true };
}

export async function deleteNotification(id) {
  try {
    await api.delete(`/notifications/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Suppression impossible.');
  }
}

export async function listAlerts() {
  const res = await api.get('/admin/alertes');
  const items = res.data.data || res.data;
  return (Array.isArray(items) ? items : []).map(a => {
    const user = a.eleve?.user || {};
    const tuteur = a.eleve?.tuteurs?.[0];
    const parentUser = tuteur?.user || tuteur?.tuteur?.user;
    return {
      id: a.id,
      studentId: a.eleveId,
      studentName: `${user.prenom || ''} ${user.nom || ''}`.trim() || 'Inconnu',
      matricule: a.eleve?.matricule || '-',
      className: a.eleve?.classe?.nom || '-',
      status: a.statut === 'traitee' ? 'handled' : a.statut === 'vue' ? 'seen' : 'open',
      kind: 'repeated',
      count: a.nombreAbsences || 0,
      periodDays: a.periodeDebut && a.periodefin ? Math.max(1, Math.round((new Date(a.periodefin) - new Date(a.periodeDebut)) / 86400000)) : 30,
      createdAt: a.createdAt || a.created_at,
      note: '',
      parent: parentUser ? { name: `${parentUser.prenom || ''} ${parentUser.nom || ''}`.trim(), phone: parentUser.telephone || '', email: parentUser.email || '' } : null,
      threshold: 3,
    };
  });
}

export async function updateAlert(id, { status }) {
  const backendStatus = status === 'handled' ? 'traitee' : 'vue';
  try {
    await api.patch(`/admin/alertes/${id}`, { statut: backendStatus });
    const alerts = await listAlerts();
    return alerts.find(a => a.id === Number(id)) || { id, status };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}

export async function contactParent(alertId) {
  try {
    const { data } = await api.post(`/admin/alertes/${alertId}/contacter-parent`);
    return data;
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || "Le message n'a pas pu être envoyé.");
  }
}

export async function getBadgeCounts() {
  try {
    const { data } = await api.get('/admin/badges');
    return { unread: data.unread || 0, pendingRequests: data.pendingRequests || 0, openAlerts: data.openAlerts || 0 };
  } catch {
    return { unread: 0, pendingRequests: 0, openAlerts: 0 };
  }
}

export async function getLatestNotifications(n = 4) {
  try {
    return (await listNotifications()).slice(0, n);
  } catch {
    return [];
  }
}
