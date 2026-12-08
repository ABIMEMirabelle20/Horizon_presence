/**
 * Contexte d'authentification.
 * Conçu pour le système d'authentification PARTAGÉ de Horizon Présence : l'utilisateur porte un champ "role"
 * ('admin' | 'teacher' | 'parent' | 'student') et les routes sont protégées par rôle (voir routes/ProtectedRoute.jsx).
 * Dans le dépôt principal, remplacer ce fournisseur par celui de l'application commune.
 */
import { useCallback, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import { AuthContext } from './contexts';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getStoredSession());

  const login = useCallback(async (credentials) => {
    const s = await authService.login(credentials);
    setSession(s);
    return s;
  }, []);
  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
  }, []);
  const updateUser = useCallback(async (values) => {
    const user = await authService.updateProfile(values);
    setSession((s) => ({ ...s, user }));
    return user;
  }, []);

  const value = useMemo(() => ({
    user: session?.user || null,
    token: session?.token || null,
    isAuthenticated: Boolean(session?.token),
    hasRole: (...roles) => roles.includes(session?.user?.role),
    login, logout, updateUser,
  }), [session, login, logout, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Adaptateur pour l'authentification PARTAGÉE de l'application hôte.
 * `auth` = { user, token?, login?, logout?, updateUser?, changePassword? } où `user` contient au minimum :
 * id, firstName, lastName, email, phone, avatar, role, roleLabel, createdAt, lastLogin.
 */
export function ExternalAuthProvider({ auth, children }) {
  const value = useMemo(() => ({
    user: auth.user || null,
    token: auth.token || null,
    isAuthenticated: Boolean(auth.user),
    hasRole: (...roles) => roles.includes(auth.user?.role),
    login: auth.login || (async () => { throw new Error("La connexion est gérée par l'application hôte."); }),
    logout: auth.logout || (async () => {}),
    updateUser: auth.updateUser || (async (values) => ({ ...auth.user, ...values })),
    changePassword: auth.changePassword || null,
  }), [auth]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
