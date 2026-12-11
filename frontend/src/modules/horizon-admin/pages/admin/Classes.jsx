import { useMemo, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { BookOpen, Building2, CalendarDays, Eye, GraduationCap, Layers, Pencil, Plus, Trash2, UserCog, Users, UsersRound } from 'lucide-react';
import { Avatar, Badge, Button, Card, ConfirmDialog, DataTable, DetailList, ErrorState, IconButton, Input, Modal, PageHeader, ProgressBar, SearchInput, Select, Skeleton, Tabs, Textarea } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/hooks';
import { school } from '../../services';
import { WEEK_DAYS, fmtPercent, fmtTime, normalize } from '../../utils/format';

/* ---------- Hook de formulaire modal générique ---------- */
function useFormModal(initial) {
  const form = useForm(initial);
  const [state, setState] = useState({ open: false, item: null });
  const openWith = (item = null) => { form.reset(item ? { ...initial, ...item } : initial); setState({ open: true, item }); };
  const close = () => setState({ open: false, item: null });
  return { form, ...state, openWith, close };
}

function FormModal({ m, title, onSave, onSaved, children, size = 'md', subtitle }) {
  const save = m.form.submit((v) => onSave(v, m.item?.id), { onSuccess: () => { onSaved(); m.close(); } });
  return (
    <Modal open={m.open} onClose={m.close} size={size} title={title} subtitle={subtitle}
      footer={<><Button variant="secondary" onClick={m.close}>Annuler</Button><Button loading={m.form.submitting} onClick={save}>Enregistrer</Button></>}>
      <form className="form-grid" onSubmit={save} noValidate>
        {m.form.formError && <div className="info-box info-box--error span-2" role="alert">{m.form.formError}</div>}
        {children}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function DeleteDialog({ target, onClose, onConfirm, title, message }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <ConfirmDialog open={Boolean(target)} onClose={onClose} title={title} message={target ? message(target) : ''} confirmLabel="Supprimer" loading={busy}
      onConfirm={async () => { setBusy(true); try { await onConfirm(target); onClose(); } catch (e) { toast.error('Suppression impossible', e.message); } finally { setBusy(false); } }} />
  );
}

const LEVELS = ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1ère', 'Tle'];
const LYCEE = ['2nde', '1ère', 'Tle'];
const SERIES = ['Série A', 'Série B', 'Série C', 'Série D'];

/* ---------- Classes ---------- */
function MembersModal({ cls, onClose, onSaved }) {
  const toast = useToast();
  const { data, loading } = useAsync(() => (cls ? school.getClassMembers(cls.id) : Promise.resolve(null)), [cls?.id]);
  const [add, setAdd] = useState([]);
  const [remove, setRemove] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const toggle = (arr, set, id) => set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const others = (data?.others || []).filter((s) => normalize(`${s.lastName} ${s.firstName} ${s.className}`).includes(normalize(q)));
  const save = async () => {
    setBusy(true);
    await school.assignStudents(cls.id, add, remove);
    toast.success('Affectations mises à jour', `${add.length} ajout(s), ${remove.length} retrait(s) dans ${cls.name}`);
    setBusy(false); setAdd([]); setRemove([]); onSaved(); onClose();
  };
  return (
    <Modal open={Boolean(cls)} onClose={() => { setAdd([]); setRemove([]); onClose(); }} size="lg" title={`Élèves de ${cls?.name || ''}`} subtitle="Cocher les élèves à ajouter ou à retirer de la classe."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={busy} disabled={!add.length && !remove.length} onClick={save}>Appliquer ({add.length + remove.length})</Button></>}>
      {loading || !data ? <Skeleton height={260} /> : (
        <div className="grid grid-2">
          <div>
            <h4 style={{ marginBottom: 10 }}>Dans la classe ({data.members.length})</h4>
            <div className="pick-list">
              {data.members.map((s) => (
                <label key={s.id} className={`pick-item ${remove.includes(s.id) ? 'is-marked' : ''}`}>
                  <input type="checkbox" checked={remove.includes(s.id)} onChange={() => toggle(remove, setRemove, s.id)} />
                  <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" /><span className="grow">{s.lastName} {s.firstName}</span>
                  {remove.includes(s.id) && <Badge tone="error" dot={false}>À retirer</Badge>}
                </label>
              ))}
              {!data.members.length && <p className="text-muted text-sm" style={{ padding: 12 }}>Aucun élève dans cette classe.</p>}
            </div>
          </div>
          <div>
            <h4 style={{ marginBottom: 10 }}>Autres élèves</h4>
            <SearchInput value={q} onChange={setQ} placeholder="Rechercher un élève..." className="" />
            <div className="pick-list" style={{ marginTop: 10 }}>
              {others.map((s) => (
                <label key={s.id} className={`pick-item ${add.includes(s.id) ? 'is-marked is-add' : ''}`}>
                  <input type="checkbox" checked={add.includes(s.id)} onChange={() => toggle(add, setAdd, s.id)} />
                  <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" /><span className="grow">{s.lastName} {s.firstName}</span>
                  <span className="text-xs text-muted">{s.className}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ClassesTab({ teachers }) {
  const toast = useToast();
  const { data, loading, error, retry, reload } = useAsync(() => school.listClasses(), []);
  const m = useFormModal({ name: '', level: '6e', track: '', mainTeacherId: '', room: '' });
  const [members, setMembers] = useState(null);
  const [del, setDel] = useState(null);
  const [detail, setDetail] = useState(null);
  if (error) return <ErrorState onRetry={retry} />;
  return (
    <>
      <div className="row row--between row--wrap" style={{ marginBottom: 16 }}>
        <p className="text-muted">{data ? `${data.length} classe(s) pour l'année 2026-2027` : ' '}</p>
        <Button icon={Plus} onClick={() => m.openWith()}>Créer une classe</Button>
      </div>
      {loading || !data ? <div className="grid grid-3"><Skeleton height={230} /><Skeleton height={230} /><Skeleton height={230} /></div> : (
        <div className="grid grid-3">
          {data.map((c, i) => (
            <Motion.div key={c.id} className="card card--hover class-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <div className="row row--between"><span className="class-card__badge">{c.level}</span><div className="row" style={{ gap: 6 }}>
                <IconButton icon={Pencil} label={`Modifier ${c.name}`} onClick={() => m.openWith(c)} />
                <IconButton icon={Trash2} tone="danger" label={`Supprimer ${c.name}`} onClick={() => setDel(c)} /></div></div>
              <h3 className="class-card__name">{c.name}</h3>
              <p className="text-sm text-muted">{c.track}</p>
              <div className="class-card__meta">
                <span><Users size={15} />{c.studentCount} élèves</span><span><BookOpen size={15} />{c.courseCount} cours</span><span><Building2 size={15} />{c.room || '-'}</span>
              </div>
              <div className="row text-sm" style={{ gap: 8, margin: '4px 0 14px' }}><UserCog size={15} className="text-muted" />Titulaire : <strong>{c.mainTeacherName}</strong></div>
              <div className="row row--between text-sm" style={{ marginBottom: 6 }}><span className="text-muted">Présence (30 jours)</span><strong>{fmtPercent(c.rate)}</strong></div>
              <ProgressBar value={c.rate} />
              <div className="row" style={{ gap: 8, marginTop: 16 }}>
                <Button variant="soft" size="sm" icon={Eye} onClick={() => setDetail(c)} style={{ flex: 1 }}>Détails</Button>
                <Button variant="secondary" size="sm" icon={UsersRound} onClick={() => setMembers(c)} style={{ flex: 1 }}>Élèves</Button>
              </div>
            </Motion.div>
          ))}
        </div>
      )}
      <FormModal m={m} title={m.item ? 'Modifier la classe' : 'Créer une classe'} onSave={school.saveClass} onSaved={() => { toast.success(m.item ? 'Classe modifiée' : 'Classe créée'); reload(); }}>
        <Select label="Niveau" required options={LEVELS.map((v) => ({ value: v, label: v }))} {...m.form.bind('level')} />
        {LYCEE.includes(m.form.values.level) && <Select label="Série" required placeholder="Choisir la série" options={SERIES.map((v) => ({ value: v, label: v }))} {...m.form.bind('track')} />}
        <Input label="Nom de la classe" placeholder="Automatique (ex. 3e, Tle D)" {...m.form.bind('name')} />
        <Input label="Salle principale" placeholder="Ex. Salle 101" {...m.form.bind('room')} />
        <Select label="Enseignant titulaire" className="span-2" placeholder="Choisir un enseignant" options={teachers.map((t) => ({ value: t.id, label: `${t.title} ${t.firstName} ${t.lastName}` }))} {...m.form.bind('mainTeacherId')} />
      </FormModal>
      <MembersModal cls={members} onClose={() => setMembers(null)} onSaved={reload} />
      <DeleteDialog target={del} onClose={() => setDel(null)} title="Supprimer cette classe ?" message={(c) => `La classe ${c.name}, ses cours et ses créneaux seront supprimés. Une classe qui contient encore des élèves ne peut pas être supprimée.`}
        onConfirm={async (c) => { await school.deleteClass(c.id); toast.success('Classe supprimée', c.name); reload(); }} />
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Classe ${detail.name}` : ''} subtitle={detail?.track}
        footer={<Button onClick={() => setDetail(null)}>Fermer</Button>}>
        {detail && <DetailList items={[['Niveau', detail.level], ['Année académique', detail.academicYear], ['Effectif', `${detail.studentCount} élèves`], ['Cours', `${detail.courseCount} cours`], ['Salle principale', detail.room], ['Titulaire', detail.mainTeacherName], ['Présence (30 jours)', fmtPercent(detail.rate), true]]} />}
      </Modal>
    </>
  );
}

/* ---------- Matières ---------- */
function SubjectsTab() {
  const toast = useToast();
  const { data, loading, error, retry, reload } = useAsync(() => school.listSubjects(), []);
  const [q, setQ] = useState('');
  const m = useFormModal({ name: '', code: '', credits: 2, department: 'Sciences' });
  const [del, setDel] = useState(null);
  const rows = useMemo(() => (data || []).filter((s) => normalize(`${s.name} ${s.code} ${s.department}`).includes(normalize(q))), [data, q]);
  const columns = [
    { key: 'name', label: 'Matière', sortable: true, render: (s) => <div className="cell-person"><span className="icon-tile"><BookOpen size={18} /></span><div><div className="cell-person__name">{s.name}</div><div className="cell-person__meta">{s.code}</div></div></div> },
    { key: 'department', label: 'Département', sortable: true },
    { key: 'credits', label: 'Coefficients', sortable: true, render: (s) => <Badge tone="info" dot={false}>{s.credits} {Number(s.credits) > 1 ? 'coefficients' : 'coefficient'}</Badge> },
    { key: 'courseCount', label: 'Cours associés', sortable: true },
    { key: 'actions', label: 'Actions', actions: true, render: (s) => <div className="cell-actions"><IconButton icon={Pencil} label={`Modifier ${s.name}`} onClick={() => m.openWith(s)} /><IconButton icon={Trash2} tone="danger" label={`Supprimer ${s.name}`} onClick={() => setDel(s)} /></div> },
  ];
  if (error) return <ErrorState onRetry={retry} />;
  return (
    <Card flush>
      <div className="toolbar" style={{ padding: 20 }}><SearchInput value={q} onChange={setQ} placeholder="Rechercher une matière..." /><Button icon={Plus} style={{ marginLeft: 'auto' }} onClick={() => m.openWith()}>Ajouter une matière</Button></div>
      <DataTable columns={columns} rows={rows} loading={loading} caption="Liste des matières" />
      <FormModal m={m} title={m.item ? 'Modifier la matière' : 'Ajouter une matière'} onSave={school.saveSubject} onSaved={() => { toast.success(m.item ? 'Matière modifiée' : 'Matière ajoutée'); reload(); }}>
        <Input label="Intitulé" required className="span-2" placeholder="Ex. Mathématiques" {...m.form.bind('name')} />
        <Input label="Code" required placeholder="Ex. MATH" {...m.form.bind('code')} />
        <Input label="Coefficient" required type="number" min="1" max="12" {...m.form.bind('credits')} />
        <Select label="Département" required className="span-2" options={['Sciences', 'Lettres', 'Langues', 'Sciences humaines', 'Sport'].map((v) => ({ value: v, label: v }))} {...m.form.bind('department')} />
      </FormModal>
      <DeleteDialog target={del} onClose={() => setDel(null)} title="Supprimer cette matière ?" message={(s) => `La matière « ${s.name} » sera supprimée. Elle ne peut pas l'être si des cours l'utilisent.`}
        onConfirm={async (s) => { await school.deleteSubject(s.id); toast.success('Matière supprimée', s.name); reload(); }} />
    </Card>
  );
}

/* ---------- Cours ---------- */
function CoursesTab({ teachers, classes, subjects }) {
  const toast = useToast();
  const { data, loading, error, retry, reload } = useAsync(() => school.listCourses(), []);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const m = useFormModal({ subjectId: '', classId: '', teacherId: '', hoursPerWeek: 2, description: '' });
  const [del, setDel] = useState(null);
  const [detail, setDetail] = useState(null);
  const rows = useMemo(() => (data || []).filter((c) => (!level || c.level === level) && normalize(`${c.subjectName} ${c.className} ${c.teacherName}`).includes(normalize(q))), [data, q, level]);
  const columns = [
    { key: 'subjectName', label: 'Cours', sortable: true, render: (c) => <div className="cell-person"><span className="icon-tile"><Layers size={18} /></span><div><div className="cell-person__name">{c.subjectName}</div><div className="cell-person__meta">{c.subjectCode}</div></div></div> },
    { key: 'className', label: 'Classe', sortable: true, render: (c) => <Badge tone="info" dot={false}>{c.className}</Badge> },
    { key: 'level', label: 'Niveau', sortable: true },
    { key: 'teacherName', label: 'Enseignant', sortable: true },
    { key: 'hoursPerWeek', label: 'Volume', sortable: true, render: (c) => `${c.hoursPerWeek} h / semaine` },
    { key: 'actions', label: 'Actions', actions: true, render: (c) => (
      <div className="cell-actions"><IconButton icon={Eye} label={`Détails du cours ${c.subjectName}`} onClick={() => setDetail(c)} /><IconButton icon={Pencil} label={`Modifier ${c.subjectName}`} onClick={() => m.openWith(c)} />
        <IconButton icon={Trash2} tone="danger" label={`Supprimer ${c.subjectName}`} onClick={() => setDel(c)} /></div>) },
  ];
  if (error) return <ErrorState onRetry={retry} />;
  return (
    <Card flush>
      <div className="toolbar" style={{ padding: 20 }}>
        <SearchInput value={q} onChange={setQ} placeholder="Rechercher un cours, un enseignant..." />
        <Select aria-label="Filtrer par niveau" placeholder="Tous les niveaux" value={level} onChange={(e) => setLevel(e.target.value)} options={LEVELS.map((v) => ({ value: v, label: v }))} />
        <Button icon={Plus} style={{ marginLeft: 'auto' }} onClick={() => m.openWith()}>Ajouter un cours</Button>
      </div>
      <DataTable columns={columns} rows={rows} loading={loading} caption="Liste des cours" />
      <FormModal m={m} title={m.item ? 'Modifier le cours' : 'Ajouter un cours'} subtitle="Associer une matière à une classe et assigner un enseignant." onSave={school.saveCourse} onSaved={() => { toast.success(m.item ? 'Cours modifié' : 'Cours ajouté'); reload(); }}>
        <Select label="Matière" required placeholder="Choisir une matière" options={subjects.map((s) => ({ value: s.id, label: s.name }))} {...m.form.bind('subjectId')} />
        <Select label="Classe" required placeholder="Choisir une classe" options={classes.map((c) => ({ value: c.id, label: c.name }))} {...m.form.bind('classId')} />
        <Select label="Enseignant" required placeholder="Choisir un enseignant" options={teachers.map((t) => ({ value: t.id, label: `${t.title} ${t.firstName} ${t.lastName}` }))} {...m.form.bind('teacherId')} />
        <Input label="Volume horaire hebdomadaire" required type="number" min="1" max="20" hint="En heures." {...m.form.bind('hoursPerWeek')} />
        <Textarea label="Description" className="span-2" placeholder="Objectifs, prérequis, modalités d'évaluation..." {...m.form.bind('description')} />
      </FormModal>
      <DeleteDialog target={del} onClose={() => setDel(null)} title="Supprimer ce cours ?" message={(c) => `Le cours ${c.subjectName} (${c.className}) et ses créneaux d'emploi du temps seront supprimés.`}
        onConfirm={async (c) => { await school.deleteCourse(c.id); toast.success('Cours supprimé', c.subjectName); reload(); }} />
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? detail.subjectName : ''} subtitle={detail ? `${detail.className} - ${detail.teacherName}` : ''} footer={<Button onClick={() => setDetail(null)}>Fermer</Button>}>
        {detail && (
          <div className="stack">
            <DetailList items={[['Code', detail.subjectCode], ['Niveau', detail.level], ['Volume horaire', `${detail.hoursPerWeek} h par semaine`], ['Séances tenues', `${detail.sessionCount} séances`], ['Description', detail.description || 'Aucune description.', true]]} />
            <h4>Créneaux hebdomadaires</h4>
            {detail.slots.length === 0 ? <p className="text-muted text-sm">Aucun créneau planifié.</p> : detail.slots.map((s) => (
              <div key={s.id} className="list-row list-row--static"><span className="list-row__icon"><CalendarDays size={18} /></span>
                <span className="grow"><strong>{WEEK_DAYS.find((d) => d.value === s.day)?.label}</strong> de {fmtTime(s.start)} à {fmtTime(s.end)}</span><Badge tone="neutral" dot={false}>{s.room}</Badge></div>
            ))}
          </div>
        )}
      </Modal>
    </Card>
  );
}

/* ---------- Enseignants ---------- */
function TeachersTab() {
  const toast = useToast();
  const { data, loading, error, retry, reload } = useAsync(() => school.listTeachers(), []);
  const m = useFormModal({ title: 'M.', firstName: '', lastName: '', email: '', phone: '', specialty: '' });
  const [del, setDel] = useState(null);
  const [q, setQ] = useState('');
  const rows = (data || []).filter((t) => normalize(`${t.firstName} ${t.lastName} ${t.specialty}`).includes(normalize(q)));
  const columns = [
    { key: 'name', label: 'Enseignant', sortable: true, sortValue: (t) => t.lastName, render: (t) => <div className="cell-person"><Avatar name={`${t.firstName} ${t.lastName}`} /><div><div className="cell-person__name">{t.title} {t.firstName} {t.lastName}</div><div className="cell-person__meta">{t.email}</div></div></div> },
    { key: 'specialty', label: 'Spécialité', sortable: true },
    { key: 'phone', label: 'Téléphone' },
    { key: 'courseCount', label: 'Cours assignés', sortable: true, render: (t) => <Badge tone="info" dot={false}>{t.courseCount} cours</Badge> },
    { key: 'actions', label: 'Actions', actions: true, render: (t) => <div className="cell-actions"><IconButton icon={Pencil} label={`Modifier ${t.lastName}`} onClick={() => m.openWith(t)} /><IconButton icon={Trash2} tone="danger" label={`Supprimer ${t.lastName}`} onClick={() => setDel(t)} /></div> },
  ];
  if (error) return <ErrorState onRetry={retry} />;
  return (
    <Card flush>
      <div className="toolbar" style={{ padding: 20 }}><SearchInput value={q} onChange={setQ} placeholder="Rechercher un enseignant..." /><Button icon={Plus} style={{ marginLeft: 'auto' }} onClick={() => m.openWith()}>Ajouter un enseignant</Button></div>
      <DataTable columns={columns} rows={rows} loading={loading} caption="Liste des enseignants" />
      <FormModal m={m} title={m.item ? "Modifier l'enseignant" : 'Ajouter un enseignant'} onSave={school.saveTeacher} onSaved={() => { toast.success(m.item ? 'Enseignant modifié' : 'Enseignant ajouté'); reload(); }}>
        <Select label="Titre" options={['M.', 'Mme', 'Dr.', 'Pr.'].map((v) => ({ value: v, label: v }))} {...m.form.bind('title')} />
        <Input label="Spécialité" required placeholder="Ex. Mathématiques" {...m.form.bind('specialty')} />
        <Input label="Nom" required {...m.form.bind('lastName')} />
        <Input label="Prénom" required {...m.form.bind('firstName')} />
        <Input label="Adresse e-mail" required type="email" {...m.form.bind('email')} />
        <Input label="Téléphone" placeholder="+229 97 00 00 00" {...m.form.bind('phone')} />
      </FormModal>
      <DeleteDialog target={del} onClose={() => setDel(null)} title="Supprimer cet enseignant ?" message={(t) => `${t.title} ${t.firstName} ${t.lastName} sera retiré de l'annuaire. Impossible s'il enseigne encore des cours.`}
        onConfirm={async (t) => { await school.deleteTeacher(t.id); toast.success('Enseignant supprimé', t.lastName); reload(); }} />
    </Card>
  );
}

export default function Classes() {
  const [tab, setTab] = useState('classes');
  const teachers = useAsync(() => school.listTeachers(), []);
  const classes = useAsync(() => school.listClasses(), []);
  const subjects = useAsync(() => school.listSubjects(), []);
  return (
    <>
      <PageHeader title="Classes et cours" subtitle="Organisez les classes, les matières, les cours et les enseignants." />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'classes', label: 'Classes', icon: School2 }, { value: 'subjects', label: 'Matières', icon: BookOpen },
        { value: 'courses', label: 'Cours', icon: Layers }, { value: 'teachers', label: 'Enseignants', icon: UserCog }]} />
      <div style={{ marginTop: 22 }}>
        {tab === 'classes' && <ClassesTab teachers={teachers.data || []} />}
        {tab === 'subjects' && <SubjectsTab />}
        {tab === 'courses' && <CoursesTab teachers={teachers.data || []} classes={classes.data || []} subjects={subjects.data || []} />}
        {tab === 'teachers' && <TeachersTab />}
      </div>
    </>
  );
}
const School2 = GraduationCap;
