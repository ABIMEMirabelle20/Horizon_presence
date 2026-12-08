import api from '../../../services/api';
import { ServiceError } from './mockDb';

function mapSession(s) {
  const ensUser = s.cours?.enseignant?.user || {};
  const presences = s.presences || [];
  const counts = { present: 0, absent: 0, late: 0, total: presences.length };
  for (const p of presences) {
    if (p.statut === 'present') counts.present++;
    else if (p.statut === 'absent') counts.absent++;
    else if (p.statut === 'retard') counts.late++;
  }
  if (!presences.length && s.nb_eleves != null) {
    // Liste des séances : le serveur renvoie des compteurs, pas le détail des présences.
    counts.late = s.nb_retards || 0;
    counts.absent = s.nb_absents || 0;
    counts.present = Math.max(0, (s.nb_presents || 0) - counts.late);
    counts.total = s.nb_eleves;
  }
  counts.rate = counts.total ? Math.round(((counts.present + counts.late) / counts.total) * 1000) / 10 : 0;

  return {
    id: s.id,
    date: s.date ? new Date(s.date).toISOString().slice(0, 10) : '',
    start: s.heureDebut || '',
    end: s.heureFin || '',
    room: s.creneau?.salle || s.salle || '',
    status: s.statut || 'planifiee',
    classId: s.cours?.classeId,
    courseId: s.coursId,
    teacherId: s.cours?.enseignantId,
    className: s.cours?.classe?.nom || '-',
    subjectName: s.cours?.matiere?.nom || 'Cours',
    teacherName: ensUser.prenom ? `${ensUser.prenom} ${ensUser.nom}` : 'Non assigné',
    corrected: (s.corrections || []).length > 0,
    ...counts,
  };
}

export async function listSessions(f = {}) {
  const params = new URLSearchParams();
  // Sans période choisie : les 30 derniers jours, jusqu'à aujourd'hui.
  const today = new Date();
  const back = new Date(today); back.setDate(back.getDate() - 29);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  params.set('du', f.from || iso(back));
  params.set('au', f.to || iso(today));
  const res = await api.get(`/seances?${params}`);
  const items = res.data.data || res.data;
  let list = (Array.isArray(items) ? items : []).map(mapSession);

  if (f.classId) list = list.filter(s => s.classId === Number(f.classId));
  if (f.teacherId) list = list.filter(s => s.teacherId === Number(f.teacherId));
  if (f.courseId) list = list.filter(s => s.courseId === Number(f.courseId));
  if (f.q) {
    const q = f.q.toLowerCase();
    list = list.filter(s => `${s.subjectName} ${s.className} ${s.teacherName} ${s.room}`.toLowerCase().includes(q));
  }
  return list;
}

export async function getSession(id) {
  const res = await api.get(`/seances/${id}`);
  const s = res.data;
  const mapped = mapSession(s);
  const presences = s.presences || [];
  const rows = presences.map(p => {
    const eUser = p.eleve?.user || {};
    return {
      student: {
        id: p.eleveId,
        firstName: eUser.prenom || '',
        lastName: eUser.nom || '',
        matricule: p.eleve?.matricule || '',
      },
      status: p.statut === 'retard' ? 'late' : p.statut,
    };
  }).sort((a, b) => a.student.lastName.localeCompare(b.student.lastName, 'fr'));

  const STATUS_LABEL = { present: 'present', retard: 'late', absent: 'absent', excuse: 'present' };
  const names = new Map(rows.map((r) => [r.student.id, `${r.student.firstName} ${r.student.lastName}`.trim()]));
  const corrections = (s.corrections || []).map((c) => ({
    id: c.id,
    at: c.createdAt,
    studentName: names.get(c.eleveId) || '',
    studentId: c.eleveId,
    from: STATUS_LABEL[c.ancienStatut] || c.ancienStatut,
    to: STATUS_LABEL[c.nouveauStatut] || c.nouveauStatut,
    reason: c.motif,
    by: c.auteur,
  }));
  return { ...mapped, rows, corrections };
}

export async function correctRecord(sessionId, studentId, status, reason) {
  if (!reason || reason.trim().length < 8) {
    throw new ServiceError('Le motif de correction est obligatoire (8 caractères minimum).', { reason: 'Saisir un motif détaillé (8 caractères minimum).' });
  }
  try {
    await api.patch(`/admin/seances/${sessionId}/presences/${Number(studentId)}`, {
      statut: status === 'late' ? 'retard' : status,
      motif: reason.trim(),
    });
    return { corrected: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}

export async function getFilterOptions() {
  const [classesRes, teachersRes, coursesRes] = await Promise.all([
    api.get('/admin/classes'),
    api.get('/admin/enseignants'),
    api.get('/admin/cours'),
  ]);
  return {
    classes: (classesRes.data || []).map(c => ({ value: c.id, label: c.nom })),
    teachers: (teachersRes.data || []).map(t => ({ value: t.id, label: `${t.user?.prenom || ''} ${t.user?.nom || ''}`.trim() })),
    courses: (coursesRes.data || []).map(co => ({ value: co.id, label: `${co.matiere?.nom || 'Cours'} (${co.classe?.nom || '-'})` })),
    students: [],
  };
}
