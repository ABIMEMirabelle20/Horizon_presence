import api from '../../../services/api';
import { ServiceError } from './mockDb';

function mapStudent(e) {
  if (!e) return null;
  const user = e.user || {};
  const classe = e.classe || {};
  const tuteur = e.tuteurs?.[0];
  const parentUser = tuteur?.user || tuteur?.tuteur?.user;
  return {
    id: e.id,
    firstName: user.prenom || '',
    lastName: user.nom || '',
    email: user.email || '',
    phone: user.telephone || '',
    sex: e.sexe || '',
    birthDate: e.dateNaissance ? e.dateNaissance.slice(0, 10) : '',
    matricule: e.matricule || '',
    classId: e.classeId,
    className: classe.nom || 'Non affecté',
    status: user.actif === false ? 'inactive' : 'active',
    address: '',
    createdAt: e.createdAt ? e.createdAt.slice(0, 10) : '',
    parent: parentUser ? {
      name: `${parentUser.prenom || ''} ${parentUser.nom || ''}`.trim(),
      relation: tuteur?.pivot?.lien || tuteur?.lien || 'Tuteur',
      phone: parentUser.telephone || '',
      email: parentUser.email || '',
    } : { name: '', relation: 'Père', phone: '', email: '' },
  };
}

export async function listStudents() {
  const res = await api.get('/admin/eleves', { params: { per_page: 1000 } });
  const items = res.data.data || res.data;
  return (Array.isArray(items) ? items : []).map(mapStudent);
}

export async function getStudent(id) {
  const listRes = await api.get('/admin/eleves', { params: { per_page: 1000 } });
  const items = listRes.data.data || listRes.data;
  const raw = (Array.isArray(items) ? items : []).find(e => e.id === Number(id));
  if (!raw) throw new ServiceError('Élève introuvable.');
  const student = mapStudent(raw);
  let summary = { present: 0, absent: 0, late: 0, total: 0, rate: 0 };
  let history = [];
  try {
    const { data } = await api.get(`/eleves/${student.id}/presences`);
    const st = data.statistiques || {};
    const base = (st.presents || 0) + (st.retards || 0) + (st.absences || 0);
    summary = { present: st.presents || 0, absent: st.absences || 0, late: st.retards || 0, total: base, rate: st.taux_presence ?? 0 };
    const STATUS = { present: 'present', retard: 'late', absent: 'absent', excuse: 'present' };
    history = (data.presences?.data || []).slice(0, 8).map((p) => ({
      sessionId: p.seanceId,
      course: p.seance?.cours?.matiere?.nom || 'Cours',
      date: (p.seance?.date || '').slice(0, 10),
      time: `${p.seance?.heureDebut || ''}-${p.seance?.heureFin || ''}`,
      status: STATUS[p.statut] || 'present',
    }));
  } catch { /* historique indisponible : on garde les valeurs vides */ }
  return { ...student, summary, history };
}

export async function createStudent(values) {
  try {
    const body = {
      nom: values.lastName,
      prenom: values.firstName,
      email: values.email || undefined,
      telephone: values.phone || undefined,
      matricule: values.matricule || `HP-${Date.now().toString(36).toUpperCase()}`,
      classe_id: values.classId ? Number(values.classId) : undefined,
      date_naissance: values.birthDate || undefined,
      sexe: values.sex || undefined,
    };
    if (values.parent?.name) {
      const parts = values.parent.name.trim().split(/\s+/);
      body.parent = {
        prenom: parts[0] || '',
        nom: parts.slice(1).join(' ') || parts[0] || '',
        telephone: values.parent.phone || undefined,
        email: values.parent.email || undefined,
        lien: values.parent.relation?.toLowerCase() || 'tuteur',
      };
    }
    const res = await api.post('/admin/eleves', body);
    return mapStudent(res.data.eleve || res.data);
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur lors de la création.');
  }
}

export async function updateStudent(id, values) {
  try {
    const body = {
      nom: values.lastName,
      prenom: values.firstName,
      email: values.email || undefined,
      telephone: values.phone || undefined,
      matricule: values.matricule || undefined,
      classe_id: values.classId ? Number(values.classId) : undefined,
      date_naissance: values.birthDate || undefined,
      sexe: values.sex || undefined,
      actif: values.status === 'active',
    };
    if (values.parent?.name) {
      const parts = values.parent.name.trim().split(/\s+/);
      body.parent = {
        prenom: parts[0] || '',
        nom: parts.slice(1).join(' ') || parts[0] || '',
        telephone: values.parent.phone || undefined,
        email: values.parent.email || undefined,
        lien: values.parent.relation?.toLowerCase() || 'tuteur',
      };
    }
    const res = await api.put(`/admin/eleves/${id}`, body);
    return mapStudent(res.data.eleve || res.data);
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur lors de la mise à jour.');
  }
}

export async function setStudentStatus(id, status) {
  try {
    const res = await api.put(`/admin/eleves/${id}`, { actif: status === 'active' });
    return mapStudent(res.data.eleve || res.data);
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur lors du changement de statut.');
  }
}

export async function deleteStudent(id) {
  try {
    await api.delete(`/admin/eleves/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur lors de la suppression.');
  }
}
