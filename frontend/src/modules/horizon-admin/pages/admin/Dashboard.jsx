import { Link, useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, Clock, GraduationCap, Inbox, School, TriangleAlert, UserCheck, UserX, Users, Bell, UserPlus } from 'lucide-react';
import { Badge, Card, CardsSkeleton, ErrorState, PageHeader, Segmented, Skeleton, StatCard } from '../../components/ui';
import { DonutChart, Legend2, TrendAreaChart, BarsChart } from '../../components/charts/Charts';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/hooks';
import { reports } from '../../services';
import { fmtPercent, formatDateLong, formatRelative, formatDateShort, fmtTime } from '../../utils/format';
import { palette } from '../../config/theme';
import { adminPath } from '../../config/moduleConfig';
import { useState } from 'react';

const activityIcon = { attendance: ClipboardCheck, request: Inbox, student: UserPlus, alert: TriangleAlert, report: BookOpen, timetable: CalendarDays };

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, retry } = useAsync(() => reports.getDashboard(), []);
  const [range, setRange] = useState('7');

  const subtitle = formatDateLong(new Date());
  if (error) return <><PageHeader title={`Bonjour ${user.firstName}`} subtitle={subtitle} /><ErrorState onRetry={retry} /></>;
  if (loading || !data) {
    return (
      <>
        <PageHeader title={`Bonjour ${user.firstName}`} subtitle={subtitle} />
        <CardsSkeleton count={4} height={104} /><div style={{ height: 18 }} /><CardsSkeleton count={3} height={104} />
        <div className="grid grid-main" style={{ marginTop: 18 }}><Skeleton height={380} style={{ borderRadius: 18 }} /><Skeleton height={380} style={{ borderRadius: 18 }} /></div>
      </>
    );
  }

  const dayLabel = data.isToday ? "Aujourd'hui" : `Dernière journée (${formatDateShort(data.refDate)})`;
  const distribution = [
    { name: 'Présents', value: data.distribution.present, color: palette.success },
    { name: 'Retards', value: data.distribution.late, color: palette.warning },
    { name: 'Absents', value: data.distribution.absent, color: palette.error },
  ];
  const total = distribution.reduce((s, d) => s + d.value, 0);

  return (
    <>
      <PageHeader title={`Bonjour ${user.firstName}`} subtitle={`${subtitle}. Voici un aperçu de votre établissement.`} />

      <div className="grid grid-4">
        <StatCard icon={GraduationCap} label="Élèves inscrits" value={data.totals.students} delay={0} />
        <StatCard icon={Users} label="Enseignants" value={data.totals.teachers} delay={0.06} />
        <StatCard icon={School} label="Classes" value={data.totals.classes} delay={0.12} />
        <StatCard icon={ClipboardCheck} label="Taux de présence (30 jours)" value={data.rate30} decimals={1} suffix=" %" tone="success" trend={data.delta} delay={0.18} />
      </div>

      <div className="section-label"><span>{dayLabel}</span></div>
      <div className="grid grid-3">
        <StatCard icon={UserCheck} label="Élèves présents" value={data.day.present} tone="success" delay={0.1} />
        <StatCard icon={UserX} label="Élèves absents" value={data.day.absent} tone="error" delay={0.16} />
        <StatCard icon={Clock} label="Arrivées en retard" value={data.day.late} tone="warning" delay={0.22} />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <Card title="Évolution des présences" subtitle="Taux de présence quotidien sur l'ensemble de l'établissement"
          actions={<Segmented value={range} onChange={setRange} options={[{ value: '7', label: '7 jours' }, { value: '30', label: '30 jours' }]} />}>
          <TrendAreaChart data={range === '7' ? data.trend7 : data.trend30} />
        </Card>
        <Card title="Répartition des statuts" subtitle="Sur les 30 derniers jours">
          <DonutChart data={distribution} center={{ value: fmtPercent(data.rate30, 1), label: 'de présence' }} />
          <div style={{ marginTop: 14 }}>
            <Legend2 items={distribution.map((d) => ({ name: d.name, color: d.color, display: `${new Intl.NumberFormat('fr-FR').format(d.value)} (${total ? Math.round((d.value / total) * 100) : 0} %)` }))} />
          </div>
        </Card>
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <Card title="Présence par classe" subtitle="Taux moyen sur les 30 derniers jours">
          <BarsChart data={data.byClass} bars={[{ key: 'rate', name: 'Taux de présence', color: palette.blueHorizon }]} unit="%" domain={[60, 100]} height={250} />
        </Card>
        <Card title="Alertes importantes" actions={<Link to={adminPath('/notifications')} className="link-arrow">Voir tout <ArrowRight size={15} /></Link>}>
          {data.alerts.length === 0 ? <p className="text-muted">Aucune alerte ouverte.</p> : (
            <div className="stack stack--sm">
              {data.alerts.map((a, i) => (
                <Motion.button key={a.id} className="list-row" onClick={() => navigate(`${adminPath('/notifications')}?tab=alerts`)} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.07 }}>
                  <span className="list-row__icon list-row__icon--error"><TriangleAlert size={18} /></span>
                  <span className="grow" style={{ textAlign: 'left' }}>
                    <span className="fw-700" style={{ display: 'block' }}>{a.kind === 'repeated' ? 'Absences répétées' : 'Absence signalée'}</span>
                    <span className="text-sm text-muted">{a.studentName} ({a.className}){a.kind === 'repeated' ? `, ${a.count} absences` : ''}</span>
                  </span>
                  <span className="text-xs text-muted">{formatRelative(a.createdAt)}</span>
                </Motion.button>
              ))}
            </div>
          )}
          {data.pendingRequests > 0 && <Link to={adminPath('/requests')} className="info-box info-box--warning inline-note"><Inbox size={17} /><span><strong>{data.pendingRequests} demande(s)</strong> en attente de traitement</span><ArrowRight size={16} /></Link>}
        </Card>
      </div>

      <div className="grid grid-2" style={{ marginTop: 18 }}>
        <Card title="Prochains cours" subtitle="Séances à venir dans l'emploi du temps" actions={<Link to={adminPath('/timetable')} className="link-arrow">Emploi du temps <ArrowRight size={15} /></Link>}>
          <div className="stack stack--sm">
            {data.upcoming.map((c) => (
              <div key={c.id} className="list-row list-row--static">
                <span className="time-tile"><strong>{fmtTime(c.start)}</strong><span>{fmtTime(c.end)}</span></span>
                <span className="grow">
                  <span className="fw-700" style={{ display: 'block' }}>{c.subjectName}</span>
                  <span className="text-sm text-muted">{c.className} - {c.room} - {c.teacherName}</span>
                </span>
                <Badge tone={c.offset === 0 ? 'info' : 'neutral'} dot={false}>{c.offset === 0 ? "Aujourd'hui" : c.offset === 1 ? 'Demain' : formatDateShort(c.date)}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Activités récentes" subtitle="Dernières actions sur la plateforme">
          <ol className="timeline">
            {data.activities.map((a, i) => {
              const Icon = activityIcon[a.kind] || Bell;
              return (
                <Motion.li key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
                  <span className="timeline__dot"><Icon size={15} /></span>
                  <div><div className="fw-600 text-sm">{a.text}</div><div className="text-xs text-muted">{formatRelative(a.at)}</div></div>
                </Motion.li>
              );
            })}
          </ol>
        </Card>
      </div>
    </>
  );
}
