import { useState } from 'react';
import { BellRing, Building2, CalendarRange, ClipboardCheck, Database, Moon, Palette, Plug, RotateCcw, ShieldCheck, Sun, Users } from 'lucide-react';
import { Avatar, Badge, Button, Card, ConfirmDialog, ErrorState, Input, PageHeader, Select, Skeleton, Switch, Tabs, Textarea } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/hooks';
import { useTheme } from '../../context/hooks';
import { settings as api } from '../../services';

const THEMES = [['light', 'Mode clair', Sun], ['dark', 'Mode sombre', Moon]];

function SettingRow({ icon, title, text, children }) {
  const Icon = icon;
  return (
    <div className="setting-row">
      <span className="list-row__icon"><Icon size={19} /></span>
      <div className="grow"><div className="fw-700">{title}</div><div className="text-sm text-muted">{text}</div></div>
      {children}
    </div>
  );
}

function SchoolSection({ school, reload }) {
  const toast = useToast();
  const form = useForm(school);
  const save = form.submit(api.saveSchool, { onSuccess: () => { toast.success('Établissement mis à jour'); reload(); } });
  return (
    <Card title="Informations de l'établissement" subtitle="Ces informations apparaissent sur les rapports PDF.">
      <form className="form-grid" onSubmit={save} noValidate>
        {form.formError && <div className="info-box info-box--error span-2" role="alert">{form.formError}</div>}
        <Input label="Nom de l'établissement" required className="span-2" {...form.bind('name')} />
        <Textarea label="Devise" className="span-2" style={{ minHeight: 64 }} {...form.bind('motto')} />
        <Input label="Adresse" className="span-2" {...form.bind('address')} />
        <Input label="Téléphone" {...form.bind('phone')} />
        <Input label="Adresse e-mail" required type="email" {...form.bind('email')} />
        <Input label="Site web" className="span-2" {...form.bind('website')} />
        <div className="span-2 row" style={{ justifyContent: 'flex-end' }}><Button type="submit" loading={form.submitting}>Enregistrer</Button></div>
      </form>
    </Card>
  );
}

function YearSection({ year, reload }) {
  const toast = useToast();
  const form = useForm(year);
  const save = form.submit(api.saveAcademicYear, { onSuccess: () => { toast.success('Année académique mise à jour'); reload(); } });
  return (
    <Card title="Année académique" subtitle="Période scolaire utilisée pour les emplois du temps et les rapports.">
      <form className="form-grid" onSubmit={save} noValidate>
        {form.formError && <div className="info-box info-box--error span-2" role="alert">{form.formError}</div>}
        <Input label="Libellé" required className="span-2" placeholder="2026-2027" {...form.bind('label')} />
        <Input label="Début" required type="date" {...form.bind('startDate')} />
        <Input label="Fin" required type="date" {...form.bind('endDate')} />
        <div className="span-2"><h4 style={{ margin: '4px 0 10px' }}>Périodes</h4>
          <div className="grid grid-2">{year.periods.map((p) => <div key={p.id} className="info-box"><strong>{p.label}</strong><div className="text-sm text-muted">Du {p.start.split('-').reverse().join('/')} au {p.end.split('-').reverse().join('/')}</div></div>)}</div></div>
        <div className="span-2 row" style={{ justifyContent: 'flex-end' }}><Button type="submit" loading={form.submitting}>Enregistrer</Button></div>
      </form>
    </Card>
  );
}

function AttendanceSection({ value, reload }) {
  const toast = useToast();
  const form = useForm(value);
  const save = form.submit((v) => api.saveSection('attendance', v), { onSuccess: () => { toast.success('Règles de présence enregistrées', "Les nouveaux seuils s'appliqueront aux prochaines alertes."); reload(); } });
  return (
    <Card title="Règles de présence" subtitle="Seuils d'alerte et règles de correction.">
      <form className="form-grid" onSubmit={save} noValidate>
        {form.formError && <div className="info-box info-box--error span-2" role="alert">{form.formError}</div>}
        <Input label="Seuil d'absences répétées" type="number" min="2" max="15" hint="Nombre d'absences déclenchant une alerte." {...form.bind('repeatedThreshold')} />
        <Input label="Période d'analyse (jours)" type="number" min="7" max="180" {...form.bind('repeatedPeriodDays')} />
        <Input label="Tolérance de retard (minutes)" type="number" min="0" max="60" hint="Au-delà, l'élève est marqué en retard." {...form.bind('lateToleranceMinutes')} />
        <Input label="Délai de correction (heures)" type="number" min="1" max="168" hint="Durée pendant laquelle un enseignant peut modifier un appel." {...form.bind('correctionWindowHours')} />
        <div className="span-2 stack stack--sm">
          <SettingRow icon={ClipboardCheck} title="Marquage par code QR" text="Permet aux élèves de signaler leur présence en scannant un code."><Switch label="Marquage par code QR" checked={form.values.qrEnabled} onChange={(v) => form.set('qrEnabled', v)} /></SettingRow>
          <SettingRow icon={Users} title="Correction par les enseignants" text="Autorise les enseignants à corriger un appel dans le délai ci-dessus."><Switch label="Correction par les enseignants" checked={form.values.teacherCorrection} onChange={(v) => form.set('teacherCorrection', v)} /></SettingRow>
        </div>
        <div className="span-2 row" style={{ justifyContent: 'flex-end' }}><Button type="submit" loading={form.submitting}>Enregistrer</Button></div>
      </form>
    </Card>
  );
}

function NotificationsSection({ value, reload }) {
  const toast = useToast();
  const [v, setV] = useState(value);
  const toggle = async (k, val) => {
    const next = { ...v, [k]: val }; setV(next);
    await api.saveSection('notifications', next); toast.success('Préférence enregistrée'); reload();
  };
  const rows = [
    ['parentEmail', 'Notifier les parents par e-mail', "Envoi d'un e-mail à chaque absence ou retard."],
    ['parentSms', 'Notifier les parents par SMS', 'Option payante, désactivée par défaut.'],
    ['inApp', 'Notifications dans la plateforme', "Affichage dans la cloche et la page Notifications."],
    ['alertAdmins', 'Alerter les administrateurs', "En cas d'absences répétées ou de nouvelle demande."],
    ['dailyDigest', 'Récapitulatif quotidien', 'Résumé des présences envoyé chaque soir.'],
  ];
  return (
    <Card title="Préférences de notification" subtitle="Choisissez comment les parents et l'équipe sont informés.">
      <div className="stack stack--sm">{rows.map(([k, t, d]) => <SettingRow key={k} icon={BellRing} title={t} text={d}><Switch label={t} checked={Boolean(v[k])} onChange={(val) => toggle(k, val)} /></SettingRow>)}</div>
    </Card>
  );
}

function AppearanceSection({ security, reload }) {
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const [sec, setSec] = useState(security);
  const save = async (next) => { setSec(next); await api.saveSection('security', next); toast.success('Paramètre de sécurité enregistré'); reload(); };
  return (
    <div className="stack">
      <Card title="Apparence" subtitle="Choisir le mode d'affichage de l'interface.">
        <div className="grid grid-2" style={{ maxWidth: 560 }}>
          {THEMES.map((entry) => {
            const [id, label, Icon] = entry;
            return (
              <button key={id} className={`theme-card ${theme === id ? 'is-active' : ''}`} onClick={() => setTheme(id)} aria-pressed={theme === id}>
                <span className={`theme-card__preview theme-card__preview--${id}`}><i /><i /><i /></span>
                <span className="row" style={{ gap: 8 }}><Icon size={17} />{label}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <Card title="Sécurité" subtitle="Protection du compte administrateur.">
        <div className="stack stack--sm">
          <SettingRow icon={ShieldCheck} title="Authentification à deux facteurs" text="Demander un code supplémentaire à la connexion."><Switch label="Authentification à deux facteurs" checked={sec.twoFactor} onChange={(v) => save({ ...sec, twoFactor: v })} /></SettingRow>
          <SettingRow icon={CalendarRange} title="Expiration de session" text="Déconnexion automatique après inactivité.">
            <Select aria-label="Expiration de session" value={String(sec.sessionTimeoutMin)} onChange={(e) => save({ ...sec, sessionTimeoutMin: Number(e.target.value) })} options={[15, 30, 60, 120].map((m) => ({ value: String(m), label: `${m} minutes` }))} style={{ width: 150 }} />
          </SettingRow>
        </div>
      </Card>
    </div>
  );
}

function AccessSection() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => api.listStaff(), []);
  const toggle = async (a) => { try { await api.toggleStaff(a.id); toast.success(a.active ? 'Compte désactivé' : 'Compte activé', a.name); reload(); } catch (e) { toast.error('Action impossible', e.message); } };
  return (
    <Card title="Accès des utilisateurs" subtitle="Comptes du personnel autorisés à se connecter à la plateforme.">
      {loading ? <Skeleton height={240} /> : (
        <div className="stack stack--sm">
          {data.map((a) => (
            <div key={a.id} className="setting-row">
              <Avatar name={a.name} /><div className="grow"><div className="fw-700">{a.name}</div><div className="text-sm text-muted">{a.email}</div></div>
              <Badge tone={a.role === 'Administrateur' ? 'info' : 'neutral'} dot={false}>{a.role}</Badge>
              <Switch label={`Accès de ${a.name}`} checked={a.active} onChange={() => toggle(a)} />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function DataSection() {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="stack">
      <Card title="Intégration" subtitle="Connexion au backend partagé de Horizon Présence.">
        <div className="stack stack--sm">
          <SettingRow icon={Plug} title="Mode de données" text="Les données sont enregistrées par l'API Laravel (base de données de l'établissement)."><Badge tone="success">API connectée</Badge></SettingRow>
          <SettingRow icon={Database} title="URL de l'API" text={import.meta.env.VITE_API_URL || '/api (même domaine, proxy Vite vers http://127.0.0.1:8000 en développement)'}><Badge tone="neutral" dot={false}>VITE_API_URL</Badge></SettingRow>
        </div>
      </Card>
      <Card title="Données de démonstration" subtitle="Recréer la base de données à partir du jeu de démonstration du serveur.">
        <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirm(true)}>Réinitialiser les données de démonstration</Button>
      </Card>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} loading={busy} title="Réinitialiser les données ?" confirmLabel="Réinitialiser" tone="primary" icon={RotateCcw}
        message="Toutes les données enregistrées sur le serveur (élèves, cours, présences, demandes...) seront effacées et le jeu de démonstration d'origine sera restauré. Vous devrez vous reconnecter."
        onConfirm={async () => { setBusy(true); try { await api.resetDemoData(); toast.success('Données réinitialisées', 'Reconnectez-vous.'); setTimeout(() => window.location.reload(), 900); } catch (e) { setBusy(false); toast.error('Réinitialisation impossible', e.message); } }} />
    </div>
  );
}

export default function Settings() {
  const [tab, setTab] = useState('school');
  const { data, loading, error, retry, reload } = useAsync(() => api.getSettings(), []);
  return (
    <>
      <PageHeader title="Paramètres" subtitle="Personnalisez votre expérience et configurez la plateforme." />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'school', label: 'Établissement', icon: Building2 }, { value: 'year', label: 'Année académique', icon: CalendarRange }, { value: 'attendance', label: 'Présence', icon: ClipboardCheck },
        { value: 'notifications', label: 'Notifications', icon: BellRing }, { value: 'appearance', label: 'Apparence et sécurité', icon: Palette }, { value: 'access', label: 'Utilisateurs', icon: Users }, { value: 'data', label: 'Intégration', icon: Plug }]} />
      <div style={{ marginTop: 22, maxWidth: 920 }}>
        {error ? <ErrorState onRetry={retry} /> : loading || !data ? <Skeleton height={320} style={{ borderRadius: 18 }} /> : (
          <>
            {tab === 'school' && <SchoolSection school={data.school} reload={reload} />}
            {tab === 'year' && <YearSection year={data.academicYear} reload={reload} />}
            {tab === 'attendance' && <AttendanceSection value={data.settings.attendance} reload={reload} />}
            {tab === 'notifications' && <NotificationsSection value={data.settings.notifications} reload={reload} />}
            {tab === 'appearance' && <AppearanceSection security={data.settings.security} reload={reload} />}
            {tab === 'access' && <AccessSection />}
            {tab === 'data' && <DataSection />}
          </>
        )}
      </div>
    </>
  );
}
