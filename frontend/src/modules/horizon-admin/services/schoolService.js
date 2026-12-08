import api from '../../../services/api';
import { ServiceError } from './mockDb';

/* ---------- Classes ---------- */

export async function listClasses() {
  const res = await api.get('/admin/classes');
  return (res.data || []).map(c => ({
    id: c.id,
    name: c.nom,
    level: c.niveau || '',
    track: '',
    academicYear: c.anneeScolaire?.libelle || '',
    studentCount: c._count?.eleves || 0,
    courseCount: c._count?.cours || 0,
    mainTeacherName: '',
    rate: c.taux_presence_30j ?? 0,
  }));
}

export async function saveClass(values, id) {
  try {
    if (id) {
      await api.put(`/admin/classes/${id}`, { nom: values.name, niveau: values.level });
    } else {
      await api.post('/admin/classes', { nom: values.name, niveau: values.level });
    }
    return { saved: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function deleteClass(id) {
  try {
    await api.delete(`/admin/classes/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}

export async function getClassMembers(classId) {
  const [studentsRes, allRes] = await Promise.all([
    api.get(`/admin/eleves?classe_id=${classId}`),
    api.get('/admin/eleves', { params: { per_page: 1000 } }),
  ]);
  const members = (studentsRes.data.data || studentsRes.data || []).map(mapStudentShort);
  const allStudents = (allRes.data.data || allRes.data || []).map(mapStudentShort);
  return {
    members,
    others: allStudents.filter(s => s.classId !== Number(classId)),
  };
}

export async function assignStudents(classId, addIds, removeIds) {
  const promises = [];
  for (const sid of addIds) {
    promises.push(api.put(`/admin/eleves/${sid}`, { classe_id: Number(classId) }));
  }
  for (const sid of removeIds) {
    promises.push(api.put(`/admin/eleves/${sid}`, { classe_id: null }));
  }
  await Promise.all(promises);
  return { updated: true };
}

function mapStudentShort(e) {
  const user = e.user || {};
  return {
    id: e.id,
    firstName: user.prenom || '',
    lastName: user.nom || '',
    matricule: e.matricule || '',
    classId: e.classeId,
    className: e.classe?.nom || 'Non affecté',
    status: user.actif === false ? 'inactive' : 'active',
  };
}

/* ---------- Matières ---------- */

export async function listSubjects() {
  const res = await api.get('/admin/matieres');
  return (res.data || []).map(s => ({
    id: s.id,
    name: s.nom,
    code: s.code || '',
    department: '',
    credits: 1,
    courseCount: s._count?.cours || 0,
  }));
}

export async function saveSubject(values, id) {
  try {
    if (id) {
      await api.put(`/admin/matieres/${id}`, { nom: values.name, code: values.code });
    } else {
      await api.post('/admin/matieres', { nom: values.name, code: values.code });
    }
    return { saved: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function deleteSubject(id) {
  try {
    await api.delete(`/admin/matieres/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}

/* ---------- Cours ---------- */

export async function listCourses() {
  const res = await api.get('/admin/cours');
  return (res.data || []).map(co => {
    const ensUser = co.enseignant?.user || {};
    return {
      id: co.id,
      subjectId: co.matiereId,
      classId: co.classeId,
      teacherId: co.enseignantId,
      hoursPerWeek: co.volumeHoraire || 0,
      description: '',
      subjectName: co.matiere?.nom || '-',
      subjectCode: co.matiere?.code || '',
      className: co.classe?.nom || '-',
      level: co.classe?.niveau || '',
      teacherName: ensUser.prenom ? `${ensUser.prenom} ${ensUser.nom}` : 'Non assigné',
      slots: (co.creneaux || []).map(mapSlot),
      sessionCount: 0,
    };
  });
}

function mapSlot(s) {
  return {
    id: s.id,
    courseId: s.coursId,
    day: s.jourSemaine,
    start: s.heureDebut,
    end: s.heureFin,
    room: s.salle || '',
  };
}

export async function saveCourse(values, id) {
  try {
    if (id) {
      await api.put(`/admin/cours/${id}`, {
        enseignant_id: values.teacherId ? Number(values.teacherId) : null,
        volume_horaire: values.hoursPerWeek ? Number(values.hoursPerWeek) : null,
      });
    } else {
      await api.post('/admin/cours', {
        classe_id: Number(values.classId),
        matiere_id: Number(values.subjectId),
        enseignant_id: values.teacherId ? Number(values.teacherId) : null,
        volume_horaire: values.hoursPerWeek ? Number(values.hoursPerWeek) : null,
      });
    }
    return { saved: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function deleteCourse(id) {
  try {
    await api.delete(`/admin/cours/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}

/* ---------- Enseignants ---------- */

export async function listTeachers() {
  const res = await api.get('/admin/enseignants');
  return (res.data || []).map(t => {
    const user = t.user || {};
    return {
      id: t.id,
      firstName: user.prenom || '',
      lastName: user.nom || '',
      title: '',
      email: user.email || '',
      phone: user.telephone || '',
      specialty: t.specialite || '',
      status: user.actif === false ? 'inactive' : 'active',
      courseCount: t.cours?.length || 0,
    };
  });
}

export async function saveTeacher(values, id) {
  try {
    if (id) {
      await api.put(`/admin/enseignants/${id}`, {
        nom: values.lastName,
        prenom: values.firstName,
        email: values.email || undefined,
        telephone: values.phone || undefined,
        specialite: values.specialty || undefined,
      });
    } else {
      await api.post('/admin/enseignants', {
        nom: values.lastName,
        prenom: values.firstName,
        email: values.email || undefined,
        telephone: values.phone || undefined,
        matricule: values.matricule || `ENS-${Date.now().toString(36).toUpperCase()}`,
        specialite: values.specialty || undefined,
      });
    }
    return { saved: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function deleteTeacher(id) {
  try {
    await api.delete(`/admin/enseignants/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}
