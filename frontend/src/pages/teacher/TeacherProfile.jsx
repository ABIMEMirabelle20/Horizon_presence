import { useState } from 'react'
import { useAuth } from '../../context/auth'

export default function TeacherProfile() {
  const { user, updateUser, changePassword } = useAuth()
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [photo, setPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [pwdMsg, setPwdMsg] = useState('')
  const [pwdSaving, setPwdSaving] = useState(false)

  const handleProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    try {
      await updateUser({ email, phone, photo })
      setMsg('Profil mis à jour.')
      setPhoto(null)
    } catch (err) {
      setMsg(err.response?.data?.message || 'Erreur.')
    } finally {
      setSaving(false)
    }
  }

  const handlePassword = async (e) => {
    e.preventDefault()
    if (newPwd !== confirmPwd) { setPwdMsg('Les mots de passe ne correspondent pas.'); return }
    if (newPwd.length < 6) { setPwdMsg('6 caractères minimum.'); return }
    setPwdSaving(true)
    setPwdMsg('')
    try {
      await changePassword({ current: currentPwd, next: newPwd })
      setPwdMsg('Mot de passe modifié.')
      setCurrentPwd('')
      setNewPwd('')
      setConfirmPwd('')
    } catch (err) {
      setPwdMsg(err.response?.data?.message || 'Erreur.')
    } finally {
      setPwdSaving(false)
    }
  }

  return (
    <>
      <h1 className="hp-page-title">Mon profil</h1>
      <p className="hp-page-subtitle">{user?.name} — {user?.roleLabel}</p>

      <div className="hp-grid-2">
        <div className="hp-panel">
          <h2 className="hp-panel-title" style={{ marginBottom: 16 }}>Informations personnelles</h2>
          <form onSubmit={handleProfile}>
            <div className="hp-form-row">
              <label className="hp-label">E-mail</label>
              <input type="email" className="hp-input" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="hp-form-row">
              <label className="hp-label">Téléphone</label>
              <input type="tel" className="hp-input" value={phone} onChange={e => setPhone(e.target.value)} />
            </div>
            <div className="hp-form-row">
              <label className="hp-label">Photo</label>
              <input type="file" accept="image/*" onChange={e => setPhoto(e.target.files[0])} />
            </div>
            {msg && <p style={{ fontSize: 13, color: msg.includes('Erreur') ? '#C62828' : '#1B8A4A', marginBottom: 12 }}>{msg}</p>}
            <button type="submit" className="hp-btn hp-btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</button>
          </form>
        </div>

        <div className="hp-panel">
          <h2 className="hp-panel-title" style={{ marginBottom: 16 }}>Changer le mot de passe</h2>
          <form onSubmit={handlePassword}>
            <div className="hp-form-row">
              <label className="hp-label">Mot de passe actuel</label>
              <input type="password" className="hp-input" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} />
            </div>
            <div className="hp-form-row">
              <label className="hp-label">Nouveau mot de passe</label>
              <input type="password" className="hp-input" value={newPwd} onChange={e => setNewPwd(e.target.value)} />
            </div>
            <div className="hp-form-row">
              <label className="hp-label">Confirmer</label>
              <input type="password" className="hp-input" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} />
            </div>
            {pwdMsg && <p style={{ fontSize: 13, color: pwdMsg.includes('Erreur') || pwdMsg.includes('correspondent') || pwdMsg.includes('minimum') ? '#C62828' : '#1B8A4A', marginBottom: 12 }}>{pwdMsg}</p>}
            <button type="submit" className="hp-btn hp-btn-primary" disabled={pwdSaving}>{pwdSaving ? 'Modification...' : 'Modifier'}</button>
          </form>
        </div>
      </div>
    </>
  )
}
