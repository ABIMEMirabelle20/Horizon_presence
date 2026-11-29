import { useMemo, useState } from 'react';
import { ClipboardCheck, Clock, Eye, History, Pencil, RotateCcw, SlidersHorizontal, UserCheck, UserX } from 'lucide-react';
import { Avatar, Badge, Button, Card, DataTable, DetailList, Drawer, ErrorState, IconButton, Input, Modal, PageHeader, ProgressBar, SearchInput, Select, Skeleton, StatCard, Textarea } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/hooks';
import { attendance } from '../../services';
import { formatDate, formatDateTime, fmtPercent, fmtTime, weekdayLabel } from '../../utils/format';
import { statusMeta } from '../../config/theme';

const STATUS_OPTIONS = Object.entries(statusMeta).map(([value, m]) => ({ value, label: m.label }));
const FILTERS_INIT = { q: '', classId: '', teacherId: '', courseId: '', studentId: '', from: '', to: '', flag: '' };

function CorrectionModal({ target, onClose, onDone }) {
  const toast = useToast();
  const form = useForm({ status: '', reason: '' });
  const [key, setKey] = useState(null);
  const k = target ? `${target.sessionId}-${target.row.student.id}` : null;
  if (k !== key) { setKey(k); if (target) form.reset({ status: '', reason: '' }); }
  const save = form.submit((v) => attendance.correctRecord(target.sessionId, target.row.student.id, v.status, v.reason), {
    onSuccess: () => { toast.success('Correction enregistrée', 'La modification est tracée dans l\'historique de la séance.'); onDone(); onClose(); },
  });
  return (
    <Modal open={Boolean(target)} onClose={onClose} size="sm" title="Corriger une présence" subtitle={target ? `${target.row.student.lastName} ${target.row.student.firstName}` : ''}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={form.submitting} onClick={save}>Enregistrer la correction</Button></>}>
      {target && (
        <form className="stack" onSubmit={save} noValidate>
          <div className="info-box row" style={{ gap: 10 }}>Statut actuel : <Badge tone={statusMeta[target.row.status].tone}>{statusMeta[target.row.status].label}</Badge></div>
          <Select label="Nouveau statut" required placeholder="Choisir un statut" options={STATUS_OPTIONS.filter((o) => o.value !== target.row.status)} {...form.bind('status')} />
          <Textarea label="Motif de la correction" required placeholder="Ex. Erreur de saisie confirmée par l'enseignant." hint="Obligatoire : la correction est tracée avec votre nom." {...form.bind('reason')} />
          <button type="submit" hidden />
        </form>
      )}
    </Modal>
  );
}

function SessionDrawer({ id, onClose, onChanged }) {
  const { data, loading, reload } = useAsync(() => (id ? attendance.getSession(id) : Promise.resolve(null)), [id]);
  const [correcting, setCorrecting] = useState(null);
  const [filter, setFilter] = useState('');
  const rows = (data?.rows || []).filter((r) => !filter || r.status === filter);
  return (
    <Drawer open={Boolean(id)} onClose={onClose} title="Détails de la séance" subtitle={data ? `${data.subjectName} - ${data.className}` : ''}>
      {loading || !data ? <div className="stack"><Skeleton height={110} /><Skeleton height={300} /></div> : (
        <div className="stack">
          <DetailList items={[['Date', `${weekdayLabel(data.date)} ${formatDate(data.date)}`], ['Horaire', `${fmtTime(data.start)} - ${fmtTime(data.end)}`], ['Enseignant', data.teacherName], ['Salle', data.room]]} />
          <div className="info-box">
            <div className="row row--between" style={{ marginBottom: 10 }}><strong>Taux de présence</strong><strong>{fmtPercent(data.rate)}</strong></div>
            <ProgressBar value={data.rate} />
            <div className="grid grid-3" style={{ marginTop: 14, gap: 10 }}>
              {['present', 'late', 'absent'].map((k) => <div key={k} className="mini-stat"><strong>{data[k]}</strong><span>{statusMeta[k].label}{data[k] > 1 ? 's' : ''}</span></div>)}
            </div>
          </div>
          <div className="row row--between row--wrap"><h4>Appel ({data.total} élèves)</h4>
            <Select aria-label="Filtrer par statut" placeholder="Tous les statuts" value={filter} onChange={(e) => setFilter(e.target.value)} options={STATUS_OPTIONS} style={{ height: 36, minWidth: 150 }} /></div>
          <div className="stack stack--sm">
            {rows.map((r) => (
              <div key={r.student.id} className="list-row list-row--static" style={{ padding: '10px 14px' }}>
                <Avatar name={`${r.student.firstName} ${r.student.lastName}`} size="sm" />
                <span className="grow fw-600 text-sm">{r.student.lastName} {r.student.firstName}</span>
                <Badge tone={statusMeta[r.status].tone}>{statusMeta[r.status].label}</Badge>
                <IconButton icon={Pencil} label={`Corriger la présence de ${r.student.firstName}`} onClick={() => setCorrecting({ sessionId: data.id, row: r })} />
              </div>
            ))}
            {!rows.length && <p className="text-muted text-sm">Aucun élève avec ce statut.</p>}
          </div>
          <h4 className="row" style={{ gap: 8 }}><History size={18} />Historique des corrections</h4>
          {data.corrections.length === 0 ? <p className="text-muted text-sm">Aucune correction sur cette séance.</p> : data.corrections.map((c) => (
            <div key={c.id} className="info-box info-box--warning">
              <div className="row row--between row--wrap"><strong className="text-sm">{c.studentName}</strong><span className="text-xs">{formatDateTime(c.at)}</span></div>
              <div className="text-sm" style={{ margin: '6px 0' }}>{statusMeta[c.from].label} vers <strong>{statusMeta[c.to].label}</strong> par {c.by}</div>
              <div className="text-sm text-muted">Motif : {c.reason}</div>
            </div>
          ))}
        </div>
      )}
      <CorrectionModal target={correcting} onClose={() => setCorrecting(null)} onDone={() => { reload(); onChanged(); }} />
    </Drawer>
  );
}

export default function Attendance() {
  const [f, setF] = useState(FILTERS_INIT);
  const [open, setOpen] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const dq = useDebounce(f.q, 250);
  const options = useAsync(() => attendance.getFilterOptions(), []);
  const list = useAsync(() => attendance.listSessions({ ...f, q: dq }), [dq, f.classId, f.teacherId, f.courseId, f.studentId, f.from, f.to, f.flag]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const o = options.data || { classes: [], teachers: [], courses: [], students: [] };
  const courseOptions = o.courses;
  const active = Object.entries(f).filter(([k, v]) => v && k !== 'q').length + (f.q ? 1 : 0);

  const totals = useMemo(() => {
    const rows = list.data || [];
    const t = rows.reduce((a, s) => ({ present: a.present + s.present, absent: a.absent + s.absent, late: a.late + s.late }), { present: 0, absent: 0, late: 0 });
    const all = t.present + t.absent + t.late;
    return { ...t, rate: all ? Math.round(((t.present + t.late) / all) * 1000) / 10 : 0, sessions: rows.length };
  }, [list.data]);

  const columns = [
    { key: 'date', label: 'Date', sortable: true, render: (s) => <div><div className="fw-600">{formatDate(s.date)}</div><div className="text-xs text-muted">{weekdayLabel(s.date)} - {fmtTime(s.start)}</div></div> },
    { key: 'subjectName', label: 'Cours', sortable: true, render: (s) => <div><div className="fw-600">{s.subjectName}</div><div className="text-xs text-muted">{s.teacherName}</div></div> },
    { key: 'className', label: 'Classe', sortable: true, render: (s) => <Badge tone="info" dot={false}>{s.className}</Badge> },
    { key: 'present', label: 'Présents', sortable: true, render: (s) => <span style={{ color: 'var(--success)', fontWeight: 700 }}>{s.present}</span> },
    { key: 'late', label: 'Retards', sortable: true, render: (s) => <span style={{ color: 'var(--warning)', fontWeight: 700 }}>{s.late}</span> },
    { key: 'absent', label: 'Absents', sortable: true, render: (s) => <span style={{ color: 'var(--error)', fontWeight: 700 }}>{s.absent}</span> },
    { key: 'rate', label: 'Taux', sortable: true, render: (s) => <Badge tone={s.rate >= 90 ? 'success' : s.rate >= 75 ? 'warning' : 'error'} dot={false}>{fmtPercent(s.rate, 0)}</Badge> },
    { key: 'corrected', label: 'Suivi', render: (s) => (s.corrected ? <Badge tone="warning" dot={false}>Corrigée</Badge> : <span className="text-xs text-muted">Validée</span>) },
    { key: 'actions', label: 'Actions', actions: true, render: (s) => <div className="cell-actions"><IconButton icon={Eye} label={`Voir la séance ${s.subjectName}`} onClick={() => setDetailId(s.id)} /></div> },
  ];

  return (
    <>
      <PageHeader title="Supervision des présences" subtitle="Consultez l'historique des appels de toute l'école et corrigez si nécessaire."
        actions={<Button variant={open ? 'soft' : 'secondary'} icon={SlidersHorizontal} onClick={() => setOpen((v) => !v)}>Filtres avancés{active ? ` (${active})` : ''}</Button>} />
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <StatCard icon={ClipboardCheck} label="Séances affichées" value={totals.sessions} />
        <StatCard icon={UserCheck} label="Présences" value={totals.present} tone="success" delay={0.05} />
        <StatCard icon={Clock} label="Retards" value={totals.late} tone="warning" delay={0.1} />
        <StatCard icon={UserX} label="Absences" value={totals.absent} tone="error" delay={0.15} />
      </div>
      <Card flush>
        <div className="toolbar" style={{ padding: 20 }}>
          <SearchInput value={f.q} onChange={(v) => setF((s) => ({ ...s, q: v }))} placeholder="Rechercher un cours, une classe, un enseignant..." />
          <Select aria-label="Filtrer par classe" placeholder="Toutes les classes" value={f.classId} onChange={set('classId')} options={o.classes} />
          <Select aria-label="Filtrer par signalement" placeholder="Toutes les séances" value={f.flag} onChange={set('flag')} options={[{ value: 'low', label: 'Taux inférieur à 80 %' }, { value: 'corrected', label: 'Séances corrigées' }]} />
          {active > 0 && <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => setF(FILTERS_INIT)}>Réinitialiser</Button>}
        </div>
        {open && (
          <div className="filter-panel" style={{ padding: '0 20px 20px' }}>
            <Select label="Enseignant" placeholder="Tous les enseignants" value={f.teacherId} onChange={set('teacherId')} options={o.teachers} />
            <Select label="Cours" placeholder="Tous les cours" value={f.courseId} onChange={set('courseId')} options={courseOptions} />
            <Select label="Élève" placeholder="Tous les élèves" value={f.studentId} onChange={set('studentId')} options={o.students} />
            <Input label="Du" type="date" value={f.from} onChange={set('from')} />
            <Input label="Au" type="date" value={f.to} onChange={set('to')} />
          </div>
        )}
        {list.error ? <ErrorState onRetry={list.retry} /> : <DataTable columns={columns} rows={list.data || []} loading={list.loading} pageSize={10} onRowClick={(s) => setDetailId(s.id)} caption="Historique des séances de présence" />}
      </Card>
      <SessionDrawer id={detailId} onClose={() => setDetailId(null)} onChanged={() => list.reload()} />
    </>
  );
}
