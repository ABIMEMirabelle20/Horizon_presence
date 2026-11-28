import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2, UserCheck, UserX, Phone, Mail, Hash } from 'lucide-react';
import { Avatar, Badge, Button, Card, ConfirmDialog, DataTable, DetailList, Drawer, EmptyState, ErrorState, IconButton, Input, Modal, PageHeader, ProgressBar, SearchInput, Select, Skeleton } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/hooks';
import { school, students as studentApi } from '../../services';
import { formatDate, normalize, fmtPercent } from '../../utils/format';
import { statusMeta } from '../../config/theme';

const EMPTY = { lastName: '', firstName: '', sex: '', birthDate: '', email: '', phone: '', address: '', classId: '', status: 'active',
  parent: { name: '', relation: 'Père', phone: '', email: '' } };

function StudentFormModal({ open, onClose, student, classes, onSaved }) {
  const toast = useToast();
  const form = useForm(EMPTY);
  const isEdit = Boolean(student);
  // Réinitialise le formulaire à chaque ouverture
  const [lastKey, setLastKey] = useState(null);
  const key = open ? (student?.id || 'new') : null;
  if (key !== lastKey) { setLastKey(key); if (open) form.reset(student ? { ...EMPTY, ...student, parent: { ...EMPTY.parent, ...student.parent } } : EMPTY); }

  const save = form.submit((v) => (isEdit ? studentApi.updateStudent(student.id, v) : studentApi.createStudent(v)), {
    onSuccess: (s) => { toast.success(isEdit ? 'Dossier mis à jour' : 'Élève ajouté', `${s.firstName} ${s.lastName} - ${s.className}`); onSaved(); onClose(); },
  });
  const classOptions = classes.map((c) => ({ value: c.id, label: c.name }));

  return (
    <Modal open={open} onClose={onClose} size="lg" title={isEdit ? "Modifier l'élève" : 'Ajouter un élève'} subtitle="Les champs marqués d'un astérisque sont obligatoires."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={form.submitting} onClick={save}>{isEdit ? 'Enregistrer' : "Ajouter l'élève"}</Button></>}>
      <form className="form-grid" onSubmit={save} noValidate>
        {form.formError && <div className="info-box info-box--error span-2" role="alert">{form.formError}</div>}
        <div className="form-section span-2">Identité</div>
        <Input label="Nom" required placeholder="Ex. Amoussou" {...form.bind('lastName')} />
        <Input label="Prénoms" required placeholder="Ex. Grâce" {...form.bind('firstName')} />
        <Select label="Sexe" required placeholder="Choisir" options={[{ value: 'F', label: 'Féminin' }, { value: 'M', label: 'Masculin' }]} {...form.bind('sex')} />
        <Input label="Date de naissance" type="date" {...form.bind('birthDate')} />
        <Input label="Adresse e-mail" type="email" placeholder="prenom.nom@exemple.fr" {...form.bind('email')} />
        <Input label="Téléphone" placeholder="+229 96 00 00 00" {...form.bind('phone')} />
        <Input label="Adresse" className="span-2" placeholder="Quartier, ville" {...form.bind('address')} />
        <div className="form-section span-2">Scolarité</div>
        <Select label="Classe" required placeholder="Choisir une classe" options={classOptions} {...form.bind('classId')} />
        <Select label="Statut" options={[{ value: 'active', label: 'Actif' }, { value: 'inactive', label: 'Inactif' }]} {...form.bind('status')} />
        <div className="form-section span-2">Parent ou tuteur</div>
        <Input label="Nom complet" required placeholder="Ex. Marcelline Amoussou" {...form.bind('parent.name')} />
        <Select label="Lien de parenté" options={['Père', 'Mère', 'Tuteur', 'Tutrice'].map((v) => ({ value: v, label: v }))} {...form.bind('parent.relation')} />
        <Input label="Téléphone" required placeholder="+229 97 00 00 00" {...form.bind('parent.phone')} />
        <Input label="Adresse e-mail" type="email" placeholder="parent@exemple.fr" {...form.bind('parent.email')} />
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function StudentDetailDrawer({ id, onClose, onEdit, onToggle }) {
  const { data, loading } = useAsync(() => (id ? studentApi.getStudent(id) : Promise.resolve(null)), [id]);
  return (
    <Drawer open={Boolean(id)} onClose={onClose} title="Profil de l'élève"
      footer={data && <><Button variant="secondary" icon={data.status === 'active' ? UserX : UserCheck} onClick={() => onToggle(data)}>{data.status === 'active' ? 'Désactiver' : 'Réactiver'}</Button><Button icon={Pencil} onClick={() => onEdit(data)}>Modifier</Button></>}>
      {loading || !data ? <div className="stack"><Skeleton height={90} /><Skeleton height={140} /><Skeleton height={180} /></div> : (
        <div className="stack">
          <div className="row" style={{ gap: 18 }}>
            <Avatar name={`${data.firstName} ${data.lastName}`} size="xl" />
            <div>
              <h3 style={{ fontSize: 22 }}>{data.lastName} {data.firstName}</h3>
              <div className="row row--wrap" style={{ gap: 8, margin: '8px 0' }}>
                <Badge tone="info">{data.className}</Badge>
                <Badge tone={data.status === 'active' ? 'success' : 'neutral'}>{data.status === 'active' ? 'Actif' : 'Inactif'}</Badge>
              </div>
              <div className="text-sm text-muted row" style={{ gap: 6 }}><Hash size={14} />{data.matricule}</div>
            </div>
          </div>
          <div className="info-box">
            <div className="row row--between" style={{ marginBottom: 10 }}><strong>Assiduité</strong><strong>{data.summary.total === 0 ? '-' : fmtPercent(data.summary.rate)}</strong></div>
            {data.summary.total === 0 ? <p className="text-sm text-muted">Aucune présence enregistrée pour le moment.</p> : <ProgressBar value={data.summary.rate} />}
            <div className="grid grid-3" style={{ marginTop: 14, gap: 10 }}>
              {['present', 'late', 'absent'].map((k) => <div key={k} className="mini-stat"><strong>{data.summary[k]}</strong><span>{statusMeta[k].label}{data.summary[k] > 1 && k !== 'present' ? 's' : k === 'present' && data.summary[k] > 1 ? 's' : ''}</span></div>)}
            </div>
          </div>
          <h4>Informations personnelles</h4>
          <DetailList items={[['Sexe', data.sex === 'F' ? 'Féminin' : 'Masculin'], ['Naissance', formatDate(data.birthDate)], ['E-mail', data.email], ['Téléphone', data.phone], ['Adresse', data.address, true], ['Inscrit le', formatDate(data.createdAt)]]} />
          <h4>Parent ou tuteur</h4>
          <div className="info-box stack stack--sm">
            <div className="fw-700">{data.parent.name} <span className="text-muted fw-600">({data.parent.relation})</span></div>
            <div className="row text-sm" style={{ gap: 8 }}><Phone size={15} />{data.parent.phone}</div>
            <div className="row text-sm" style={{ gap: 8 }}><Mail size={15} />{data.parent.email || '-'}</div>
          </div>
          <h4>Historique récent</h4>
          {data.history.length === 0 ? <p className="text-muted text-sm">Aucune séance enregistrée.</p> : (
            <div className="stack stack--sm">
              {data.history.map((h) => (
                <div key={h.sessionId} className="list-row list-row--static" style={{ padding: '10px 14px' }}>
                  <span className="grow"><span className="fw-600 text-sm" style={{ display: 'block' }}>{h.course}</span><span className="text-xs text-muted">{formatDate(h.date)} - {h.time}</span></span>
                  <Badge tone={statusMeta[h.status].tone}>{statusMeta[h.status].label}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}

export default function Students() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [classId, setClassId] = useState('');
  const [status, setStatus] = useState('');
  const dq = useDebounce(q, 200);
  const list = useAsync(() => studentApi.listStudents(), []);
  const classes = useAsync(() => school.listClasses(), []);
  const [formState, setFormState] = useState({ open: false, student: null });
  const [detailId, setDetailId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => (list.data || []).filter((s) => {
    if (classId && s.classId !== classId) return false;
    if (status && s.status !== status) return false;
    if (dq && !normalize(`${s.lastName} ${s.firstName} ${s.matricule} ${s.className}`).includes(normalize(dq))) return false;
    return true;
  }), [list.data, classId, status, dq]);

  const toggle = async (s) => {
    const next = s.status === 'active' ? 'inactive' : 'active';
    await studentApi.setStudentStatus(s.id, next);
    toast.success(next === 'active' ? 'Élève réactivé' : 'Élève désactivé', `${s.firstName} ${s.lastName}`);
    setDetailId(null); list.reload();
  };
  const confirmDelete = async () => {
    setBusy(true);
    try { await studentApi.deleteStudent(toDelete.id); toast.success('Dossier supprimé', `${toDelete.firstName} ${toDelete.lastName}`); setToDelete(null); list.reload(); }
    catch (e) { toast.error('Suppression impossible', e.message); } finally { setBusy(false); }
  };

  const columns = [
    { key: 'name', label: 'Nom et prénoms', sortable: true, sortValue: (s) => `${s.lastName} ${s.firstName}`,
      render: (s) => (<div className="cell-person"><Avatar name={`${s.firstName} ${s.lastName}`} /><div><div className="cell-person__name">{s.lastName} {s.firstName}</div><div className="cell-person__meta">{s.matricule}</div></div></div>) },
    { key: 'className', label: 'Classe', sortable: true, render: (s) => <Badge tone="info" dot={false}>{s.className}</Badge> },
    { key: 'parent', label: 'Parent', render: (s) => <span className="text-sm">{s.parent.name}</span> },
    { key: 'status', label: 'Statut', sortable: true, render: (s) => <Badge tone={s.status === 'active' ? 'success' : 'neutral'}>{s.status === 'active' ? 'Actif' : 'Inactif'}</Badge> },
    { key: 'actions', label: 'Actions', actions: true, render: (s) => (
      <div className="cell-actions">
        <IconButton icon={Eye} label={`Voir le profil de ${s.firstName}`} onClick={() => setDetailId(s.id)} />
        <IconButton icon={Pencil} label={`Modifier ${s.firstName}`} onClick={() => setFormState({ open: true, student: s })} />
        <IconButton icon={Trash2} tone="danger" label={`Supprimer ${s.firstName}`} onClick={() => setToDelete(s)} />
      </div>) },
  ];

  const hasFilters = q || classId || status;
  return (
    <>
      <PageHeader title="Gestion des élèves" subtitle="Consultez et gérez les informations des élèves."
        actions={<Button icon={Plus} onClick={() => setFormState({ open: true, student: null })}>Ajouter un élève</Button>} />
      <Card flush>
        <div className="toolbar" style={{ padding: 20 }}>
          <SearchInput value={q} onChange={setQ} placeholder="Rechercher un élève, un matricule..." />
          <Select aria-label="Filtrer par classe" placeholder="Toutes les classes" value={classId} onChange={(e) => setClassId(e.target.value)} options={(classes.data || []).map((c) => ({ value: c.id, label: c.name }))} />
          <Select aria-label="Filtrer par statut" placeholder="Tous les statuts" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'active', label: 'Actifs' }, { value: 'inactive', label: 'Inactifs' }]} />
          {hasFilters && <Button variant="ghost" size="sm" onClick={() => { setQ(''); setClassId(''); setStatus(''); }}>Réinitialiser</Button>}
          <span className="text-sm text-muted" style={{ marginLeft: 'auto' }}>{rows.length} élève(s)</span>
        </div>
        {list.error ? <ErrorState onRetry={list.retry} /> : (
          <DataTable columns={columns} rows={rows} loading={list.loading} pageSize={8} caption="Liste des élèves"
            empty={<EmptyState title="Aucun élève trouvé" text={hasFilters ? 'Aucun élève ne correspond à ces critères.' : "Aucun élève n'est encore inscrit."}
              action={<Button icon={Plus} onClick={() => setFormState({ open: true, student: null })}>Ajouter un élève</Button>} />} />
        )}
      </Card>

      <StudentFormModal open={formState.open} student={formState.student} classes={classes.data || []} onClose={() => setFormState({ open: false, student: null })} onSaved={() => { list.reload(); classes.reload(); }} />
      <StudentDetailDrawer id={detailId} onClose={() => setDetailId(null)} onToggle={toggle} onEdit={(s) => { setDetailId(null); setFormState({ open: true, student: s }); }} />
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} onConfirm={confirmDelete} loading={busy} title="Supprimer ce dossier ?" confirmLabel="Supprimer définitivement"
        message={toDelete ? `Le dossier de ${toDelete.firstName} ${toDelete.lastName} sera supprimé de façon définitive. Pour conserver l'historique, privilégier la désactivation.` : ''}>
        {toDelete && toDelete.status === 'active' && <Button variant="soft" size="sm" icon={UserX} style={{ marginTop: 14 }} onClick={async () => { await toggle(toDelete); setToDelete(null); }}>Désactiver à la place</Button>}
      </ConfirmDialog>
    </>
  );
}
