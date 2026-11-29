/** Notifications et alertes (SIMULÉ). */
import { getDb, commit, delay, clone, ServiceError, logActivity, studentName, pushNotification } from './mockDb';

export async function listNotifications() {
  await delay(220);
  return clone([...getDb().notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}
export function getUnreadCountSync() {
  return getDb().notifications.filter((n) => !n.read).length;
}
export async function setNotificationRead(id, read) {
  const n = getDb().notifications.find((x) => x.id === id);
  if (n) n.read = read;
  commit();
  return { id, read };
}
export async function markAllNotificationsRead() {
  await delay(200);
  getDb().notifications.forEach((n) => { n.read = true; });
  commit();
  return { ok: true };
}
export async function deleteNotification(id) {
  await delay(160);
  const db = getDb();
  db.notifications = db.notifications.filter((n) => n.id !== id);
  commit();
  return { deleted: true };
}

function decorateAlert(db, a) {
  const s = db.students.find((x) => x.id === a.studentId);
  return {
    ...a, studentName: studentName(s), matricule: s?.matricule || '-', className: db.classes.find((c) => c.id === s?.classId)?.name || '-',
    parent: s?.parent || null, threshold: db.settings.attendance.repeatedThreshold,
  };
}
export async function listAlerts() {
  await delay(220);
  const db = getDb();
  return clone([...db.alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((a) => decorateAlert(db, a)));
}
export async function updateAlert(id, { status, note }) {
  await delay(320);
  const db = getDb();
  const a = db.alerts.find((x) => x.id === id);
  if (!a) throw new ServiceError('Alerte introuvable.');
  if (status === 'handled' && (!note || note.trim().length < 5)) throw new ServiceError('Une note de suivi est obligatoire.', { note: 'Saisir une note de suivi (5 caractères minimum).' });
  a.status = status;
  a.note = (note || '').trim();
  logActivity('alert', `Alerte de ${studentName(db.students.find((s) => s.id === a.studentId))} ${status === 'handled' ? 'marquée comme traitée' : 'rouverte'}`);
  commit();
  return clone(decorateAlert(db, a));
}
export async function contactParent(alertId) {
  await delay(600);
  const db = getDb();
  const a = db.alerts.find((x) => x.id === alertId);
  const s = db.students.find((x) => x.id === a?.studentId);
  if (!s) throw new ServiceError('Élève introuvable.');
  pushNotification({ type: 'absence', title: `Parent de ${studentName(s)} contacté`, message: `Un message a été envoyé à ${s.parent.name} (${s.parent.email}) - envoi simulé.` });
  a.lastContactAt = new Date().toISOString();
  logActivity('alert', `Message envoyé au parent de ${studentName(s)} (simulation)`);
  commit();
  return { sent: true, to: s.parent.email };
}

/* Lectures synchrones légères pour la barre latérale et la barre supérieure (pastilles de comptage). */
export function getBadgeCounts() {
  const db = getDb();
  return {
    unread: db.notifications.filter((n) => !n.read).length,
    pendingRequests: db.requests.filter((r) => r.status === 'pending').length,
    openAlerts: db.alerts.filter((a) => a.status === 'open').length,
  };
}
export function getLatestNotifications(n = 4) {
  return clone([...getDb().notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n));
}
