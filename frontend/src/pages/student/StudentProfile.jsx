import { useState } from 'react'
import { useAuth } from '../../context/auth'

export default function StudentProfile() {
  const { user, updateUser, changePassword } = useAuth()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ email: user?.email || '', phone: user?.phone || '' })
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [msg, setMsg] = useState(null)
  const [pwMsg, setPwMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  const handleProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      await updateUser(form)
      setMsg('Profil mis à jour.')
      setEditing(false)
    } catch (err) {
      setMsg(err.response?.data?.message || 'Erreur.')
    } finally {
      setSaving(false)
    }
  }

  const handlePassword = async (e) => {
    e.preventDefault()
    if (pwForm.next !== pwForm.confirm) { setPwMsg('Les mots de passe ne correspondent pas.'); return }
    setSaving(true)
    setPwMsg(null)
    try {
      await changePassword({ current: pwForm.current, next: pwForm.next })
      setPwMsg('Mot de passe modifié.')
      setPwForm({ current: '', next: '', confirm: '' })
    } catch (err) {
      setPwMsg(err.response?.data?.message || 'Erreur.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="hp-page">
      <div className="hp-page-header">
        <h1>Mon profil</h1>
      </div>

      <div className="hp-grid-2">
        <div className="hp-card">
          <h2 className="hp-card-title">Informations</h2>
          <div className="hp-profile-info">
            <div className="hp-profile-row"><span className="hp-profile-label">Nom</span><span>{user?.name}</span></div>
            <div className="hp-profile-row"><span className="hp-profile-label">Rôle</span><span>{user?.roleLabel}</span></div>
            <div className="hp-profile-row"><span className="hp-profile-label">Email</span><span>{user?.email}</span></div>
            <div className="hp-profile-row"><span className="hp-profile-label">Téléphone</span><span>{user?.phone || '—'}</span></div>
            {user?.eleve?.classe && (
              <div className="hp-profile-row"><span className="hp-profile-label">Classe</span><span>{user.eleve.classe.nom}</span></div>
            )}
          </div>
          {!editing && <button className="hp-btn hp-btn--secondary" onClick={() => setEditing(true)}>Modifier</button>}
          {editing && (
            <form onSubmit={handleProfile} className="hp-form">
              {msg && <div className="hp-form-msg">{msg}</div>}
              <label className="hp-label">Email<input type="email" className="hp-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></label>
              <label className="hp-label">Téléphone<input type="tel" className="hp-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></label>
              <div className="hp-form-actions">
                <button type="submit" className="hp-btn hp-btn--primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</button>
                <button type="button" className="hp-btn hp-btn--secondary" onClick={() => setEditing(false)}>Annuler</button>
              </div>
            </form>
          )}
        </div>

        <div className="hp-card">
          <h2 className="hp-card-title">Changer le mot de passe</h2>
          <form onSubmit={handlePassword} className="hp-form">
            {pwMsg && <div className="hp-form-msg">{pwMsg}</div>}
            <label className="hp-label">Mot de passe actuel<input type="password" className="hp-input" value={pwForm.current} onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))} required /></label>
            <label className="hp-label">Nouveau mot de passe<input type="password" className="hp-input" value={pwForm.next} onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))} required minLength={6} /></label>
            <label className="hp-label">Confirmer<input type="password" className="hp-input" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required /></label>
            <button type="submit" className="hp-btn hp-btn--primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Modifier'}</button>
          </form>
        </div>
      </div>
    </div>
  )
}
