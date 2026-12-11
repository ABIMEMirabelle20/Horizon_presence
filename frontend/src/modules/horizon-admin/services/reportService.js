/** Statistiques, tableau de bord et rapports (calculés par l'API Laravel). */
import { http } from './http';
import { addDays, toISODate, startOfToday } from '../utils/format';

export const rangeFor = (key) => {
  const today = startOfToday();
  const iso = toISODate;
  if (key === 'week') { const m = (today.getDay() + 6) % 7; return { from: iso(addDays(today, -m)), to: iso(today) }; }
  if (key === 'last7') return { from: iso(addDays(today, -6)), to: iso(today) };
  if (key === 'last30') return { from: iso(addDays(today, -29)), to: iso(today) };
  if (key === 'month') return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  if (key === 'prevmonth') return { from: iso(new Date(today.getFullYear(), today.getMonth() - 1, 1)), to: iso(new Date(today.getFullYear(), today.getMonth(), 0)) };
  return { from: iso(addDays(today, -29)), to: iso(today) };
};

export const buildReport = ({ from, to, classId }) => http.get('/admin/reports', { params: { from, to, classId: classId || undefined } });
export const getDashboard = () => http.get('/admin/dashboard');
