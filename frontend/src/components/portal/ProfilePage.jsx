import { useState } from 'react'
import { Camera, Check, KeyRound, Pencil, Trash2, X } from 'lucide-react'
import { useAuth } from '../../context/auth'
import { Avatar, Badge, Button, Card, DetailList, Input, PageHeader, useToast } from './ui'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values, editable) {
  const e = {}
  for (const f of editable) {
    const v = String(values[f.name] ?? '').trim()
    if (f.required && !v) e[f.name] = 'Ce champ est obligatoire.'
    else if (f.type === 'email' && !EMAIL.test(v)) e[f.name] = 'Adresse e-mail invalide.'
    else if (f.type === 'tel' && v.replace(/\D/g, '').length < 8) e[f.name] = 'Numéro de téléphone invalide.'
  }
  return e
}

/**
 * Page profil commune : identité, photo (2 Mo max), champs modifiables avec validation, informations en lecture seule,
 * changement de mot de passe via l'authentification de l'application (useAuth().changePassword), et blocs spécifiques à l'espace.
 */
export default function ProfilePage({ name, subtitle, badge, profile, onSave, readOnly = [], editable, children }) {
  const { changePassword, updateUser, user } = useAuth()
  const toast = useToast()
  const [edit, setEdit] = useState(false)
  const [values, setValues] = useState(profile)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const photo = user?.avatar || null
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' })
  const [pwdErrors, setPwdErrors] = useState({})
  const [pwdBusy, setPwdBusy] = useState(false)

  const start = () => { setValues(profile); setErrors({}); setEdit(true) }
  const save = async (ev) => {
    ev.preventDefault()
    const e = validate(values, editable)
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await onSave(Object.fromEntries(editable.map((f) => [f.name, String(values[f.name] ?? '').trim()])))
      setEdit(false)
      toast.success('Profil mis à jour', 'Vos informations ont été enregistrées.')
    } catch (err) {
      // erreurs du serveur (ex. e-mail déjà utilisé) : noms de champs de l'API -> champs du formulaire
      const map = { firstName: 'prenom', lastName: 'nom', email: 'email', phone: 'telephone', address: 'adresse' }
      setErrors(Object.fromEntries(Object.entries(err.fieldErrors || {}).map(([k, v]) => [map[k] || k, v])))
      toast.error('Profil non enregistré', err.message)
    } finally { setSaving(false) }
  }
  const setPhoto = async (dataUrl) => {
    try { await updateUser({ avatar: dataUrl }); toast.success(dataUrl ? 'Photo mise à jour' : 'Photo retirée') } catch (err) { toast.error('Photo non enregistrée', err.message) }
  }
  const onPhoto = (ev) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Fichier non valide', 'Choisissez une image (JPG, PNG…).')
    if (file.size > 2 * 1024 * 1024) return toast.error('Photo trop lourde', 'La photo ne doit pas dépasser 2 Mo.')
    const reader = new FileReader()
    reader.onload = () => setPhoto(reader.result)
    reader.readAsDataURL(file)
  }
  const submitPwd = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!pwd.current) e.current = 'Saisissez votre mot de passe actuel.'
    if (pwd.next.length < 8) e.next = '8 caractères minimum.'
    if (pwd.confirm !== pwd.next) e.confirm = 'Les mots de passe ne correspondent pas.'
    setPwdErrors(e)
    if (Object.keys(e).length) return
    setPwdBusy(true)
    try {
      await changePassword({ current: pwd.current, next: pwd.next })
      setPwd({ current: '', next: '', confirm: '' })
      toast.success('Mot de passe modifié', 'Utilisez-le à votre prochaine connexion.')
    } catch (err) {
      setPwdErrors(err.fieldErrors || { current: err.message })
    } finally { setPwdBusy(false) }
  }

  return (
    <>
      <PageHeader title="Mon profil" subtitle="Vos informations personnelles et la sécurité de votre compte." />
      <div className="grid grid-main" style={{ alignItems: 'start' }}>
        <div className="stack">
          <Card>
            <div className="profile-head">
              <div className="profile-avatar">
                <Avatar name={name} src={photo} size="xl" />
                <label className="profile-avatar__btn" title="Changer la photo" aria-label="Changer la photo"><Camera size={15} /><input type="file" accept="image/*" hidden onChange={onPhoto} /></label>
              </div>
              <div className="grow">
                <h2 style={{ fontSize: 22 }}>{name}</h2>
                <p className="text-muted">{subtitle}</p>
                <div className="row row--wrap" style={{ marginTop: 10 }}>
                  {badge && <Badge tone="info" dot={false}>{badge}</Badge>}
                  {photo && <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setPhoto(null)}>Retirer la photo</Button>}
                </div>
              </div>
            </div>
          </Card>

          <Card title="Informations personnelles" actions={!edit && <Button size="sm" variant="secondary" icon={Pencil} onClick={start}>Modifier</Button>}>
            {edit ? (
              <form onSubmit={save} noValidate>
                <div className="form-grid">
                  {editable.map((f) => (
                    <Input key={f.name} label={f.label} type={f.type || 'text'} required={f.required} value={values[f.name] ?? ''} error={errors[f.name]}
                      onChange={(ev) => setValues((v) => ({ ...v, [f.name]: ev.target.value }))} />
                  ))}
                </div>
                <div className="row" style={{ marginTop: 18 }}>
                  <Button type="submit" icon={Check} loading={saving}>Enregistrer</Button>
                  <Button variant="secondary" icon={X} onClick={() => setEdit(false)}>Annuler</Button>
                </div>
              </form>
            ) : (
              <DetailList items={[...editable.map((f) => [f.label, profile[f.name]]), ...readOnly]} />
            )}
          </Card>
          {children}
        </div>

        <Card title="Sécurité" subtitle="Changer le mot de passe">
          <form onSubmit={submitPwd} className="stack" noValidate>
            <Input label="Mot de passe actuel" type="password" autoComplete="current-password" value={pwd.current} error={pwdErrors.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
            <Input label="Nouveau mot de passe" type="password" autoComplete="new-password" value={pwd.next} error={pwdErrors.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
            <Input label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={pwd.confirm} error={pwdErrors.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
            <Button type="submit" icon={KeyRound} loading={pwdBusy}>Changer le mot de passe</Button>
          </form>
        </Card>
      </div>
    </>
  )
}
