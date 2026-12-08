import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { Bell, BellRing, CheckCheck, FileText, Inbox, Info, Mail, MailOpen, Phone, Send, Settings as SettingsIcon, Trash2, TriangleAlert, UserX } from 'lucide-react';
import { Avatar, Badge, Button, Card, ConfirmDialog, DetailList, EmptyState, ErrorState, FilterChips, Modal, PageHeader, Skeleton, Tabs, Textarea } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/hooks';
import { useBadges } from '../../context/hooks';
import { notifications as api } from '../../services';
import { formatDateTime, formatRelative } from '../../utils/format';
import { adminPath } from '../../config/moduleConfig';

const KIND = {
  absence: { icon: UserX, tone: 'error', label: 'Absence' }, request: { icon: Inbox, tone: 'warning', label: 'Demande' },
  report: { icon: FileText, tone: 'success', label: 'Rapport' }, reminder: { icon: BellRing, tone: 'info', label: 'Rappel' }, system: { icon: Info, tone: 'neutral', label: 'Système' },
};

function NotificationsPanel() {
  const toast = useToast();
  const navigate = useNavigate();
  const { refresh } = useBadges();
  const { data, loading, error, retry, reload } = useAsync(() => api.listNotifications(), []);
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [del, setDel] = useState(null);
  const list = data || [];
  const rows = list.filter((n) => (filter === 'all' ? true : filter === 'unread' ? !n.read : n.type === filter));
  const unread = list.filter((n) => !n.read).length;
  const after = () => { reload(); refresh(); };

  const openItem = async (n) => { setOpen(n); if (!n.read) { await api.setNotificationRead(n.id, true); after(); } };
  const markAll = async () => { await api.markAllNotificationsRead(); toast.success('Notifications lues', 'Toutes les notifications ont été marquées comme lues.'); after(); };
  const current = open && list.find((n) => n.id === open.id);

  if (error) return <ErrorState onRetry={retry} />;
  return (
    <Card flush>
      <div className="toolbar" style={{ padding: 20, justifyContent: 'space-between' }}>
        <FilterChips value={filter} onChange={setFilter} options={[{ value: 'all', label: 'Toutes', count: list.length }, { value: 'unread', label: 'Non lues', count: unread },
          { value: 'absence', label: 'Absences' }, { value: 'request', label: 'Demandes' }, { value: 'system', label: 'Système' }]} />
        <Button variant="soft" size="sm" icon={CheckCheck} disabled={!unread} onClick={markAll}>Tout marquer comme lu</Button>
      </div>
      {loading ? <div style={{ padding: 20 }}><Skeleton height={260} /></div> : rows.length === 0 ? <EmptyState title="Aucune notification" text="Vous êtes à jour : rien à signaler pour ce filtre." /> : (
        <div className="stack stack--sm" style={{ padding: '0 20px 20px' }}>
          {rows.map((n, i) => {
            const K = KIND[n.type] || KIND.system;
            return (
              <Motion.div key={n.id} className={`list-row notif-row ${n.read ? '' : 'is-unread'}`} role="button" tabIndex={0} onClick={() => openItem(n)} onKeyDown={(e) => e.key === 'Enter' && openItem(n)}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.035, 0.3) }}>
                <span className={`list-row__icon list-row__icon--${K.tone}`}><K.icon size={19} /></span>
                <span className="grow" style={{ minWidth: 0, textAlign: 'left' }}>
                  <span className="fw-700" style={{ display: 'block' }}>{n.title}</span>
                  <span className="text-sm text-muted truncate" style={{ display: 'block' }}>{n.message}</span>
                </span>
                {!n.read && <span className="unread-dot" aria-label="Non lue" />}
                <span className="text-xs text-muted notif-row__time">{formatRelative(n.createdAt)}</span>
                <button className="icon-btn icon-btn--plain" aria-label="Supprimer la notification" onClick={(e) => { e.stopPropagation(); setDel(n); }}><Trash2 size={16} /></button>
              </Motion.div>
            );
          })}
        </div>
      )}
      <Modal open={Boolean(current)} onClose={() => setOpen(null)} title={current?.title || ''} subtitle={current ? `${(KIND[current.type] || KIND.system).label} - ${formatDateTime(current.createdAt)}` : ''}
        footer={current && <>
          <Button variant="secondary" icon={current.read ? Mail : MailOpen} onClick={async () => { await api.setNotificationRead(current.id, !current.read); after(); setOpen(null); }}>{current.read ? 'Marquer comme non lue' : 'Marquer comme lue'}</Button>
          {current.link && <Button onClick={() => navigate(adminPath(current.link))}>Ouvrir la page liée</Button>}</>}>
        {current && <p style={{ lineHeight: 1.7 }}>{current.message}</p>}
      </Modal>
      <ConfirmDialog open={Boolean(del)} onClose={() => setDel(null)} title="Supprimer cette notification ?" message="Elle disparaîtra définitivement de l'historique." confirmLabel="Supprimer"
        onConfirm={async () => { await api.deleteNotification(del.id); setDel(null); toast.success('Notification supprimée'); after(); }} />
    </Card>
  );
}

function AlertsPanel() {
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, retry, reload } = useAsync(() => api.listAlerts(), []);
  const [filter, setFilter] = useState('open');
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState('');
  const [noteErr, setNoteErr] = useState('');
  const [busy, setBusy] = useState('');
  const list = data || [];
  const rows = list.filter((a) => filter === 'all' || a.status === filter);
  const current = sel && list.find((a) => a.id === sel.id);
  const close = () => { setSel(null); setNote(''); setNoteErr(''); };

  const handle = async () => {
    setBusy('handle');
    try { await api.updateAlert(current.id, { status: 'handled', note }); toast.success('Alerte traitée', current.studentName); reload(); close(); }
    catch (e) { setNoteErr(e.fieldErrors?.note || e.message); } finally { setBusy(''); }
  };
  const contact = async () => {
    setBusy('contact');
    try { const r = await api.contactParent(current.id); toast.success('Message envoyé', `Destinataire : ${r.to}`); reload(); }
    catch (e) { toast.error('Envoi impossible', e.message); } finally { setBusy(''); }
  };
  if (error) return <ErrorState onRetry={retry} />;
  return (
    <Card flush>
      <div className="toolbar" style={{ padding: 20 }}>
        <FilterChips value={filter} onChange={setFilter} options={[{ value: 'open', label: 'Ouvertes', count: list.filter((a) => a.status === 'open').length }, { value: 'handled', label: 'Traitées', count: list.filter((a) => a.status === 'handled').length }, { value: 'all', label: 'Toutes' }]} />
        <Button variant="ghost" size="sm" icon={SettingsIcon} style={{ marginLeft: 'auto' }} onClick={() => navigate(adminPath('/settings'))}>Régler le seuil d'alerte</Button>
      </div>
      {loading ? <div style={{ padding: 20 }}><Skeleton height={260} /></div> : rows.length === 0 ? <EmptyState title="Aucune alerte" text="Aucune alerte ne correspond à ce filtre." /> : (
        <div className="stack stack--sm" style={{ padding: '0 20px 20px' }}>
          {rows.map((a, i) => (
            <Motion.button key={a.id} className="list-row" onClick={() => { setSel(a); setNote(a.note || ''); }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.3) }}>
              <span className={`list-row__icon list-row__icon--${a.kind === 'repeated' ? 'error' : 'warning'}`}><TriangleAlert size={19} /></span>
              <span className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
                <span className="fw-700" style={{ display: 'block' }}>{a.kind === 'repeated' ? 'Absences répétées' : 'Absence signalée'}</span>
                <span className="text-sm text-muted truncate" style={{ display: 'block' }}>{a.studentName} ({a.className}){a.kind === 'repeated' ? ` - ${a.count} absences sur ${a.periodDays} jours (seuil : ${a.threshold})` : ''}</span>
              </span>
              <span className="text-xs text-muted notif-row__time">{formatRelative(a.createdAt)}</span>
              <Badge tone={a.status === 'open' ? 'error' : 'success'}>{a.status === 'open' ? 'Ouverte' : 'Traitée'}</Badge>
            </Motion.button>
          ))}
        </div>
      )}
      <Modal open={Boolean(current)} onClose={close} size="md" title="Détails de l'alerte" subtitle={current ? (current.kind === 'repeated' ? 'Absences répétées' : 'Absence signalée') : ''}
        footer={current && (current.status === 'open'
          ? <><Button variant="secondary" icon={Send} loading={busy === 'contact'} onClick={contact}>Contacter le parent</Button><Button loading={busy === 'handle'} icon={CheckCheck} onClick={handle}>Marquer comme traitée</Button></>
          : <><Button variant="secondary" onClick={async () => { await api.updateAlert(current.id, { status: 'open', note: current.note }); toast.info('Alerte rouverte'); reload(); close(); }}>Rouvrir l'alerte</Button><Button onClick={close}>Fermer</Button></>)}>
        {current && (
          <div className="stack">
            <div className="row" style={{ gap: 14 }}><Avatar name={current.studentName} size="lg" /><div className="grow"><h3 style={{ fontSize: 19 }}>{current.studentName}</h3><p className="text-sm text-muted">{current.className} - {current.matricule}</p></div><Badge tone={current.status === 'open' ? 'error' : 'success'}>{current.status === 'open' ? 'Ouverte' : 'Traitée'}</Badge></div>
            <DetailList items={[['Absences', current.kind === 'repeated' ? `${current.count} sur ${current.periodDays} jours` : 'Absence du jour'], ['Seuil configuré', `${current.threshold} absences`], ['Déclenchée', formatDateTime(current.createdAt)], current.lastContactAt && ['Dernier contact parent', formatDateTime(current.lastContactAt)]]} />
            {current.parent && <div className="info-box stack stack--sm"><strong>{current.parent.name} <span className="text-muted fw-600">({current.parent.relation})</span></strong>
              <span className="row text-sm" style={{ gap: 8 }}><Phone size={15} />{current.parent.phone}</span><span className="row text-sm" style={{ gap: 8 }}><Mail size={15} />{current.parent.email}</span></div>}
            {current.status === 'open' ? <Textarea label="Note de suivi" placeholder="Ex. Parent appelé, rendez-vous fixé jeudi." value={note} onChange={(e) => { setNote(e.target.value); setNoteErr(''); }} error={noteErr} hint="Obligatoire pour marquer l'alerte comme traitée." />
              : <div className="info-box info-box--success"><strong>Note de suivi</strong><p className="text-sm" style={{ marginTop: 6 }}>{current.note || '-'}</p></div>}
          </div>
        )}
      </Modal>
    </Card>
  );
}

export default function Notifications() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'alerts' ? 'alerts' : 'notifications';
  return (
    <>
      <PageHeader title="Notifications et alertes" subtitle="Restez informé en temps réel de la vie de l'établissement." />
      <Tabs value={tab} onChange={(v) => setParams(v === 'alerts' ? { tab: 'alerts' } : {})} tabs={[{ value: 'notifications', label: 'Notifications', icon: Bell }, { value: 'alerts', label: 'Alertes d\'absences', icon: TriangleAlert }]} />
      <div style={{ marginTop: 22 }}>{tab === 'alerts' ? <AlertsPanel /> : <NotificationsPanel />}</div>
    </>
  );
}
