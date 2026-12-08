import api from '../../../services/api';
import { ServiceError } from './mockDb';

function mapSlot(s, cours) {
  const ensUser = cours?.enseignant?.user || {};
  return {
    id: s.id,
    courseId: s.coursId,
    classId: cours?.classeId,
    teacherId: cours?.enseignantId,
    day: s.jourSemaine,
    start: s.heureDebut,
    end: s.heureFin,
    room: s.salle || '',
    subjectId: cours?.matiereId,
    subjectName: cours?.matiere?.nom || 'Cours',
    subjectCode: cours?.matiere?.code || '',
    className: cours?.classe?.nom || '-',
    teacherName: ensUser.prenom ? `${ensUser.prenom} ${ensUser.nom}` : 'Non assigné',
  };
}

export async function listSlots({ classId, teacherId } = {}) {
  const res = await api.get('/admin/cours');
  const allCours = res.data || [];
  const slots = [];
  for (const co of allCours) {
    if (classId && co.classeId !== Number(classId)) continue;
    if (teacherId && co.enseignantId !== Number(teacherId)) continue;
    for (const cr of (co.creneaux || [])) {
      slots.push(mapSlot(cr, co));
    }
  }
  return slots;
}

export async function previewConflicts(slot, ignoreId) {
  if (!slot?.courseId) return [];
  try {
    const { data } = await api.post('/admin/creneaux/verifier', {
      cours_id: Number(slot.courseId),
      jour_semaine: Number(slot.day),
      heure_debut: slot.start,
      heure_fin: slot.end,
      salle: slot.room?.trim() || undefined,
      exclure_id: ignoreId || undefined,
    });
    return data.conflits || [];
  } catch {
    return [];
  }
}

export async function saveSlot(values, id) {
  try {
    if (id) {
      await api.put(`/admin/creneaux/${id}`, {
        jour_semaine: Number(values.day),
        heure_debut: values.start,
        heure_fin: values.end,
        salle: values.room?.trim() || undefined,
      });
    } else {
      if (!values.courseId) throw new ServiceError('Choisir un cours.', { courseId: 'Choisir un cours.' });
      await api.post(`/admin/cours/${values.courseId}/creneaux`, {
        jour_semaine: Number(values.day),
        heure_debut: values.start,
        heure_fin: values.end,
        salle: values.room?.trim() || undefined,
      });
    }
    return { saved: true };
  } catch (err) {
    if (err instanceof ServiceError) throw err;
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function deleteSlot(id) {
  try {
    await api.delete(`/admin/creneaux/${id}`);
    return { deleted: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}
