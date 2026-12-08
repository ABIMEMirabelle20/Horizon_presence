import api from '../../../services/api';
import { ServiceError } from './mockDb';

function json(texte, defaut) {
  try { return texte ? { ...defaut, ...JSON.parse(texte) } : defaut; } catch { return defaut; }
}

function mapSettings(data) {
  const params = {};
  for (const p of (data.parametres || [])) {
    params[p.cle] = p.valeur;
  }
  const annees = (data.annees_scolaires || []);
  const active = annees.find(a => a.active) || annees[0];

  return {
    school: {
      name: params.etablissement_nom || 'École',
      motto: params.etablissement_devise || '',
      address: params.etablissement_adresse || '',
      phone: params.etablissement_telephone || '',
      email: params.etablissement_email || '',
      website: params.etablissement_site || '',
    },
    academicYear: active ? {
      id: active.id,
      label: active.libelle,
      startDate: active.dateDebut ? new Date(active.dateDebut).toISOString().slice(0, 10) : '',
      endDate: active.dateFin ? new Date(active.dateFin).toISOString().slice(0, 10) : '',
    } : { label: '', startDate: '', endDate: '' },
    settings: {
      attendance: {
        repeatedThreshold: Number(params.seuil_absences_successives) || 3,
        repeatedPeriodDays: 30,
        lateToleranceMinutes: Number(params.tolerance_retard_minutes) || 15,
        correctionWindowHours: 48,
      },
      notifications: json(params.preferences_notifications, { emailEnabled: true, smsEnabled: false, parentAutoNotify: true }),
      security: json(params.preferences_securite, {}),
    },
    annees_scolaires: annees,
  };
}

export async function getSettings() {
  const res = await api.get('/admin/parametres');
  return mapSettings(res.data);
}

export async function saveSchool(values) {
  try {
    await api.put('/admin/parametres', {
      etablissement_nom: values.name?.trim() || 'École',
      etablissement_devise: values.motto || '',
      etablissement_adresse: values.address || '',
      etablissement_telephone: values.phone || '',
      etablissement_email: values.email || '',
      etablissement_site: values.website || '',
    });
    return values;
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function saveAcademicYear(values) {
  try {
    if (values.id) {
      await api.put(`/admin/annees-scolaires/${values.id}`, {
        libelle: values.label,
        date_debut: values.startDate,
        date_fin: values.endDate,
      });
      return values;
    }
    await api.post('/admin/annees-scolaires', {
      libelle: values.label,
      date_debut: values.startDate,
      date_fin: values.endDate,
    });
    const settings = await getSettings();
    return settings.academicYear;
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur.', {});
  }
}

export async function saveSection(section, values) {
  if (section === 'attendance') {
    try {
      await api.put('/admin/parametres', {
        seuil_absences_successives: Number(values.repeatedThreshold),
        tolerance_retard_minutes: Number(values.lateToleranceMinutes),
      });
      const settings = await getSettings();
      return settings.settings;
    } catch (err) {
      throw new ServiceError(err.response?.data?.message || 'Erreur.');
    }
  }
  const cle = { notifications: 'preferences_notifications', security: 'preferences_securite' }[section];
  if (cle) {
    try {
      await api.put('/admin/parametres', { [cle]: values });
      return values;
    } catch (err) {
      throw new ServiceError(err.response?.data?.message || 'Erreur.');
    }
  }
  return {};
}

export async function listStaff() {
  const res = await api.get('/admin/enseignants');
  return (res.data || []).map(t => ({
    id: t.id,
    name: `${t.user?.prenom || ''} ${t.user?.nom || ''}`.trim(),
    role: 'enseignant',
    email: t.user?.email || '',
    active: t.user?.actif !== false,
  }));
}

export async function toggleStaff(id) {
  const listRes = await api.get('/admin/enseignants');
  const ens = (listRes.data || []).find(t => t.id === Number(id));
  if (!ens) throw new ServiceError('Compte introuvable.');
  const newStatus = ens.user?.actif === false;
  await api.put(`/admin/enseignants/${id}`, { actif: newStatus });
  return { id, active: newStatus };
}

export async function resetDemoData() {
  return { reset: true };
}
