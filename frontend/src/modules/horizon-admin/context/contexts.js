import { createContext } from 'react';

/** Objets de contexte du module (séparés des composants pour respecter la règle « fast refresh »). */
export const AuthContext = createContext(null);
export const ThemeContext = createContext(null);
export const ToastContext = createContext(null);
export const BadgeContext = createContext({ counts: { unread: 0, pendingRequests: 0, openAlerts: 0 }, refresh: () => {} });
