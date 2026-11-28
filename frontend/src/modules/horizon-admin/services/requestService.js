/** Demandes d'absence et plaintes (SIMULÉ). */
import { getDb, commit, delay, clone, ServiceError, logActivity, studentName, pushNotification } from './mockDb';
import { uid } from '../utils/format';

function decorate(db, r) {
  const s = db.students.find((x) => x.id === r.studentId);
  const course = db.courses.find((c) => c.id === r.courseId);
  const subject = db.subjects.find((x) => x.id === course?.subjectId);
  return {
    ...r, studentName: studentName(s), matricule: s?.matricule || '-', className: db.classes.find((c) => c.id === s?.classId)?.name || '-',
    parent: s?.parent || null, courseName: subject?.name || null,
  };
}

export async function listRequests() {
  await delay();
  const db = getDb();
  return clone([...db.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => decorate(db, r)));
}

export async function createRequest(values) {
  await delay(420);
  const e = {};
  if (!values.studentId) e.studentId = 'Choisir un élève.';
  if (!values.absenceDate) e.absenceDate = "Indiquer la date de l'absence.";
  if (!values.reason || values.reason.trim().length < 15) e.reason = 'Décrire le motif (15 caractères minimum).';
  if (values.type === 'complaint' && !values.courseId) e.courseId = 'Choisir le cours concerné.';
  if (Object.keys(e).length) throw new ServiceError('Le formulaire contient des erreurs.', e);
  const db = getDb();
  const r = { id: uid('rq'), status: 'pending', createdAt: new Date().toISOString(), documents: values.documents || [], courseId: values.courseId || null, ...values, reason: values.reason.trim() };
  db.requests.unshift(r);
  logActivity('request', `${r.type === 'permission' ? 'Demande de permission' : 'Plainte'} enregistrée pour ${studentName(db.students.find((s) => s.id === r.studentId))}`);
  commit();
  return clone(decorate(db, r));
}

export async function decideRequest(id, { status, comment }) {
  await delay(420);
  const db = getDb();
  const r = db.requests.find((x) => x.id === id);
  if (!r) throw new ServiceError('Demande introuvable.');
  if (r.status !== 'pending') throw new ServiceError('Cette demande a déjà été traitée.');
  if (status === 'rejected' && (!comment || comment.trim().length < 8)) {
    throw new ServiceError('Un motif de refus est obligatoire.', { comment: 'Saisir le motif du refus (8 caractères minimum).' });
  }
  if (r.type === 'complaint' && status === 'processed' && (!comment || comment.trim().length < 8)) {
    throw new ServiceError('Une réponse à la plainte est obligatoire.', { comment: 'Saisir la réponse apportée (8 caractères minimum).' });
  }
  r.status = status;
  r.adminComment = (comment || '').trim() || (status === 'approved' ? 'Demande approuvée.' : '');
  r.decidedAt = new Date().toISOString();
  const name = studentName(db.students.find((s) => s.id === r.studentId));
  const verb = status === 'approved' ? 'approuvée' : status === 'rejected' ? 'rejetée' : 'traitée';
  logActivity('request', `${r.type === 'permission' ? 'Permission' : 'Plainte'} de ${name} ${verb}`);
  pushNotification({ type: 'request', title: `${r.type === 'permission' ? 'Permission' : 'Plainte'} ${verb}`, message: `La demande de ${name} a été ${verb}. Le parent a été informé (simulation).`, link: '/requests' });
  commit();
  return clone(decorate(db, r));
}
