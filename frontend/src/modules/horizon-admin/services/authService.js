/** Authentification et profil (API Laravel). Utilisé par l'AuthProvider autonome du module et par la page Profil. */
import { http } from './http';
import { clearSession, getToken, setSession, USER_KEY } from '../../../services/api';

export const DEMO_CREDENTIALS = { email: 'admin@horizon.test', password: 'Horizon2026!' };

export function getStoredSession() {
  const token = getToken();
  if (!token) return null;
  try { return { token, user: JSON.parse(localStorage.getItem(USER_KEY)) }; } catch { return null; }
}

export async function login({ email, password }) {
  const { token, user } = await http.post('/login', { email: email.trim(), password });
  setSession(token, user);
  return { token, user };
}

export async function logout() {
  try { await http.post('/logout'); } catch { /* jeton déjà invalide */ }
  clearSession();
}

export const requestPasswordReset = (email) => http.post('/forgot-password', { email });

export async function updateProfile(values) {
  const { user } = await http.put('/me', values);
  setSession(null, user);
  return user;
}

export const changePassword = ({ current, next }) => http.put('/me/password', { current, next });
