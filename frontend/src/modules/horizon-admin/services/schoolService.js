/** Classes, matières, cours et enseignants (SIMULÉ). */
import { getDb, commit, delay, clone, ServiceError, logActivity, teacherName, countStatuses } from './mockDb';
import { uid } from '../utils/format';

const req = (v, label) => (!String(v ?? '').trim() ? `${label} est obligatoire.` : null);
const throwIf = (e) => { if (Object.keys(e).length) throw new ServiceError('Le formulaire contient des erreurs.', e); };
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));

/* ---------- Classes ---------- */
export async function listClasses() {
  await delay();
  const db = getDb();
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30);
  return clone(db.classes.map((c) => {
    const ids = new Set(db.students.filter((s) => s.classId === c.id).map((s) => s.id));
    const recent = db.sessions.filter((se) => se.classId === c.id && new Date(se.date) >= cutoff);
    const agg = { present: 0, absent: 0, late: 0 };
    recent.forEach((se) => { const k = countStatuses(se.records, ids); agg.present += k.present; agg.absent += k.absent; agg.late += k.late; });
    const total = agg.present + agg.absent + agg.late;
    return {
      ...c,
      studentCount: ids.size,
      courseCount: db.courses.filter((co) => co.classId === c.id).length,
      mainTeacherName: teacherName(db.teachers.find((t) => t.id === c.mainTeacherId)),
      rate: total ? Math.round(((agg.present + agg.late) / total) * 1000) / 10 : 0,
    };
  }));
}

export async function saveClass(values, id) {
  await delay(380);
  throwIf(clean({ name: req(values.name, 'Le nom de la classe'), level: req(values.level, 'Le niveau'), track: req(values.track, 'La filière') }));
  const db = getDb();
  if (db.classes.some((c) => c.id !== id && c.name.toLowerCase() === values.name.trim().toLowerCase())) {
    throwIf({ name: 'Une classe porte déjà ce nom.' });
  }
  if (id) {
    const i = db.classes.findIndex((c) => c.id === id);
    db.classes[i] = { ...db.classes[i], ...values, name: values.name.trim() };
    logActivity('timetable', `Modification de la classe ${db.classes[i].name}`);
  } else {
    db.classes.push({ id: uid('c'), academicYear: db.academicYear.label, ...values, name: values.name.trim() });
    logActivity('timetable', `Création de la classe ${values.name.trim()}`);
  }
  commit();
  return { saved: true };
}

export async function deleteClass(id) {
  await delay(380);
  const db = getDb();
  if (db.students.some((s) => s.classId === id)) throw new ServiceError("Impossible de supprimer une classe qui contient encore des élèves. Réaffecter les élèves d'abord.");
  db.classes = db.classes.filter((c) => c.id !== id);
  db.courses = db.courses.filter((c) => c.classId !== id);
  db.slots = db.slots.filter((s) => s.classId !== id);
  commit();
  return { deleted: true };
}

export async function getClassMembers(classId) {
  await delay(160);
  const db = getDb();
  return clone({
    members: db.students.filter((s) => s.classId === classId),
    others: db.students.filter((s) => s.classId !== classId).map((s) => ({ ...s, className: db.classes.find((c) => c.id === s.classId)?.name || 'Non affecté' })),
  });
}

export async function assignStudents(classId, addIds, removeIds) {
  await delay(380);
  const db = getDb();
  db.students.forEach((s) => {
    if (addIds.includes(s.id)) s.classId = classId;
    if (removeIds.includes(s.id) && s.classId === classId) s.classId = null;
  });
  logActivity('student', `Mise à jour des affectations de ${db.classes.find((c) => c.id === classId)?.name}`);
  commit();
  return { updated: true };
}

/* ---------- Matières ---------- */
export async function listSubjects() {
  await delay();
  const db = getDb();
  return clone(db.subjects.map((s) => ({ ...s, courseCount: db.courses.filter((c) => c.subjectId === s.id).length })));
}
export async function saveSubject(values, id) {
  await delay(320);
  throwIf(clean({ name: req(values.name, 'Le nom de la matière'), code: req(values.code, 'Le code'), department: req(values.department, 'Le département') }));
  const credits = Number(values.credits);
  if (!credits || credits < 1 || credits > 12) throwIf({ credits: 'Saisir un nombre de crédits entre 1 et 12.' });
  const db = getDb();
  if (id) { const i = db.subjects.findIndex((s) => s.id === id); db.subjects[i] = { ...db.subjects[i], ...values, credits }; }
  else db.subjects.push({ id: uid('s'), ...values, credits });
  commit();
  return { saved: true };
}
export async function deleteSubject(id) {
  await delay(320);
  const db = getDb();
  if (db.courses.some((c) => c.subjectId === id)) throw new ServiceError('Cette matière est utilisée par des cours. Supprimer ces cours avant.');
  db.subjects = db.subjects.filter((s) => s.id !== id);
  commit();
  return { deleted: true };
}

/* ---------- Cours ---------- */
export async function listCourses() {
  await delay();
  const db = getDb();
  return clone(db.courses.map((co) => {
    const subject = db.subjects.find((s) => s.id === co.subjectId);
    const cl = db.classes.find((c) => c.id === co.classId);
    return {
      ...co, subjectName: subject?.name || '-', subjectCode: subject?.code || '', className: cl?.name || '-', level: cl?.level || '',
      teacherName: teacherName(db.teachers.find((t) => t.id === co.teacherId)),
      slots: db.slots.filter((s) => s.courseId === co.id),
      sessionCount: db.sessions.filter((s) => s.courseId === co.id).length,
    };
  }));
}
export async function saveCourse(values, id) {
  await delay(360);
  throwIf(clean({ subjectId: req(values.subjectId, 'La matière'), classId: req(values.classId, 'La classe'), teacherId: req(values.teacherId, "L'enseignant") }));
  const hours = Number(values.hoursPerWeek);
  if (!hours || hours < 1 || hours > 20) throwIf({ hoursPerWeek: 'Saisir un volume horaire entre 1 et 20 heures.' });
  const db = getDb();
  if (db.courses.some((c) => c.id !== id && c.subjectId === values.subjectId && c.classId === values.classId)) {
    throwIf({ subjectId: 'Ce cours existe déjà pour cette classe.' });
  }
  if (id) {
    const i = db.courses.findIndex((c) => c.id === id);
    db.courses[i] = { ...db.courses[i], ...values, hoursPerWeek: hours };
    db.slots.forEach((s) => { if (s.courseId === id) s.teacherId = values.teacherId; });
  } else db.courses.push({ id: uid('co'), description: '', ...values, hoursPerWeek: hours });
  logActivity('timetable', 'Mise à jour du catalogue des cours');
  commit();
  return { saved: true };
}
export async function deleteCourse(id) {
  await delay(320);
  const db = getDb();
  db.courses = db.courses.filter((c) => c.id !== id);
  db.slots = db.slots.filter((s) => s.courseId !== id);
  commit();
  return { deleted: true };
}

/* ---------- Enseignants ---------- */
export async function listTeachers() {
  await delay();
  const db = getDb();
  return clone(db.teachers.map((t) => ({ ...t, courseCount: db.courses.filter((c) => c.teacherId === t.id).length })));
}
export async function saveTeacher(values, id) {
  await delay(340);
  throwIf(clean({ lastName: req(values.lastName, 'Le nom'), firstName: req(values.firstName, 'Le prénom'), specialty: req(values.specialty, 'La spécialité') }));
  if (!/^\S+@\S+\.\S+$/.test(values.email || '')) throwIf({ email: 'Adresse e-mail invalide.' });
  const db = getDb();
  if (id) { const i = db.teachers.findIndex((t) => t.id === id); db.teachers[i] = { ...db.teachers[i], ...values }; }
  else db.teachers.push({ id: uid('t'), status: 'active', title: 'M.', ...values });
  commit();
  return { saved: true };
}
export async function deleteTeacher(id) {
  await delay(320);
  const db = getDb();
  if (db.courses.some((c) => c.teacherId === id)) throw new ServiceError('Cet enseignant est assigné à des cours. Réassigner ces cours avant.');
  db.teachers = db.teachers.filter((t) => t.id !== id);
  commit();
  return { deleted: true };
}
