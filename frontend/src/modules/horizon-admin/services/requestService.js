import api from '../../../services/api';
import { ServiceError } from './mockDb';

function mapPermission(p) {
  const eUser = p.eleve?.user || {};
  return {
    id: `permission-${p.id}`,
    type: 'permission',
    studentId: p.eleveId,
    studentName: `${eUser.prenom || ''} ${eUser.nom || ''}`.trim(),
    matricule: p.eleve?.matricule || '-',
    className: p.eleve?.classe?.nom || '-',
    absenceDate: p.dateDebut ? new Date(p.dateDebut).toISOString().slice(0, 10) : '',
    endDate: p.dateFin ? new Date(p.dateFin).toISOString().slice(0, 10) : '',
    reason: p.motif || '',
    status: p.statut === 'en_attente' ? 'pending' : p.statut === 'acceptee' ? 'approved' : 'rejected',
    createdAt: p.createdAt || new Date().toISOString(),
    adminComment: p.commentaire || '',
    decidedAt: p.traiteeLe || null,
    documents: p.justificatif ? [{ name: 'Justificatif', url: `/storage/${p.justificatif}` }] : [],
    parent: null,
    courseName: null,
  };
}

function mapRequete(r) {
  const pres = r.presence || {};
  const eUser = pres.eleve?.user || {};
  return {
    id: `complaint-${r.id}`,
    type: 'complaint',
    studentId: pres.eleveId,
    studentName: `${eUser.prenom || ''} ${eUser.nom || ''}`.trim(),
    matricule: pres.eleve?.matricule || '-',
    className: pres.eleve?.classe?.nom || '-',
    absenceDate: pres.seance?.date ? new Date(pres.seance.date).toISOString().slice(0, 10) : '',
    reason: [r.objet, r.message].filter(Boolean).join(' - '),
    status: r.statut === 'en_attente' ? 'pending' : r.statut === 'acceptee' ? 'approved' : 'rejected',
    createdAt: r.createdAt || new Date().toISOString(),
    adminComment: r.reponse || '',
    decidedAt: r.traiteeLe || null,
    documents: [],
    parent: null,
    courseName: pres.seance?.cours?.matiere?.nom || null,
    courseId: pres.seance?.coursId || null,
  };
}

export async function listRequests() {
  const responses = await Promise.all(
    ['en_attente', 'acceptee', 'refusee'].map((statut) => api.get(`/admin/demandes?statut=${statut}`)),
  );
  const all = [];
  for (const { data } of responses) {
    for (const p of (data.permissions || [])) all.push(mapPermission(p));
    for (const r of (data.requetes || [])) all.push(mapRequete(r));
  }
  return all.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function createRequest() {
  throw new ServiceError('La création de demandes se fait depuis l\'espace élève ou parent.');
}

/** `id` est l'identifiant composite « permission-3 » ou « complaint-3 » (les deux tables ont leurs propres compteurs). */
export async function decideRequest(id, { status, comment }) {
  const [type, rawId] = String(id).split('-');
  const decision = status === 'rejected' ? 'refusee' : 'acceptee'; // 'approved' (permission) ou 'processed' (plainte) = acceptée
  try {
    if (type === 'complaint') {
      await api.post(`/requetes/${rawId}/traiter`, { decision, reponse: comment || undefined, statut_presence: decision === 'acceptee' ? 'present' : undefined });
    } else {
      await api.post(`/demandes-permission/${rawId}/traiter`, { decision, commentaire: comment || undefined });
    }
    const list = await listRequests();
    return list.find(r => r.id === id) || { id, status };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.');
  }
}
