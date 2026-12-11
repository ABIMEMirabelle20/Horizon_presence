import { useRef, useState } from 'react';
import { Camera, KeyRound, Mail, Pencil, Phone, Shield, Trash2, User } from 'lucide-react';
import { Avatar, Badge, Button, Card, DetailList, Input, PageHeader } from '../../components/ui';
import { useAuth } from '../../context/hooks';
import { useToast } from '../../context/hooks';
import { useForm } from '../../hooks/useForm';
import { changePassword } from '../../services/authService';
import { formatDate, formatDateTime } from '../../utils/format';

function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
  if (/\d/.test(pw)) s += 1;
  if (/[^A-Za-z0-9]/.test(pw)) s += 1;
  return s;
}
const LEVELS = [['Très faible', 'var(--error)'], ['Faible', 'var(--error)'], ['Moyen', 'var(--warning)'], ['Bon', 'var(--blue-horizon)'], ['Excellent', 'var(--success)']];

export default function Profile() {
  const { user, updateUser, changePassword: hostChangePassword } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const form = useForm({ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone || '' });
  const pw = useForm({ current: '', next: '', confirm: '' });
  const level = strength(pw.values.next);
  const fullName = `${user.firstName} ${user.lastName}`;

  const save = form.submit((v) => updateUser(v), { onSuccess: () => { toast.success('Profil mis à jour', 'Vos informations ont été enregistrées.'); setEditing(false); } });
  const cancel = () => { form.reset({ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone || '' }); setEditing(false); };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast.error('Format non pris en charge', 'Choisir une image PNG, JPG ou WebP.');
    if (file.size > 1.5 * 1024 * 1024) return toast.error('Image trop volumineuse', 'La taille maximale est de 1,5 Mo.');
    const reader = new FileReader();
    reader.onload = async () => { await updateUser({ ...form.values, avatar: reader.result }); toast.success('Photo de profil mise à jour'); };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const submitPw = pw.submit(async (v) => {
    const errs = {};
    if (!v.current) errs.current = 'Saisir le mot de passe actuel.';
    if (v.next.length < 8) errs.next = 'Le nouveau mot de passe contient au moins 8 caractères.';
    else if (strength(v.next) < 3) errs.next = 'Ajouter des majuscules, des chiffres ou des symboles.';
    if (v.confirm !== v.next) errs.confirm = 'La confirmation ne correspond pas.';
    if (Object.keys(errs).length) { const e = new Error('Veuillez corriger les champs indiqués.'); e.fieldErrors = errs; throw e; }
    return (hostChangePassword || changePassword)({ current: v.current, next: v.next });
  }, { onSuccess: () => { toast.success('Mot de passe modifié', 'Utilisez-le lors de votre prochaine connexion.'); pw.reset({ current: '', next: '', confirm: '' }); } });

  return (
    <>
      <PageHeader title="Mon profil" subtitle="Gérez vos informations personnelles et la sécurité de votre compte." />
      <div className="grid grid-main">
        <div className="stack">
          <Card title="Informations personnelles" actions={!editing && <Button variant="soft" size="sm" icon={Pencil} onClick={() => setEditing(true)}>Modifier</Button>}>
            <div className="profile-head">
              <div className="profile-avatar">
                <Avatar name={fullName} src={user.avatar} size="xl" />
                <button className="profile-avatar__btn" onClick={() => fileRef.current?.click()} aria-label="Changer la photo de profil"><Camera size={16} /></button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onFile} />
              </div>
              <div>
                <h2 style={{ fontSize: 24 }}>{fullName}</h2>
                <p className="text-muted" style={{ margin: '4px 0 10px' }}>{user.email}</p>
                <div className="row row--wrap" style={{ gap: 8 }}>
                  <Badge tone="info">{user.roleLabel}</Badge>
                  {user.avatar && <Button variant="ghost" size="sm" icon={Trash2} onClick={async () => { await updateUser({ ...form.values, avatar: null }); toast.info('Photo supprimée'); }}>Retirer la photo</Button>}
                </div>
              </div>
            </div>
            <form className="form-grid" style={{ marginTop: 24 }} onSubmit={save} noValidate>
              {form.formError && <div className="info-box info-box--error span-2" role="alert">{form.formError}</div>}
              <Input label="Prénom" icon={User} disabled={!editing} {...form.bind('firstName')} />
              <Input label="Nom" icon={User} disabled={!editing} {...form.bind('lastName')} />
              <Input label="Adresse e-mail" type="email" icon={Mail} disabled={!editing} {...form.bind('email')} />
              <Input label="Téléphone" icon={Phone} disabled={!editing} {...form.bind('phone')} />
              {editing && <div className="span-2 row" style={{ justifyContent: 'flex-end', gap: 12 }}><Button variant="secondary" onClick={cancel}>Annuler</Button><Button type="submit" loading={form.submitting}>Enregistrer les modifications</Button></div>}
            </form>
          </Card>

          <Card title="Changer le mot de passe" subtitle="Choisir un mot de passe unique d'au moins 8 caractères.">
            <form className="stack" onSubmit={submitPw} noValidate style={{ maxWidth: 520 }}>
              {pw.formError && <div className="info-box info-box--error" role="alert">{pw.formError}</div>}
              <Input label="Mot de passe actuel" type="password" icon={KeyRound} autoComplete="current-password" {...pw.bind('current')} />
              <div>
                <Input label="Nouveau mot de passe" type="password" icon={KeyRound} autoComplete="new-password" {...pw.bind('next')} />
                {pw.values.next && (
                  <div style={{ marginTop: 10 }}>
                    <div className="strength">{[0, 1, 2, 3].map((i) => <span key={i} style={{ background: i < level ? LEVELS[level][1] : 'var(--border)' }} />)}</div>
                    <span className="text-xs text-muted">Robustesse : <strong style={{ color: LEVELS[level][1] }}>{LEVELS[level][0]}</strong></span>
                  </div>
                )}
              </div>
              <Input label="Confirmer le nouveau mot de passe" type="password" icon={KeyRound} autoComplete="new-password" {...pw.bind('confirm')} />
              <div><Button type="submit" loading={pw.submitting}>Mettre à jour le mot de passe</Button></div>
            </form>
          </Card>
        </div>

        <Card title="Informations du compte" subtitle="Données de gestion non modifiables">
          <DetailList items={[['Identifiant', user.id], ['Rôle', user.roleLabel], ['Compte créé le', formatDate(user.createdAt)], ['Dernière connexion', formatDateTime(user.lastLogin)]]} />
          <hr className="divider" style={{ margin: '20px 0' }} />
          <div className="info-box row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <Shield size={20} style={{ flex: 'none', marginTop: 2 }} />
            <div className="text-sm"><strong>Authentification partagée</strong><p className="text-muted" style={{ marginTop: 4 }}>Ce compte utilise le système de connexion commun aux quatre espaces (administrateur, enseignant, parent, élève). Il est géré par l'API Laravel (jeton Sanctum).</p></div>
          </div>
        </Card>
      </div>
    </>
  );
}
