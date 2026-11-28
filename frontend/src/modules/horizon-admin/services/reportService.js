/** Statistiques, tableau de bord et rapports (SIMULÉ : calculs faits sur les données de démonstration). */
import { getDb, delay, clone, studentName, teacherName } from './mockDb';
import { addDays, toISODate, parseDate, startOfToday, formatDateShort, toMinutes, pad, WEEK_DAYS } from '../utils/format';

const rateOf = (a) => { const t = a.present + a.absent + a.late; return t ? Math.round(((a.present + a.late) / t) * 1000) / 10 : 0; };
const blank = () => ({ present: 0, absent: 0, late: 0 });
const add = (a, st) => { a[st] += 1; };
const mondayOf = (iso) => { const d = parseDate(iso); const w = (d.getDay() + 6) % 7; return toISODate(addDays(d, -w)); };

function dailyTrend(sessions, from, to) {
  const map = {};
  sessions.forEach((se) => { map[se.date] = map[se.date] || blank(); Object.values(se.records).forEach((st) => add(map[se.date], st)); });
  const out = [];
  for (let d = parseDate(from); toISODate(d) <= to; d = addDays(d, 1)) {
    const iso = toISODate(d);
    if (!map[iso]) continue;
    out.push({ date: iso, label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, rate: rateOf(map[iso]), absent: map[iso].absent, late: map[iso].late, present: map[iso].present });
  }
  return out;
}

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

export async function buildReport({ from, to, classId }) {
  await delay(380);
  const db = getDb();
  const existing = new Set(db.students.map((s) => s.id));
  const sessions = db.sessions.filter((se) => se.date >= from && se.date <= to && (!classId || se.classId === classId));
  const total = blank();
  const byClassMap = {}; const byStudentMap = {}; const weekdayMap = {}; const weekMap = {}; const monthMap = {};
  sessions.forEach((se) => {
    byClassMap[se.classId] = byClassMap[se.classId] || { ...blank(), sessions: 0 };
    byClassMap[se.classId].sessions += 1;
    const wd = parseDate(se.date).getDay();
    weekdayMap[wd] = weekdayMap[wd] || blank();
    const wk = mondayOf(se.date); weekMap[wk] = weekMap[wk] || { ...blank(), sessions: 0 }; weekMap[wk].sessions += 1;
    const mo = se.date.slice(0, 7); monthMap[mo] = monthMap[mo] || { ...blank(), sessions: 0 }; monthMap[mo].sessions += 1;
    Object.entries(se.records).forEach(([sid, st]) => {
      if (!existing.has(sid)) return;
      add(total, st); add(byClassMap[se.classId], st); add(weekdayMap[wd], st); add(weekMap[wk], st); add(monthMap[mo], st);
      byStudentMap[sid] = byStudentMap[sid] || blank(); add(byStudentMap[sid], st);
    });
  });
  const byClass = db.classes.filter((c) => byClassMap[c.id]).map((c) => ({ id: c.id, name: c.name, ...byClassMap[c.id], rate: rateOf(byClassMap[c.id]) }));
  const byStudent = Object.entries(byStudentMap).map(([sid, a]) => {
    const s = db.students.find((x) => x.id === sid);
    return { id: sid, name: `${s.lastName} ${s.firstName}`, matricule: s.matricule, className: db.classes.find((c) => c.id === s.classId)?.name || '-', ...a, total: a.present + a.absent + a.late, rate: rateOf(a) };
  }).sort((a, b) => b.absent - a.absent || a.name.localeCompare(b.name, 'fr'));
  const weekdays = WEEK_DAYS.slice(0, 5).map((d) => ({ label: d.short, absent: weekdayMap[d.value]?.absent || 0, late: weekdayMap[d.value]?.late || 0 }));
  const weekly = Object.keys(weekMap).sort().map((k) => ({ key: k, label: `Sem. du ${formatDateShort(k)}`, ...weekMap[k], rate: rateOf(weekMap[k]) }));
  const monthly = Object.keys(monthMap).sort().map((k) => {
    const [y, m] = k.split('-');
    const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return { key: k, label: label.charAt(0).toUpperCase() + label.slice(1), ...monthMap[k], rate: rateOf(monthMap[k]) };
  });
  return clone({
    range: { from, to }, classLabel: classId ? db.classes.find((c) => c.id === classId)?.name : 'Toutes les classes',
    kpis: { ...total, total: total.present + total.absent + total.late, rate: rateOf(total), sessions: sessions.length },
    byClass, byStudent, weekdays, weekly, monthly, trend: dailyTrend(sessions, from, to),
    school: db.school, academicYear: db.academicYear.label,
  });
}

export async function getDashboard() {
  await delay(320);
  const db = getDb();
  const today = toISODate(startOfToday());
  const existing = new Set(db.students.map((s) => s.id));
  const dates = [...new Set(db.sessions.map((s) => s.date))].filter((d) => d <= today).sort();
  const refDate = dates[dates.length - 1] || today;
  const agg = (list) => { const a = blank(); list.forEach((se) => Object.entries(se.records).forEach(([sid, st]) => { if (existing.has(sid)) add(a, st); })); return a; };
  const todayAgg = agg(db.sessions.filter((s) => s.date === refDate));
  const last7 = db.sessions.filter((s) => s.date > toISODate(addDays(startOfToday(), -7)));
  const prev7 = db.sessions.filter((s) => s.date <= toISODate(addDays(startOfToday(), -7)) && s.date > toISODate(addDays(startOfToday(), -14)));
  const last30 = db.sessions.filter((s) => s.date > toISODate(addDays(startOfToday(), -30)));
  const a30 = agg(last30);
  const byClass = db.classes.map((c) => ({ name: c.name, rate: rateOf(agg(last30.filter((s) => s.classId === c.id))) })).filter((c) => c.rate);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const upcoming = [];
  for (let off = 0; off < 8 && upcoming.length < 5; off += 1) {
    const d = addDays(startOfToday(), off);
    db.slots.filter((s) => s.day === d.getDay() && (off > 0 || toMinutes(s.start) > nowMin)).sort((a, b) => toMinutes(a.start) - toMinutes(b.start)).forEach((s) => {
      if (upcoming.length >= 5) return;
      const course = db.courses.find((c) => c.id === s.courseId);
      upcoming.push({ id: `${s.id}-${off}`, date: toISODate(d), offset: off, start: s.start, end: s.end, room: s.room,
        subjectName: db.subjects.find((x) => x.id === course?.subjectId)?.name, className: db.classes.find((c) => c.id === s.classId)?.name,
        teacherName: teacherName(db.teachers.find((t) => t.id === s.teacherId)) });
    });
  }
  const openAlerts = db.alerts.filter((a) => a.status === 'open').slice(0, 4).map((a) => {
    const s = db.students.find((x) => x.id === a.studentId);
    return { ...a, studentName: studentName(s), className: db.classes.find((c) => c.id === s?.classId)?.name };
  });
  return clone({
    totals: { students: db.students.filter((s) => s.status === 'active').length, teachers: db.teachers.length, classes: db.classes.length },
    refDate, isToday: refDate === today,
    day: { ...todayAgg, rate: rateOf(todayAgg), total: todayAgg.present + todayAgg.absent + todayAgg.late },
    rate30: rateOf(a30), delta: Math.round((rateOf(agg(last7)) - rateOf(agg(prev7))) * 10) / 10,
    trend7: dailyTrend(last7, toISODate(addDays(startOfToday(), -6)), today),
    trend30: dailyTrend(last30, toISODate(addDays(startOfToday(), -29)), today),
    byClass, distribution: a30, upcoming, alerts: openAlerts, openAlertCount: db.alerts.filter((a) => a.status === 'open').length,
    pendingRequests: db.requests.filter((r) => r.status === 'pending').length,
    activities: db.activities.slice(0, 6),
  });
}
