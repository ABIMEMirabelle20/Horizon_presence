import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeContext } from './contexts';
import { getBadgeCounts } from '../services/notificationService';

const EMPTY = { unread: 0, pendingRequests: 0, openAlerts: 0 };

/** Pastilles de comptage (notifications, demandes, alertes) partagées entre la barre latérale, la barre supérieure et les pages. */
export function BadgeProvider({ children }) {
  const [counts, setCounts] = useState(EMPTY);
  const refresh = useCallback(() => { getBadgeCounts().then(setCounts); }, []);
  useEffect(() => {
    let alive = true;
    getBadgeCounts().then((c) => { if (alive) setCounts(c); });
    return () => { alive = false; };
  }, []);
  const value = useMemo(() => ({ counts, refresh }), [counts, refresh]);
  return <BadgeContext.Provider value={value}>{children}</BadgeContext.Provider>;
}
