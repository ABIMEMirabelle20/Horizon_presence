import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './contexts';

const KEY = 'horizon-presence:theme';

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => localStorage.getItem(KEY) || 'light');
  useEffect(() => {
    document.documentElement.setAttribute('data-hp-theme', theme);
    localStorage.setItem(KEY, theme);
  }, [theme]);
  const setTheme = useCallback((t) => setThemeState(t), []);
  const value = useMemo(() => ({ theme, setTheme, toggle: () => setThemeState((t) => (t === 'dark' ? 'light' : 'dark')) }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
