/**
 * COUCHE DE DONNÉES SIMULÉE
 * ------------------------------------------------------------------
 * Tant que le backend partagé n'est pas disponible, les services de ce dossier
 * lisent et écrivent dans cette base en mémoire, sauvegardée dans le
 * localStorage du navigateur. Rien n'est envoyé à un serveur.
 * Pour brancher le vrai backend, remplacer le corps des fonctions des services
 * par des appels HTTP (voir README.md, section « Intégration au backend »).
 */
import { buildSeed } from '../data/seed';
import { uid } from '../utils/format';

const KEY = 'horizon-presence:mock-db';
const VERSION = 2;
let db = null;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === VERSION) return parsed;
    }
  } catch { /* stockage indisponible : on repart du jeu de départ */ }
  return buildSeed();
}

export const getDb = () => {
  if (!db) db = load();
  return db;
};
export const commit = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota atteint : ignoré */ }
};
export const resetDb = () => {
  db = buildSeed();
  commit();
  return db;
};
export const clone = (v) => JSON.parse(JSON.stringify(v));
export const delay = (ms = 240) => new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 120));

export class ServiceError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = 'ServiceError';
    this.fieldErrors = fieldErrors;
  }
}

export function logActivity(kind, text) {
  const d = getDb();
  d.activities.unshift({ id: uid('ac'), kind, text, at: new Date().toISOString() });
  d.activities = d.activities.slice(0, 30);
}

export function pushNotification(partial) {
  const d = getDb();
  d.notifications.unshift({ id: uid('n'), read: false, createdAt: new Date().toISOString(), link: null, ...partial });
}

/* Aides de jointure partagées */
export const studentName = (s) => (s ? `${s.firstName} ${s.lastName}` : 'Élève supprimé');
export const teacherName = (t) => (t ? `${t.title} ${t.firstName} ${t.lastName}` : 'Non assigné');
export const countStatuses = (records, studentIds) => {
  const c = { present: 0, absent: 0, late: 0 };
  Object.entries(records).forEach(([sid, st]) => {
    if (!studentIds || studentIds.has(sid)) c[st] += 1;
  });
  const total = c.present + c.absent + c.late;
  return { ...c, total, rate: total ? Math.round(((c.present + c.late) / total) * 1000) / 10 : 0 };
};
