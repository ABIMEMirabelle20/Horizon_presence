/** Supervision des présences (SIMULÉ). */
import { getDb, commit, delay, clone, ServiceError, logActivity, studentName, teacherName, countStatuses } from './mockDb';
import { normalize, uid } from '../utils/format';

function summarize(db, se) {
  const ids = new Set(db.students.map((s) => s.id));
  const counts = countStatuses(se.records, ids);
  const course = db.courses.find((c) => c.id === se.courseId);
  const subject = db.subjects.find((s) => s.id === course?.subjectId);
  return {
    id: se.id, date: se.date, start: se.start, end: se.end, room: se.room, status: se.status,
    classId: se.classId, courseId: se.courseId, teacherId: se.teacherId,
    className: db.classes.find((c) => c.id === se.classId)?.name || '-',
    subjectName: subject?.name || 'Cours',
    teacherName: teacherName(db.teachers.find((t) => t.id === se.teacherId)),
    corrected: se.corrections.length > 0, ...counts,
  };
}

export async function listSessions(f = {}) {
  await delay(260);
  const db = getDb();
  const q = normalize(f.q || '');
  let list = db.sessions.map((se) => summarize(db, se));
  list = list.filter((s) => {
    if (f.classId && s.classId !== f.classId) return false;
    if (f.teacherId && s.teacherId !== f.teacherId) return false;
    if (f.courseId && s.courseId !== f.courseId) return false;
    if (f.from && s.date < f.from) return false;
    if (f.to && s.date > f.to) return false;
    if (f.studentId) {
      const raw = db.sessions.find((x) => x.id === s.id);
      if (!raw.records[f.studentId]) return false;
    }
    if (f.flag === 'corrected' && !s.corrected) return false;
    if (f.flag === 'low' && s.rate >= 80) return false;
    if (q && !normalize(`${s.subjectName} ${s.className} ${s.teacherName} ${s.room}`).includes(q)) return false;
    return true;
  });
  return clone(list);
}

export async function getSession(id) {
  await delay(180);
  const db = getDb();
  const se = db.sessions.find((x) => x.id === id);
  if (!se) throw new ServiceError('Séance introuvable.');
  const rows = Object.entries(se.records)
    .map(([sid, status]) => ({ student: db.students.find((s) => s.id === sid), status }))
    .filter((r) => r.student)
    .sort((a, b) => a.student.lastName.localeCompare(b.student.lastName, 'fr'));
  const corrections = se.corrections.map((c) => ({ ...c, studentName: studentName(db.students.find((s) => s.id === c.studentId)) }));
  return clone({ ...summarize(db, se), rows, corrections });
}

export async function correctRecord(sessionId, studentId, status, reason) {
  await delay(380);
  if (!reason || reason.trim().length < 8) throw new ServiceError('Le motif de correction est obligatoire (8 caractères minimum).', { reason: 'Saisir un motif détaillé (8 caractères minimum).' });
  const db = getDb();
  const se = db.sessions.find((x) => x.id === sessionId);
  if (!se || !se.records[studentId]) throw new ServiceError('Enregistrement introuvable.');
  const from = se.records[studentId];
  if (from === status) throw new ServiceError("Le statut choisi est identique au statut actuel.", { status: 'Choisir un statut différent.' });
  se.records[studentId] = status;
  se.corrections.unshift({ id: uid('cr'), studentId, from, to: status, reason: reason.trim(), by: `${db.adminProfile.firstName} ${db.adminProfile.lastName}`, at: new Date().toISOString() });
  logActivity('attendance', `Correction de présence de ${studentName(db.students.find((s) => s.id === studentId))} (${from} vers ${status})`);
  commit();
  return { corrected: true };
}

export async function getFilterOptions() {
  const db = getDb();
  return clone({
    classes: db.classes.map((c) => ({ value: c.id, label: c.name })),
    teachers: db.teachers.map((t) => ({ value: t.id, label: teacherName(t) })),
    courses: db.courses.map((co) => ({ value: co.id, label: `${db.subjects.find((s) => s.id === co.subjectId)?.name} (${db.classes.find((c) => c.id === co.classId)?.name})` })),
    students: db.students.map((s) => ({ value: s.id, label: `${s.lastName} ${s.firstName}` })).sort((a, b) => a.label.localeCompare(b.label, 'fr')),
  });
}
