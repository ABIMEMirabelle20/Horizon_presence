/** Authentification (SIMULÉE). Identifiants de démonstration : voir README.md. */
import { getDb, commit, delay, ServiceError } from './mockDb';

const SESSION_KEY = 'horizon-presence:session';
export const DEMO_CREDENTIALS = { email: 'admin@horizon-presence.fr', password: 'Admin2026!' };

const publicUser = (p) => ({ ...p });

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { token } = JSON.parse(raw);
    if (!token) return null;
    return { token, user: publicUser(getDb().adminProfile) };
  } catch { return null; }
}

export async function login({ email, password, remember }) {
  await delay(500);
  if (email.trim().toLowerCase() !== DEMO_CREDENTIALS.email || password !== DEMO_CREDENTIALS.password) {
    throw new ServiceError('Adresse e-mail ou mot de passe incorrect.');
  }
  const db = getDb();
  db.adminProfile.lastLogin = new Date().toISOString();
  commit();
  const token = `demo.${btoa(email)}.${Date.now()}`;
  const payload = JSON.stringify({ token });
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, payload);
  return { token, user: publicUser(db.adminProfile) };
}

export async function logout() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export async function requestPasswordReset(email) {
  await delay(500);
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ServiceError('Saisir une adresse e-mail valide.', { email: 'Adresse e-mail invalide.' });
  return { sent: true };
}

export async function updateProfile(values) {
  await delay();
  const errors = {};
  if (!values.firstName?.trim()) errors.firstName = 'Le prénom est obligatoire.';
  if (!values.lastName?.trim()) errors.lastName = 'Le nom est obligatoire.';
  if (!/^\S+@\S+\.\S+$/.test(values.email || '')) errors.email = 'Adresse e-mail invalide.';
  if (Object.keys(errors).length) throw new ServiceError('Le formulaire contient des erreurs.', errors);
  const db = getDb();
  db.adminProfile = { ...db.adminProfile, ...values };
  commit();
  return publicUser(db.adminProfile);
}

export async function changePassword({ current, next }) {
  await delay(450);
  if (current !== DEMO_CREDENTIALS.password) throw new ServiceError('Le mot de passe actuel est incorrect.', { current: 'Mot de passe actuel incorrect.' });
  DEMO_CREDENTIALS.password = next; // simulation : valable jusqu'au rechargement de la page
  return { changed: true };
}
