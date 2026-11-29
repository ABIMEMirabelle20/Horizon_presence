import { useContext } from 'react';
import { AuthContext, BadgeContext, ThemeContext, ToastContext } from './contexts';

export const useAuth = () => useContext(AuthContext);
export const useTheme = () => useContext(ThemeContext);
export const useToast = () => useContext(ToastContext);
export const useBadges = () => useContext(BadgeContext);
