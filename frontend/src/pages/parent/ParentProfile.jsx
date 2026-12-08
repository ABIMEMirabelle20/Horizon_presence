import { useState } from 'react'
import { useAuth } from '../../context/auth'

export default function ParentProfile() {
  const { user, updateUser, changePassword } = useAuth()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ email: user?.email || '', phone: user?.phone || '' })
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const [pwMsg, setPwMsg] = useState(null)

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      await updateUser(form)
      setMsg('Profil mis à jour.')
      setEditing(false)
    } catch (err) {
      setMsg(err.response?.data?.message || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  async function handlePassword(e) {
    e.preventDefault()
    if (pwForm.next !== pwForm.confirm) { setPwMsg('Les mots de passe ne correspondent pas.'); return }
    setSaving(true)
    setPwMsg(null)
    try {
      await changePassword({ current: pwForm.current, next: pwForm.next })
      setPwMsg('Mot de passe modifié.')
      setPwForm({ current: '', next: '', confirm: '' })
    } catch (err) {
      setPwMsg(err.response?.data?.message || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="hp-page-header">
        <h1>Mon profil</h1>
      </div>

      <div className="hp-card">
        <div className="hp-profile-header">
          {user?.avatar
            ? <img src={user.avatar} alt="" className="hp-profile-avatar" />
            : <span className="hp-profile-avatar hp-profile-avatar--initials">{(user?.firstName?.[0] || '') + (user?.lastName?.[0] || '')}</span>
          }
          <div>
            <h2>{user?.name}</h2>
            <p>{user?.roleLabel}</p>
          </div>
        </div>

        {!editing ? (
          <div className="hp-profile-info">
            <div><strong>Email :</strong> {user?.email}</div>
            <div><strong>Téléphone :</strong> {user?.phone || '—'}</div>
            <button className="hp-btn hp-btn--primary" onClick={() => setEditing(true)} style={{ marginTop: 12 }}>Modifier</button>
            {msg && <p className="hp-msg">{msg}</p>}
          </div>
        ) : (
          <form onSubmit={handleSave} className="hp-form">
            <label>Email<input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></label>
            <label>Téléphone<input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></label>
            <div className="hp-form-actions">
              <button type="submit" className="hp-btn hp-btn--primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</button>
              <button type="button" className="hp-btn hp-btn--secondary" onClick={() => setEditing(false)}>Annuler</button>
            </div>
            {msg && <p className="hp-msg">{msg}</p>}
          </form>
        )}
      </div>

      <div className="hp-card" style={{ marginTop: 16 }}>
        <h3>Changer le mot de passe</h3>
        <form onSubmit={handlePassword} className="hp-form">
          <label>Mot de passe actuel<input type="password" value={pwForm.current} onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))} required /></label>
          <label>Nouveau mot de passe<input type="password" value={pwForm.next} onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))} required minLength={6} /></label>
          <label>Confirmer<input type="password" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required /></label>
          <button type="submit" className="hp-btn hp-btn--primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Modifier'}</button>
          {pwMsg && <p className="hp-msg">{pwMsg}</p>}
        </form>
      </div>
    </div>
  )
}
