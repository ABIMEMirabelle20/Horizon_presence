import { useMemo, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { Check, Download, FileText, MessageSquareWarning, Paperclip, Phone, Plus, User, X, Mail } from 'lucide-react';
import { Avatar, Badge, Button, Card, DetailList, Drawer, EmptyState, ErrorState, FilterChips, Input, Modal, PageHeader, Select, Skeleton, Tabs, Textarea } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/hooks';
import { useBadges } from '../../context/hooks';
import { attendance, requests as api } from '../../services';
import { formatDate, formatRelative } from '../../utils/format';
import { downloadPlaceholderDocument } from '../../utils/pdf';

const STATUS = {
  pending: { label: 'En attente', tone: 'warning' }, approved: { label: 'Approuvée', tone: 'success' },
  rejected: { label: 'Rejetée', tone: 'error' }, processed: { label: 'Traitée', tone: 'info' },
};
const TYPE = { permission: { label: "Permission d'absence", icon: FileText }, complaint: { label: 'Plainte sur une absence', icon: MessageSquareWarning } };

function NewRequestModal({ open, onClose, students, courses, onSaved }) {
  const toast = useToast();
  const form = useForm({ type: 'permission', studentId: '', absenceDate: '', reason: '', courseId: '', files: [] });
  const [key, setKey] = useState(false);
  if (open !== key) { setKey(open); if (open) form.reset({ type: 'permission', studentId: '', absenceDate: '', reason: '', courseId: '', files: [] }); }
  const save = form.submit((v) => api.createRequest({ ...v, documents: v.files.map((f) => ({ name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} Ko` })) }), {
    onSuccess: () => { toast.success('Demande enregistrée', 'Elle apparaît dans la liste des demandes en attente.'); onSaved(); onClose(); },
  });
  return (
    <Modal open={open} onClose={onClose} title="Nouvelle demande" subtitle="Enregistrer une demande au nom d'un parent ou d'un élève."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={form.submitting} onClick={save}>Enregistrer</Button></>}>
      <form className="form-grid" onSubmit={save} noValidate>
        {form.formError && <div className="info-box info-box--error span-2" role="alert">{form.formError}</div>}
        <Select label="Type de demande" required options={[{ value: 'permission', label: "Permission d'absence" }, { value: 'complaint', label: 'Plainte sur une absence' }]} {...form.bind('type')} />
        <Select label="Élève concerné" required placeholder="Choisir un élève" options={students} {...form.bind('studentId')} />
        <Input label="Date de l'absence" required type="date" {...form.bind('absenceDate')} />
        {form.values.type === 'complaint' && <Select label="Cours concerné" required placeholder="Choisir un cours" options={courses} {...form.bind('courseId')} />}
        <Textarea label="Motif" required className="span-2" placeholder="Décrire précisément la situation (15 caractères minimum)." {...form.bind('reason')} />
        <div className="field span-2">
          <label className="field__label" htmlFor="docs">Pièces justificatives (simulation)</label>
          <input id="docs" type="file" multiple className="input" style={{ paddingTop: 10 }} onChange={(e) => form.set('files', [...e.target.files])} />
          <span className="field__hint">Les fichiers ne sont pas envoyés : seuls leurs noms sont conservés dans la démonstration.</span>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function RequestDrawer({ request, onClose, onDone }) {
  const toast = useToast();
  const [mode, setMode] = useState(null); // 'reject' | 'process'
  const [busy, setBusy] = useState(false);
  const form = useForm({ comment: '' });
  const r = request;
  const isPerm = r?.type === 'permission';
  const decide = async (status) => {
    setBusy(true);
    try {
      await api.decideRequest(r.id, { status, comment: form.values.comment });
      toast.success(status === 'approved' ? 'Permission approuvée' : status === 'rejected' ? 'Demande rejetée' : 'Plainte traitée', 'Le parent est informé automatiquement (simulation).');
      form.reset({ comment: '' }); setMode(null); onDone(); onClose();
    } catch (e) { form.setErrors(e.fieldErrors || {}); if (!e.fieldErrors) toast.error('Action impossible', e.message); } finally { setBusy(false); }
  };
  const close = () => { setMode(null); form.reset({ comment: '' }); onClose(); };
  return (
    <Drawer open={Boolean(r)} onClose={close} title={r ? TYPE[r.type].label : ''} subtitle={r ? `Déposée ${formatRelative(r.createdAt).toLowerCase()}` : ''}
      footer={r && r.status === 'pending' && (mode === null ? (
        <>
          <Button variant="secondary" icon={X} onClick={() => setMode('reject')}>{isPerm ? 'Rejeter' : 'Rejeter la plainte'}</Button>
          {isPerm ? <Button icon={Check} loading={busy} onClick={() => decide('approved')}>Approuver</Button> : <Button icon={Check} onClick={() => setMode('process')}>Traiter la plainte</Button>}
        </>
      ) : (
        <>
          <Button variant="secondary" onClick={() => { setMode(null); form.setErrors({}); }}>Retour</Button>
          <Button variant={mode === 'reject' ? 'danger' : 'primary'} loading={busy} onClick={() => decide(mode === 'reject' ? 'rejected' : 'processed')}>{mode === 'reject' ? 'Confirmer le rejet' : 'Valider la réponse'}</Button>
        </>
      ))}>
      {r && (
        <div className="stack">
          <div className="row" style={{ gap: 14 }}>
            <Avatar name={r.studentName} size="lg" />
            <div className="grow"><h3 style={{ fontSize: 19 }}>{r.studentName}</h3><p className="text-sm text-muted">{r.className} - {r.matricule}</p></div>
            <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
          </div>
          <DetailList items={[["Date d'absence", formatDate(r.absenceDate)], ['Type', TYPE[r.type].label], r.courseName && ['Cours concerné', r.courseName, true], ['Motif invoqué', r.reason, true]]} />
          {r.parent && (
            <><h4>Parent ou tuteur</h4>
              <div className="info-box stack stack--sm">
                <div className="row" style={{ gap: 8 }}><User size={15} /><strong>{r.parent.name}</strong><span className="text-muted">({r.parent.relation})</span></div>
                <div className="row text-sm" style={{ gap: 8 }}><Phone size={15} />{r.parent.phone}</div>
                <div className="row text-sm" style={{ gap: 8 }}><Mail size={15} />{r.parent.email}</div>
              </div></>
          )}
          <h4>Pièces justificatives</h4>
          {r.documents.length === 0 ? <p className="text-muted text-sm">Aucun document joint.</p> : r.documents.map((d) => (
            <div key={d.name} className="list-row list-row--static">
              <span className="list-row__icon"><Paperclip size={18} /></span>
              <span className="grow"><span className="fw-600 text-sm" style={{ display: 'block' }}>{d.name}</span><span className="text-xs text-muted">{d.size}</span></span>
              <Button variant="soft" size="sm" icon={Download} onClick={() => downloadPlaceholderDocument(d.name, r)}>Ouvrir</Button>
            </div>
          ))}
          {r.status !== 'pending' && (
            <div className={`info-box ${r.status === 'rejected' ? 'info-box--error' : 'info-box--success'}`}>
              <strong>Décision : {STATUS[r.status].label}</strong>
              <p className="text-sm" style={{ marginTop: 6 }}>{r.adminComment || 'Aucun commentaire.'}</p>
              {r.decidedAt && <p className="text-xs text-muted" style={{ marginTop: 6 }}>{formatRelative(r.decidedAt)}</p>}
            </div>
          )}
          {r.status === 'pending' && mode && (
            <Textarea label={mode === 'reject' ? 'Motif du rejet' : 'Réponse à la plainte'} required placeholder={mode === 'reject' ? 'Expliquer pourquoi la demande est rejetée.' : 'Décrire la vérification effectuée et la décision prise.'}
              value={form.values.comment} onChange={(e) => form.set('comment', e.target.value)} error={form.errors.comment} />
          )}
        </div>
      )}
    </Drawer>
  );
}

export default function Requests() {
  const { refresh } = useBadges();
  const { data, loading, error, retry, reload } = useAsync(() => api.listRequests(), []);
  const options = useAsync(() => attendance.getFilterOptions(), []);
  const [tab, setTab] = useState('all');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);

  const all = useMemo(() => data || [], [data]);
  const byTab = all.filter((r) => tab === 'all' || r.type === tab);
  const rows = byTab.filter((r) => status === 'all' || r.status === status);
  const count = (s) => byTab.filter((r) => s === 'all' || r.status === s).length;
  const current = useMemo(() => all.find((r) => r.id === selected?.id) || null, [all, selected]);
  const refreshAll = () => { reload(); refresh(); };

  return (
    <>
      <PageHeader title="Demandes et permissions" subtitle="Traitez les demandes d'absence et les plaintes concernant la présence." actions={<Button icon={Plus} onClick={() => setCreating(true)}>Nouvelle demande</Button>} />
      <Card flush>
        <div style={{ padding: '4px 20px 0' }}>
          <Tabs value={tab} onChange={(v) => { setTab(v); setStatus('all'); }} tabs={[
            { value: 'all', label: 'Toutes', count: all.length }, { value: 'permission', label: 'Permissions', count: all.filter((r) => r.type === 'permission').length },
            { value: 'complaint', label: 'Plaintes', count: all.filter((r) => r.type === 'complaint').length }]} />
        </div>
        <div style={{ padding: 20 }}>
          <FilterChips value={status} onChange={setStatus} options={[{ value: 'all', label: 'Tous les statuts', count: count('all') }, { value: 'pending', label: 'En attente', count: count('pending') },
            { value: 'approved', label: 'Approuvées', count: count('approved') }, { value: 'rejected', label: 'Rejetées', count: count('rejected') }, { value: 'processed', label: 'Traitées', count: count('processed') }]} />
        </div>
        {error ? <ErrorState onRetry={retry} /> : loading ? <div style={{ padding: '0 20px 20px' }}><Skeleton height={300} /></div> : rows.length === 0 ? (
          <EmptyState title="Aucune demande" text="Aucune demande ne correspond à ce filtre." />
        ) : (
          <div className="stack stack--sm" style={{ padding: '0 20px 20px' }}>
            {rows.map((r, i) => {
              const T = TYPE[r.type];
              return (
                <Motion.button key={r.id} className="list-row request-row" onClick={() => setSelected(r)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.3) }}>
                  <span className={`list-row__icon ${r.type === 'complaint' ? 'list-row__icon--warning' : ''}`}><T.icon size={19} /></span>
                  <span className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
                    <span className="fw-700" style={{ display: 'block' }}>{T.label}</span>
                    <span className="text-sm text-muted truncate" style={{ display: 'block' }}>{r.studentName} ({r.className}) - absence du {formatDate(r.absenceDate)}</span>
                  </span>
                  {r.documents.length > 0 && <span className="text-xs text-muted row" style={{ gap: 4 }}><Paperclip size={14} />{r.documents.length}</span>}
                  <span className="text-xs text-muted request-row__time">{formatRelative(r.createdAt)}</span>
                  <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                </Motion.button>
              );
            })}
          </div>
        )}
      </Card>
      <RequestDrawer request={current} onClose={() => setSelected(null)} onDone={refreshAll} />
      <NewRequestModal open={creating} onClose={() => setCreating(false)} onSaved={refreshAll} students={options.data?.students || []}
        courses={options.data?.courses || []} />
    </>
  );
}
