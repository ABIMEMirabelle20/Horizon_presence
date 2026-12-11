import { useEffect, useMemo, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { CalendarDays, DoorOpen, Pencil, Plus, TriangleAlert, Trash2, UserCog } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, Modal, PageHeader, Segmented, Select, Skeleton, Tabs } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/hooks';
import { school, timetable } from '../../services';
import { WEEK_DAYS, fmtTime, toMinutes, pad } from '../../utils/format';

const HOUR_START = 7; const HOUR_END = 19; const HOUR_H = 58;
const HOURS = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
const ROOMS = ['Salle 101', 'Salle 102', 'Salle 103', 'Salle 104', 'Salle 201', 'Salle 202', 'Salle 203', 'Salle 204', 'Salle 205', 'Salle 206', 'Salle 207', 'Salle 208', 'Salle 209', 'Salle 210', 'Salle 211', 'Salle 212', 'Labo PCT', 'Labo SVT', 'Terrain de sport'];
const TONES = ['#5B9BD5', '#28A879', '#E9A23B', '#7F8FD6', '#DC5B64', '#3F9FB5'];
const toneFor = (subjectId = '') => TONES[[...subjectId].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
const minutesToTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

function SlotModal({ state, onClose, classes, courses, onSaved, onDelete }) {
  const toast = useToast();
  const [conflicts, setConflicts] = useState([]);
  const form = useForm({ classId: '', courseId: '', day: 1, start: '08:00', end: '10:00', room: '' });
  const [key, setKey] = useState(null);
  const k = state.open ? (state.slot?.id || `new-${state.slot?.day}-${state.slot?.start}`) : null;
  if (k !== key) { setKey(k); if (state.open) form.reset({ classId: '', courseId: '', day: 1, start: '08:00', end: '10:00', room: '', ...state.slot }); }

  const v = form.values;
  const ready = Boolean(state.open && v.classId && v.courseId && v.start && v.end && toMinutes(v.end) > toMinutes(v.start));
  useEffect(() => {
    if (!ready) return undefined;
    let alive = true;
    timetable.previewConflicts({ classId: v.classId, courseId: v.courseId, day: Number(v.day), start: v.start, end: v.end, room: v.room }, state.slot?.id)
      .then((list) => { if (alive) setConflicts(list); });
    return () => { alive = false; };
  }, [ready, v.classId, v.courseId, v.day, v.start, v.end, v.room, state.slot?.id]);
  const shownConflicts = ready ? conflicts : [];

  const classCourses = courses.filter((c) => c.classId === v.classId);
  const course = courses.find((c) => c.id === v.courseId);
  const save = form.submit((vals) => timetable.saveSlot(vals, state.slot?.id), {
    onSuccess: () => { toast.success(state.slot?.id ? 'Créneau modifié' : 'Créneau ajouté'); onSaved(); onClose(); },
  });
  const isEdit = Boolean(state.slot?.id);
  return (
    <Modal open={state.open} onClose={onClose} size="md" title={isEdit ? 'Modifier le créneau' : 'Ajouter un créneau'} subtitle="Le système vérifie automatiquement les conflits de classe, d'enseignant et de salle."
      footer={<>{isEdit && <Button variant="danger" icon={Trash2} onClick={() => onDelete(state.slot)} style={{ marginRight: 'auto' }}>Supprimer</Button>}<Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={form.submitting} onClick={save}>Enregistrer</Button></>}>
      <form className="form-grid" onSubmit={save} noValidate>
        {(form.formError || shownConflicts.length > 0) && (
          <div className="info-box info-box--warning span-2" role="alert">
            <div className="row" style={{ gap: 8, marginBottom: 4 }}><TriangleAlert size={17} /><strong>{shownConflicts.length ? 'Conflit détecté' : 'Enregistrement impossible'}</strong></div>
            {shownConflicts.length ? <ul style={{ margin: 0, paddingLeft: 20 }}>{shownConflicts.map((c) => <li key={c}>{c}</li>)}</ul> : <span>{form.formError}</span>}
          </div>
        )}
        <Select label="Classe" required placeholder="Choisir une classe" options={classes.map((c) => ({ value: c.id, label: c.name }))} value={v.classId} error={form.errors.classId}
          onChange={(e) => { form.set('classId', e.target.value); form.set('courseId', ''); }} />
        <Select label="Cours" required placeholder={v.classId ? 'Choisir un cours' : "Choisir d'abord une classe"} disabled={!v.classId} options={classCourses.map((c) => ({ value: c.id, label: c.subjectName }))} {...form.bind('courseId')} />
        <Input label="Enseignant assigné" readOnly value={course ? course.teacherName : '-'} hint="Défini par le cours." />
        <Select label="Jour" required options={WEEK_DAYS.map((d) => ({ value: d.value, label: d.label }))} {...form.bind('day')} />
        <Input label="Début" required type="time" step="900" {...form.bind('start')} />
        <Input label="Fin" required type="time" step="900" {...form.bind('end')} />
        <div className="field span-2">
          <Input label="Salle" required list="rooms-list" placeholder="Ex. Salle 101" {...form.bind('room')} />
          <datalist id="rooms-list">{ROOMS.map((r) => <option key={r} value={r} />)}</datalist>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function WeekGrid({ slots, onSlot, onEmpty }) {
  return (
    <div className="tt-scroll">
      <div className="tt" style={{ '--hour-h': `${HOUR_H}px` }}>
        <div className="tt__corner" />
        {WEEK_DAYS.map((d) => <div key={d.value} className="tt__dayhead">{d.label}</div>)}
        <div className="tt__times">{HOURS.map((h) => <div key={h} className="tt__time">{h}h00</div>)}</div>
        {WEEK_DAYS.map((d) => (
          <div key={d.value} className="tt__col" style={{ height: HOURS.length * HOUR_H }}
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
              const start = HOUR_START * 60 + Math.floor(y / HOUR_H) * 60;
              onEmpty({ day: d.value, start: minutesToTime(start), end: minutesToTime(Math.min(start + 120, HOUR_END * 60)) });
            }}>
            {slots.filter((s) => s.day === d.value).map((s, i) => {
              const top = ((toMinutes(s.start) - HOUR_START * 60) / 60) * HOUR_H;
              const height = ((toMinutes(s.end) - toMinutes(s.start)) / 60) * HOUR_H;
              return (
                <Motion.button key={s.id} className="tt__block" style={{ top: top + 2, height: height - 4, '--tone': toneFor(s.subjectId) }}
                  onClick={() => onSlot(s)} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }} whileHover={{ scale: 1.025, zIndex: 3 }}
                  aria-label={`${s.subjectName}, ${s.className}, de ${fmtTime(s.start)} à ${fmtTime(s.end)}, ${s.room}`}>
                  <strong>{s.subjectName}</strong>
                  <span>{s.className} - {s.room}</span>
                  {height > 70 && <span className="tt__time-label">{fmtTime(s.start)} - {fmtTime(s.end)}</span>}
                  {height > 100 && <span>{s.teacherName}</span>}
                </Motion.button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function DayView({ slots, day, setDay, onSlot, onDelete }) {
  const list = slots.filter((s) => s.day === day).sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  return (
    <div>
      <Tabs value={day} onChange={setDay} tabs={WEEK_DAYS.map((d) => ({ value: d.value, label: d.label, count: slots.filter((s) => s.day === d.value).length }))} />
      <div className="stack" style={{ marginTop: 18 }}>
        {list.length === 0 ? <EmptyState title="Aucun cours ce jour" text="Aucune séance n'est planifiée pour ce jour. Ajouter un créneau pour commencer." /> : list.map((s, i) => (
          <Motion.div key={s.id} className="list-row list-row--static slot-row" style={{ '--tone': toneFor(s.subjectId) }} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <span className="time-tile"><strong>{fmtTime(s.start)}</strong><span>{fmtTime(s.end)}</span></span>
            <span className="grow">
              <span className="fw-700" style={{ display: 'block' }}>{s.subjectName} <Badge tone="info" dot={false}>{s.className}</Badge></span>
              <span className="text-sm text-muted row row--wrap" style={{ gap: 14, marginTop: 4 }}><span className="row" style={{ gap: 6 }}><UserCog size={14} />{s.teacherName}</span><span className="row" style={{ gap: 6 }}><DoorOpen size={14} />{s.room}</span></span>
            </span>
            <IconButton icon={Pencil} label="Modifier le créneau" onClick={() => onSlot(s)} /><IconButton icon={Trash2} tone="danger" label="Supprimer le créneau" onClick={() => onDelete(s)} />
          </Motion.div>
        ))}
      </div>
    </div>
  );
}

export default function Timetable() {
  const toast = useToast();
  const classes = useAsync(() => school.listClasses(), []);
  const courses = useAsync(() => school.listCourses(), []);
  const teachers = useAsync(() => school.listTeachers(), []);
  const [classId, setClassId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [view, setView] = useState(() => (window.innerWidth < 760 ? 'day' : 'week'));
  const [day, setDay] = useState(Math.min(Math.max(new Date().getDay(), 1), 6));
  const firstClass = classes.data?.[0]?.id;
  const activeClass = classId || firstClass || '';
  const slots = useAsync(() => (activeClass ? timetable.listSlots({ classId: activeClass, teacherId: teacherId || undefined }) : Promise.resolve([])), [activeClass, teacherId]);
  const [modal, setModal] = useState({ open: false, slot: null });
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const cls = classes.data?.find((c) => c.id === activeClass);

  const stats = useMemo(() => {
    const list = slots.data || [];
    const mins = list.reduce((a, s) => a + toMinutes(s.end) - toMinutes(s.start), 0);
    return { count: list.length, hours: Math.round((mins / 60) * 10) / 10, rooms: new Set(list.map((s) => s.room)).size };
  }, [slots.data]);

  const openNew = (preset = {}) => setModal({ open: true, slot: { classId: activeClass, ...preset } });
  const confirmDelete = async () => {
    setBusy(true);
    try { await timetable.deleteSlot(del.id); toast.success('Créneau supprimé', `${del.subjectName} - ${del.className}`); setDel(null); setModal({ open: false, slot: null }); slots.reload(); courses.reload(); }
    finally { setBusy(false); }
  };

  if (classes.error || courses.error) return <ErrorState onRetry={() => { classes.retry(); courses.retry(); }} />;
  return (
    <>
      <PageHeader title="Gestion de l'emploi du temps" subtitle="Consultez et modifiez les emplois du temps par classe."
        actions={<Button icon={Plus} onClick={() => openNew()}>Ajouter un créneau</Button>} />
      <Card>
        <div className="toolbar" style={{ marginBottom: 18 }}>
          <Select aria-label="Choisir une classe" value={activeClass} onChange={(e) => setClassId(e.target.value)} options={(classes.data || []).map((c) => ({ value: c.id, label: `Classe ${c.name}` }))} />
          <Select aria-label="Filtrer par enseignant" placeholder="Tous les enseignants" value={teacherId} onChange={(e) => setTeacherId(e.target.value)} options={(teachers.data || []).map((t) => ({ value: t.id, label: `${t.title} ${t.lastName}` }))} />
          <div style={{ marginLeft: 'auto' }}><Segmented value={view} onChange={setView} options={[{ value: 'week', label: 'Semaine' }, { value: 'day', label: 'Jour' }]} /></div>
        </div>
        <div className="tt-stats">
          <span><CalendarDays size={16} /><strong>{stats.count}</strong> séances</span><span><strong>{stats.hours}</strong> h par semaine</span><span><DoorOpen size={16} /><strong>{stats.rooms}</strong> salle(s)</span>
          {cls && <Badge tone="info" dot={false}>{cls.name} - {cls.track}</Badge>}
        </div>
        {slots.loading || !slots.data ? <Skeleton height={420} style={{ borderRadius: 14 }} /> : view === 'week' ? (
          <>
            <WeekGrid slots={slots.data} onSlot={(s) => setModal({ open: true, slot: s })} onEmpty={openNew} />
            <p className="text-sm text-muted" style={{ marginTop: 12 }}>Cliquer sur un cours pour le modifier, ou sur une zone vide pour ajouter un créneau.</p>
          </>
        ) : <DayView slots={slots.data} day={day} setDay={setDay} onSlot={(s) => setModal({ open: true, slot: s })} onDelete={setDel} />}
      </Card>
      <SlotModal state={modal} onClose={() => setModal({ open: false, slot: null })} classes={classes.data || []} courses={courses.data || []}
        onSaved={() => { slots.reload(); courses.reload(); }} onDelete={(s) => setDel(s)} />
      <ConfirmDialog open={Boolean(del)} onClose={() => setDel(null)} onConfirm={confirmDelete} loading={busy} title="Supprimer ce créneau ?" confirmLabel="Supprimer"
        message={del ? `Le créneau ${del.subjectName} (${del.className}) du ${WEEK_DAYS.find((d) => d.value === del.day)?.label.toLowerCase()} de ${fmtTime(del.start)} à ${fmtTime(del.end)} sera retiré de l'emploi du temps.` : ''} />
    </>
  );
}
