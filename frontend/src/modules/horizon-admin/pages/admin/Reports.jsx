import { useMemo, useState } from 'react';
import { Download, FileDown, Printer } from 'lucide-react';
import { Badge, Button, Card, DataTable, ErrorState, Input, PageHeader, SearchInput, Segmented, Select, Skeleton, StatCard, Tabs } from '../../components/ui';
import { BarsChart, DonutChart, Legend2, LinesChart, TrendAreaChart } from '../../components/charts/Charts';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/hooks';
import { reports, school } from '../../services';
import { rangeFor } from '../../services/reportService';
import { fmtPercent, formatDate, normalize } from '../../utils/format';
import { palette } from '../../config/theme';
import { generateReportPdf } from '../../utils/pdf';
import { ClipboardCheck, Clock, UserCheck, UserX } from 'lucide-react';

const PERIODS = [
  { value: 'week', label: 'Cette semaine' }, { value: 'last7', label: '7 derniers jours' }, { value: 'month', label: 'Ce mois-ci' },
  { value: 'last30', label: '30 derniers jours' }, { value: 'prevmonth', label: 'Mois dernier' }, { value: 'custom', label: 'Période personnalisée' },
];

export default function Reports() {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [period, setPeriod] = useState('last30');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [classId, setClassId] = useState('');
  const [granularity, setGranularity] = useState('weekly');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const classes = useAsync(() => school.listClasses(), []);

  const range = period === 'custom' ? custom : rangeFor(period);
  const valid = range.from && range.to && range.from <= range.to;
  const { data, loading, error, retry } = useAsync(() => (valid ? reports.buildReport({ ...range, classId }) : Promise.resolve(null)), [range.from, range.to, classId]);

  const onPeriodChange = (value) => {
    if (value === 'custom' && !custom.from) setCustom(rangeFor('last30'));
    setPeriod(value);
  };

  const download = async () => {
    if (!data) return;
    setBusy(true);
    try { await generateReportPdf(data); toast.success('Rapport PDF généré', 'Le téléchargement a démarré (document de démonstration).'); }
    catch { toast.error('Génération impossible', 'Le PDF n\'a pas pu être créé.'); } finally { setBusy(false); }
  };

  const students = useMemo(() => (data?.byStudent || []).filter((s) => normalize(`${s.name} ${s.className} ${s.matricule}`).includes(normalize(q))), [data, q]);
  const k = data?.kpis;
  const donut = k ? [{ name: 'Présents', value: k.present, color: palette.success }, { name: 'Retards', value: k.late, color: palette.warning }, { name: 'Absents', value: k.absent, color: palette.error }] : [];
  const table = granularity === 'weekly' ? data?.weekly || [] : data?.monthly || [];

  const classCols = [
    { key: 'name', label: 'Classe', sortable: true, render: (c) => <strong>{c.name}</strong> },
    { key: 'sessions', label: 'Séances', sortable: true }, { key: 'present', label: 'Présents', sortable: true }, { key: 'late', label: 'Retards', sortable: true }, { key: 'absent', label: 'Absents', sortable: true },
    { key: 'rate', label: 'Taux', sortable: true, render: (c) => <Badge tone={c.rate >= 90 ? 'success' : c.rate >= 80 ? 'warning' : 'error'} dot={false}>{fmtPercent(c.rate)}</Badge> },
  ];
  const studentCols = [
    { key: 'name', label: 'Élève', sortable: true, render: (s) => <div><div className="fw-600">{s.name}</div><div className="text-xs text-muted">{s.matricule}</div></div> },
    { key: 'className', label: 'Classe', sortable: true, render: (s) => <Badge tone="info" dot={false}>{s.className}</Badge> },
    { key: 'absent', label: 'Absences', sortable: true, render: (s) => <strong style={{ color: s.absent >= 3 ? 'var(--error)' : 'inherit' }}>{s.absent}</strong> },
    { key: 'late', label: 'Retards', sortable: true }, { key: 'total', label: 'Appels', sortable: true },
    { key: 'rate', label: 'Taux', sortable: true, render: (s) => <Badge tone={s.rate >= 90 ? 'success' : s.rate >= 80 ? 'warning' : 'error'} dot={false}>{fmtPercent(s.rate)}</Badge> },
  ];
  const periodCols = [
    { key: 'label', label: granularity === 'weekly' ? 'Semaine' : 'Mois', render: (w) => <strong>{w.label}</strong> },
    { key: 'sessions', label: 'Séances' }, { key: 'late', label: 'Retards' }, { key: 'absent', label: 'Absents' },
    { key: 'rate', label: 'Taux', render: (w) => <Badge tone={w.rate >= 90 ? 'success' : w.rate >= 80 ? 'warning' : 'error'} dot={false}>{fmtPercent(w.rate)}</Badge> },
  ];

  return (
    <>
      <PageHeader title="Rapports et statistiques" subtitle="Analysez les données de présence et exportez des rapports PDF."
        actions={<><Button variant="secondary" icon={Printer} onClick={() => window.print()}>Imprimer</Button><Button icon={FileDown} loading={busy} disabled={!data} onClick={download}>Télécharger le PDF</Button></>} />
      <Card style={{ marginBottom: 18 }}>
        <div className="filter-panel">
          <Select label="Période" value={period} onChange={(e) => onPeriodChange(e.target.value)} options={PERIODS} />
          {period === 'custom' && <><Input label="Du" type="date" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} /><Input label="Au" type="date" value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} error={custom.from && custom.to && custom.from > custom.to ? 'La fin précède le début.' : ''} /></>}
          <Select label="Classe" placeholder="Toutes les classes" value={classId} onChange={(e) => setClassId(e.target.value)} options={(classes.data || []).map((c) => ({ value: c.id, label: c.name }))} />
          {valid && <div className="text-sm text-muted" style={{ alignSelf: 'center' }}>Du {formatDate(range.from)} au {formatDate(range.to)}</div>}
        </div>
      </Card>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: "Vue d'ensemble" }, { value: 'class', label: 'Par classe' }, { value: 'student', label: 'Par élève' }, { value: 'periods', label: 'Hebdomadaire et mensuel' }]} />
      <div style={{ marginTop: 22 }}>
        {error ? <ErrorState onRetry={retry} /> : loading || !data ? <div className="grid grid-2"><Skeleton height={300} style={{ borderRadius: 18 }} /><Skeleton height={300} style={{ borderRadius: 18 }} /></div> : (
          <>
            {tab === 'overview' && (
              <div className="stack">
                <div className="grid grid-4">
                  <StatCard icon={ClipboardCheck} label="Taux de présence" value={k.rate} decimals={1} suffix=" %" />
                  <StatCard icon={UserCheck} label="Présences" value={k.present} tone="success" delay={0.05} />
                  <StatCard icon={Clock} label="Retards" value={k.late} tone="warning" delay={0.1} />
                  <StatCard icon={UserX} label="Absences" value={k.absent} tone="error" delay={0.15} />
                </div>
                <div className="grid grid-main">
                  <Card title="Évolution quotidienne" subtitle="Taux de présence par jour sur la période"><TrendAreaChart data={data.trend} /></Card>
                  <Card title="Répartition" subtitle={`${k.total} appels analysés`}>
                    <DonutChart data={donut} center={{ value: fmtPercent(k.rate), label: 'de présence' }} />
                    <div style={{ marginTop: 12 }}><Legend2 items={donut.map((d) => ({ name: d.name, color: d.color, display: `${d.value}` }))} /></div>
                  </Card>
                </div>
                <div className="grid grid-2">
                  <Card title="Présence par classe"><BarsChart data={data.byClass} bars={[{ key: 'rate', name: 'Taux de présence', color: palette.blueHorizon }]} unit="%" domain={[60, 100]} /></Card>
                  <Card title="Fréquence des absences" subtitle="Absences et retards selon le jour de la semaine">
                    <BarsChart data={data.weekdays} xKey="label" stacked legend bars={[{ key: 'absent', name: 'Absences', color: palette.error }, { key: 'late', name: 'Retards', color: palette.warning }]} />
                  </Card>
                </div>
                <Card title="Retards par semaine" subtitle="Évolution du nombre d'arrivées en retard"><LinesChart data={data.weekly.map((w) => ({ label: w.label.replace('Sem. du ', ''), late: w.late, absent: w.absent }))} lines={[{ key: 'late', name: 'Retards', color: palette.warning }, { key: 'absent', name: 'Absences', color: palette.error }]} /></Card>
              </div>
            )}
            {tab === 'class' && (
              <div className="stack">
                <Card title="Taux de présence par classe"><BarsChart data={data.byClass} bars={[{ key: 'present', name: 'Présents', color: palette.success }, { key: 'late', name: 'Retards', color: palette.warning }, { key: 'absent', name: 'Absents', color: palette.error }]} stacked legend /></Card>
                <Card flush><DataTable columns={classCols} rows={data.byClass} caption="Statistiques par classe" /></Card>
              </div>
            )}
            {tab === 'student' && (
              <Card flush>
                <div className="toolbar" style={{ padding: 20 }}><SearchInput value={q} onChange={setQ} placeholder="Rechercher un élève..." /><span className="text-sm text-muted" style={{ marginLeft: 'auto' }}>Classés par nombre d'absences</span></div>
                <DataTable columns={studentCols} rows={students} pageSize={10} caption="Statistiques par élève" />
              </Card>
            )}
            {tab === 'periods' && (
              <div className="stack">
                <div className="row row--between row--wrap"><Segmented value={granularity} onChange={setGranularity} options={[{ value: 'weekly', label: 'Hebdomadaire' }, { value: 'monthly', label: 'Mensuel' }]} />
                  <Button variant="soft" size="sm" icon={Download} loading={busy} onClick={download}>Exporter ce rapport en PDF</Button></div>
                <Card title={granularity === 'weekly' ? 'Rapport hebdomadaire' : 'Rapport mensuel'} subtitle="Taux de présence par période"><BarsChart data={table.map((w) => ({ name: w.label.replace('Sem. du ', ''), rate: w.rate }))} bars={[{ key: 'rate', name: 'Taux de présence', color: palette.blueHorizon }]} unit="%" domain={[60, 100]} /></Card>
                <Card flush><DataTable columns={periodCols} rows={table} rowKey="key" caption="Rapport par période" /></Card>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
