import { useCallback, useMemo, useState } from 'react';
import { BadgeContext } from './contexts';
import { getBadgeCounts } from '../services/notificationService';

/** Pastilles de comptage (notifications, demandes) partagées entre la barre latérale, la barre supérieure et les pages. */
export function BadgeProvider({ children }) {
  const [counts, setCounts] = useState(() => getBadgeCounts());
  const refresh = useCallback(() => setCounts(getBadgeCounts()), []);
  const value = useMemo(() => ({ counts, refresh }), [counts, refresh]);
  return <BadgeContext.Provider value={value}>{children}</BadgeContext.Provider>;
}
