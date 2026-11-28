import { getDb, commit, delay, clone, ServiceError, logActivity, studentName, countStatuses } from './mockDb';
import { uid, fmtTime } from '../utils/format';

const className = (db, id) => db.classes.find((c) => c.id === id)?.name || 'Non affecté';
const decorate = (db, s) => ({ ...s, className: className(db, s.classId) });

function validate(v, { partial } = {}) {
  const e = {};
  if (!v.lastName?.trim()) e.lastName = 'Le nom est obligatoire.';
  if (!v.firstName?.trim()) e.firstName = 'Les prénoms sont obligatoires.';
  if (!v.classId) e.classId = 'Choisir une classe.';
  if (!v.sex) e.sex = 'Choisir le sexe.';
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Adresse e-mail invalide.';
  if (!v.parent?.name?.trim()) e['parent.name'] = 'Le nom du parent est obligatoire.';
  if (!v.parent?.phone?.trim()) e['parent.phone'] = 'Le téléphone du parent est obligatoire.';
  if (v.parent?.email && !/^\S+@\S+\.\S+$/.test(v.parent.email)) e['parent.email'] = 'Adresse e-mail invalide.';
  if (Object.keys(e).length && !partial) throw new ServiceError('Le formulaire contient des erreurs.', e);
}

export async function listStudents() {
  await delay();
  const db = getDb();
  return clone(db.students.map((s) => decorate(db, s)));
}

export async function getStudent(id) {
  await delay(160);
  const db = getDb();
  const s = db.students.find((x) => x.id === id);
  if (!s) throw new ServiceError('Élève introuvable.');
  const history = db.sessions
    .filter((se) => se.records[id])
    .map((se) => {
      const course = db.courses.find((c) => c.id === se.courseId);
      const subject = db.subjects.find((x) => x.id === course?.subjectId);
      return { sessionId: se.id, date: se.date, time: `${fmtTime(se.start)} - ${fmtTime(se.end)}`, course: subject?.name || 'Cours', status: se.records[id] };
    });
  const summary = countStatuses(Object.fromEntries(history.map((h) => [h.sessionId, h.status])));
  return clone({ ...decorate(db, s), summary, history: history.slice(0, 10) });
}

export async function createStudent(values) {
  await delay(420);
  validate(values);
  const db = getDb();
  const n = db.students.length + 1;
  const student = {
    ...values, id: uid('st'), matricule: `HP-26-${String(n).padStart(4, '0')}`, status: values.status || 'active',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  db.students.unshift(student);
  logActivity('student', `Inscription de ${studentName(student)} en ${className(db, student.classId)}`);
  commit();
  return clone(decorate(db, student));
}

export async function updateStudent(id, values) {
  await delay(420);
  validate(values);
  const db = getDb();
  const i = db.students.findIndex((s) => s.id === id);
  if (i < 0) throw new ServiceError('Élève introuvable.');
  db.students[i] = { ...db.students[i], ...values, id };
  logActivity('student', `Mise à jour du dossier de ${studentName(db.students[i])}`);
  commit();
  return clone(decorate(db, db.students[i]));
}

export async function setStudentStatus(id, status) {
  await delay(300);
  const db = getDb();
  const s = db.students.find((x) => x.id === id);
  if (!s) throw new ServiceError('Élève introuvable.');
  s.status = status;
  logActivity('student', `${studentName(s)} a été ${status === 'active' ? 'réactivé(e)' : 'désactivé(e)'}`);
  commit();
  return clone(decorate(db, s));
}

export async function deleteStudent(id) {
  await delay(380);
  const db = getDb();
  const s = db.students.find((x) => x.id === id);
  if (!s) throw new ServiceError('Élève introuvable.');
  db.students = db.students.filter((x) => x.id !== id);
  logActivity('student', `Suppression du dossier de ${studentName(s)}`);
  commit();
  return { deleted: true };
}
