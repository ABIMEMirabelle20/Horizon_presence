import api from '../../../services/api';
import { addDays, toISODate, startOfToday, WEEK_DAYS } from '../utils/format';

const rateOf = (a) => { const t = a.present + a.absent + a.late; return t ? Math.round(((a.present + a.late) / t) * 1000) / 10 : 0; };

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

function mapStats30(s) {
  return {
    present: s.presents || 0,
    absent: s.absences || 0,
    late: s.retards || 0,
  };
}

export async function getDashboard() {
  const res = await api.get('/admin/tableau-de-bord');
  const d = res.data;

  const stats30 = d.statistiques_30_jours || {};
  const dist = mapStats30(stats30);
  const rate30 = stats30.taux_presence ?? rateOf(dist);

  const byClass = (d.classes || [])
    .filter(c => c.statistiques)
    .map(c => ({
      name: c.nom,
      rate: c.statistiques.taux_presence ?? 0,
    }));

  const alerts = (d.alertes || []).map(a => ({
    id: a.id,
    kind: 'repeated',
    count: a.nombre_absences || a.nombreAbsences || 0,
    studentName: a.eleve ? `${a.eleve.user?.prenom || ''} ${a.eleve.user?.nom || ''}`.trim() : 'Inconnu',
    className: a.eleve?.classe?.nom || '-',
    createdAt: a.createdAt || a.created_at,
  }));

  const dayPresent = d.jour?.presents ?? 0;
  const dayAbsent = d.jour?.absents ?? d.absents_du_jour ?? 0;
  const dayLate = d.jour?.retards ?? 0;

  return {
    totals: {
      students: d.effectifs?.eleves || 0,
      teachers: d.effectifs?.enseignants || 0,
      classes: d.effectifs?.classes || 0,
    },
    refDate: toISODate(startOfToday()),
    isToday: true,
    day: { present: dayPresent, absent: dayAbsent, late: dayLate, total: dayPresent + dayAbsent + dayLate, rate: rateOf({ present: dayPresent, absent: dayAbsent, late: dayLate }) },
    rate30,
    delta: 0,
    trend7: [],
    trend30: [],
    byClass,
    distribution: dist,
    upcoming: [],
    alerts,
    openAlertCount: alerts.length,
    pendingRequests: d.demandes_en_attente || 0,
    activities: [],
  };
}

const shortDate = (isoDate) => { const [, m, d] = isoDate.split('-'); return `${d}/${m}`; };

export async function buildReport({ from, to, classId }) {
  const params = { du: from, au: to };
  if (classId) params.classe_id = classId;
  const [{ data: d }, settings] = await Promise.all([
    api.get('/admin/rapports', { params }),
    api.get('/admin/parametres').then((r) => mapSettingsLite(r.data)).catch(() => ({ year: '' })),
  ]);

  const total = { present: d.total.presents, late: d.total.retards, absent: d.total.absences };
  const withRate = (x) => ({ sessions: x.seances, present: x.presents, late: x.retards, absent: x.absences, rate: x.taux });

  const weekly = d.par_semaine.map((w) => ({ key: w.debut, label: `Sem. du ${shortDate(w.debut)}`, sessions: w.seances, late: w.retards, absent: w.absences, rate: w.taux }));
  const monthly = d.par_mois.map((m) => ({ key: m.cle, label: m.libelle, sessions: m.seances, late: m.retards, absent: m.absences, rate: m.taux }));

  return {
    range: { from, to },
    classLabel: d.classe ? d.classe.nom : 'Toutes les classes',
    kpis: { ...total, total: total.present + total.late + total.absent, rate: d.total.taux, sessions: d.total.seances },
    byClass: d.par_classe.map((c) => ({ id: c.id, name: c.nom, ...withRate(c) })),
    byStudent: d.par_eleve.map((e) => ({ id: e.id, name: e.nom, matricule: e.matricule, className: e.classe, absent: e.absences, late: e.retards, total: e.presents + e.retards + e.absences, rate: e.taux })),
    weekdays: WEEK_DAYS.slice(0, 5).map((day) => {
      const j = d.par_jour_semaine.find((x) => x.jour === day.value);
      return { label: day.short, absent: j?.absences || 0, late: j?.retards || 0 };
    }),
    weekly,
    monthly,
    trend: d.par_jour.map((j) => ({ label: shortDate(j.date), rate: j.taux })),
    school: { name: 'École' },
    academicYear: settings.year,
  };
}

function mapSettingsLite(data) {
  const annees = data.annees_scolaires || [];
  const active = annees.find((a) => a.active) || annees[0];
  return { year: active?.libelle || '' };
}
