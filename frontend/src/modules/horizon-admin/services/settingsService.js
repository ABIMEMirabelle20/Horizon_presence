/** Paramètres de la plateforme (SIMULÉ). */
import { getDb, commit, delay, clone, ServiceError, resetDb } from './mockDb';

export async function getSettings() {
  await delay(200);
  const db = getDb();
  return clone({ school: db.school, academicYear: db.academicYear, settings: db.settings });
}

export async function saveSchool(values) {
  await delay(380);
  const e = {};
  if (!values.name?.trim()) e.name = "Le nom de l'établissement est obligatoire.";
  if (!/^\S+@\S+\.\S+$/.test(values.email || '')) e.email = 'Adresse e-mail invalide.';
  if (Object.keys(e).length) throw new ServiceError('Le formulaire contient des erreurs.', e);
  getDb().school = { ...getDb().school, ...values };
  commit();
  return clone(getDb().school);
}

export async function saveAcademicYear(values) {
  await delay(380);
  const e = {};
  if (!values.label?.trim()) e.label = "Indiquer le libellé de l'année.";
  if (!values.startDate) e.startDate = 'Indiquer la date de début.';
  if (!values.endDate) e.endDate = 'Indiquer la date de fin.';
  if (values.startDate && values.endDate && values.endDate <= values.startDate) e.endDate = 'La fin doit être postérieure au début.';
  if (Object.keys(e).length) throw new ServiceError('Le formulaire contient des erreurs.', e);
  getDb().academicYear = { ...getDb().academicYear, ...values };
  commit();
  return clone(getDb().academicYear);
}

export async function saveSection(section, values) {
  await delay(260);
  const s = getDb().settings;
  if (section === 'attendance') {
    const e = {};
    if (!(Number(values.repeatedThreshold) >= 2 && Number(values.repeatedThreshold) <= 15)) e.repeatedThreshold = 'Saisir un seuil entre 2 et 15.';
    if (!(Number(values.repeatedPeriodDays) >= 7 && Number(values.repeatedPeriodDays) <= 180)) e.repeatedPeriodDays = 'Saisir une période entre 7 et 180 jours.';
    if (!(Number(values.lateToleranceMinutes) >= 0 && Number(values.lateToleranceMinutes) <= 60)) e.lateToleranceMinutes = 'Saisir une tolérance entre 0 et 60 minutes.';
    if (!(Number(values.correctionWindowHours) >= 1 && Number(values.correctionWindowHours) <= 168)) e.correctionWindowHours = 'Saisir un délai entre 1 et 168 heures.';
    if (Object.keys(e).length) throw new ServiceError('Le formulaire contient des erreurs.', e);
    s.attendance = { ...s.attendance, ...values, repeatedThreshold: Number(values.repeatedThreshold), repeatedPeriodDays: Number(values.repeatedPeriodDays), lateToleranceMinutes: Number(values.lateToleranceMinutes), correctionWindowHours: Number(values.correctionWindowHours) };
  } else {
    s[section] = { ...s[section], ...values };
  }
  commit();
  return clone(s);
}

export async function listStaff() {
  await delay(200);
  return clone(getDb().staffAccounts);
}
export async function toggleStaff(id) {
  await delay(200);
  const acc = getDb().staffAccounts.find((a) => a.id === id);
  if (!acc) throw new ServiceError('Compte introuvable.');
  if (acc.id === 'u-admin') throw new ServiceError("Le compte de l'administrateur principal ne peut pas être désactivé.");
  acc.active = !acc.active;
  commit();
  return clone(acc);
}

export async function resetDemoData() {
  await delay(500);
  resetDb();
  return { reset: true };
}
