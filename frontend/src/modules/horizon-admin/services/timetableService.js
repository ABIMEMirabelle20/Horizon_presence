/** Emploi du temps (SIMULÉ) avec détection de conflits de classe, d'enseignant et de salle. */
import { getDb, commit, delay, clone, ServiceError, logActivity, teacherName } from './mockDb';
import { toMinutes, uid, fmtTime } from '../utils/format';

export function findConflicts(db, slot, ignoreId) {
  const teacherId = db.courses.find((c) => c.id === slot.courseId)?.teacherId;
  const day = Number(slot.day);
  const out = [];
  db.slots.forEach((s) => {
    if (s.id === ignoreId || s.day !== day) return;
    const overlap = toMinutes(slot.start) < toMinutes(s.end) && toMinutes(s.start) < toMinutes(slot.end);
    if (!overlap) return;
    const when = `de ${fmtTime(s.start)} à ${fmtTime(s.end)}`;
    if (s.classId === slot.classId) out.push(`La classe a déjà un cours ${when}.`);
    if (teacherId && s.teacherId === teacherId) out.push(`${teacherName(db.teachers.find((t) => t.id === teacherId))} enseigne déjà ${when}.`);
    if (slot.room && s.room.toLowerCase() === slot.room.trim().toLowerCase()) out.push(`La salle ${slot.room} est occupée ${when}.`);
  });
  return [...new Set(out)];
}

const decorate = (db, s) => {
  const course = db.courses.find((c) => c.id === s.courseId);
  const subject = db.subjects.find((x) => x.id === course?.subjectId);
  const teacher = db.teachers.find((t) => t.id === s.teacherId);
  return {
    ...s, subjectId: course?.subjectId, subjectName: subject?.name || 'Cours', subjectCode: subject?.code || '',
    className: db.classes.find((c) => c.id === s.classId)?.name || '-', teacherName: teacherName(teacher),
  };
};

export async function listSlots({ classId, teacherId } = {}) {
  await delay(200);
  const db = getDb();
  return clone(db.slots.filter((s) => (!classId || s.classId === classId) && (!teacherId || s.teacherId === teacherId)).map((s) => decorate(db, s)));
}

export async function previewConflicts(slot, ignoreId) {
  return findConflicts(getDb(), slot, ignoreId);
}

export async function saveSlot(values, id) {
  await delay(340);
  const e = {};
  if (!values.classId) e.classId = 'Choisir une classe.';
  if (!values.courseId) e.courseId = 'Choisir un cours.';
  if (!values.room?.trim()) e.room = 'Indiquer la salle.';
  if (!values.start) e.start = "Indiquer l'heure de début.";
  if (!values.end) e.end = "Indiquer l'heure de fin.";
  if (values.start && values.end && toMinutes(values.end) <= toMinutes(values.start)) e.end = "L'heure de fin doit suivre l'heure de début.";
  if (values.start && toMinutes(values.start) < 7 * 60) e.start = 'Les cours commencent à partir de 07h00.';
  if (values.end && toMinutes(values.end) > 20 * 60) e.end = 'Les cours se terminent avant 20h00.';
  if (Object.keys(e).length) throw new ServiceError('Le formulaire contient des erreurs.', e);
  const db = getDb();
  const course = db.courses.find((c) => c.id === values.courseId);
  if (course && course.classId !== values.classId) throw new ServiceError('Ce cours ne fait pas partie de la classe choisie.', { courseId: 'Ce cours appartient à une autre classe.' });
  const conflicts = findConflicts(db, values, id);
  if (conflicts.length) throw new ServiceError(conflicts.join(' '), { conflicts });
  const payload = { ...values, day: Number(values.day), room: values.room.trim(), teacherId: course.teacherId };
  if (id) { const i = db.slots.findIndex((s) => s.id === id); db.slots[i] = { ...db.slots[i], ...payload }; }
  else db.slots.push({ id: uid('sl'), ...payload });
  logActivity('timetable', `Modification de l'emploi du temps de ${db.classes.find((c) => c.id === values.classId)?.name}`);
  commit();
  return { saved: true };
}

export async function deleteSlot(id) {
  await delay(280);
  const db = getDb();
  db.slots = db.slots.filter((s) => s.id !== id);
  commit();
  return { deleted: true };
}
