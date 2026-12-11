import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeContext } from './contexts';
import { fetchBadges, getBadgeCounts } from '../services/notificationService';

/** Pastilles de comptage (notifications, demandes) partagées entre la barre latérale, la barre supérieure et les pages. */
export function BadgeProvider({ children }) {
  const [counts, setCounts] = useState(() => getBadgeCounts());
  const refresh = useCallback(() => {
    fetchBadges().then(() => setCounts(getBadgeCounts())).catch(() => {});
  }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000); // nouvelles demandes et absences arrivent sans recharger la page
    return () => clearInterval(timer);
  }, [refresh]);
  const value = useMemo(() => ({ counts, refresh }), [counts, refresh]);
  return <BadgeContext.Provider value={value}>{children}</BadgeContext.Provider>;
}
