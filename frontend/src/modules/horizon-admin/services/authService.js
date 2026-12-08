import api from '../../../services/api';
import { ServiceError } from './mockDb';

export const DEMO_CREDENTIALS = { email: 'admin@ecole.test', password: 'password' };

export function getStoredSession() {
  return null;
}

export async function login({ email, password }) {
  try {
    const res = await api.post('/login', { identifiant: email, password });
    return { token: res.data.token, user: res.data.user };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur de connexion.');
  }
}

export async function logout() {
  try { await api.post('/logout'); } catch { /* ignore */ }
}

export async function requestPasswordReset(email) {
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ServiceError('Saisir une adresse e-mail valide.', { email: 'Adresse e-mail invalide.' });
  return { sent: true };
}

export async function updateProfile(values) {
  const errors = {};
  if (!values.firstName?.trim()) errors.firstName = 'Le prénom est obligatoire.';
  if (!values.lastName?.trim()) errors.lastName = 'Le nom est obligatoire.';
  if (!/^\S+@\S+\.\S+$/.test(values.email || '')) errors.email = 'Adresse e-mail invalide.';
  if (Object.keys(errors).length) throw new ServiceError('Le formulaire contient des erreurs.', errors);
  try {
    const res = await api.post('/profil', { nom: values.lastName, prenom: values.firstName, email: values.email, telephone: values.phone });
    const u = res.data;
    return { firstName: u.prenom, lastName: u.nom, email: u.email, phone: u.telephone };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur lors de la mise à jour.');
  }
}

export async function changePassword({ current, next }) {
  try {
    await api.put('/profil/mot-de-passe', { ancien: current, nouveau: next });
    return { changed: true };
  } catch (err) {
    throw new ServiceError(err.response?.data?.message || 'Erreur lors du changement de mot de passe.', { current: 'Mot de passe actuel incorrect.' });
  }
}
