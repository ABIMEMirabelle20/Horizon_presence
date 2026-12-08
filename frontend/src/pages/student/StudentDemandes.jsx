import { useEffect, useState } from 'react'
import { useAuth } from '../../context/auth'
import api from '../../services/api'
import AbsenceSelect from '../../components/AbsenceSelect'

const STATUT_BADGE = {
  en_attente: 'hp-badge--retard',
  acceptee: 'hp-badge--present',
  refusee: 'hp-badge--absent',
}
const STATUT_LABEL = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }

export default function StudentDemandes() {
  const { user } = useAuth()
  const eleveId = user?.eleve?.id
  const [tab, setTab] = useState('permissions')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ date_debut: '', date_fin: '', motif: '' })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const [showReqForm, setShowReqForm] = useState(false)
  const [reqForm, setReqForm] = useState({ presence_id: '', objet: '', message: '' })
  const [reqError, setReqError] = useState(null)

  const load = () => {
    if (!eleveId) return
    setLoading(true)
    api.get(`/eleves/${eleveId}/demandes`)
      .then(r => setData(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
      .finally(() => setLoading(false))
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement de données déclenché par l'effet
  useEffect(load, [eleveId])

  const submitRequete = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setReqError(null)
    try {
      await api.post('/requetes', { ...reqForm, presence_id: Number(reqForm.presence_id) })
      setShowReqForm(false)
      setReqForm({ presence_id: '', objet: '', message: '' })
      load()
    } catch (err) {
      setReqError(err.response?.data?.message || 'Erreur lors de la soumission.')
    } finally {
      setSubmitting(false)
    }
  }

  const submitPermission = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFormError(null)
    try {
      await api.post('/demandes-permission', form)
      setShowForm(false)
      setForm({ date_debut: '', date_fin: '', motif: '' })
      load()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Erreur lors de la soumission.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!eleveId) return <div className="hp-error">Profil élève introuvable.</div>
  if (loading) return <div className="hp-loading">Chargement...</div>
  if (error) return <div className="hp-error">{error}</div>

  const { permissions, requetes } = data || {}

  return (
    <div className="hp-page">
      <div className="hp-page-header">
        <h1>Mes demandes</h1>
      </div>

      <div className="hp-tabs">
        <button className={`hp-tab ${tab === 'permissions' ? 'hp-tab--active' : ''}`} onClick={() => setTab('permissions')}>
          Permissions ({permissions?.length || 0})
        </button>
        <button className={`hp-tab ${tab === 'requetes' ? 'hp-tab--active' : ''}`} onClick={() => setTab('requetes')}>
          Requêtes ({requetes?.length || 0})
        </button>
      </div>

      {tab === 'permissions' && (
        <div className="hp-card">
          <div className="hp-card-header">
            <h2 className="hp-card-title">Demandes de permission</h2>
            <button className="hp-btn hp-btn--primary" onClick={() => setShowForm(!showForm)}>
              {showForm ? 'Annuler' : 'Nouvelle demande'}
            </button>
          </div>

          {showForm && (
            <form onSubmit={submitPermission} className="hp-form">
              {formError && <div className="hp-form-error">{formError}</div>}
              <div className="hp-form-row">
                <label className="hp-label">
                  Date début
                  <input type="date" className="hp-input" value={form.date_debut} onChange={e => setForm(f => ({ ...f, date_debut: e.target.value }))} required />
                </label>
                <label className="hp-label">
                  Date fin
                  <input type="date" className="hp-input" value={form.date_fin} onChange={e => setForm(f => ({ ...f, date_fin: e.target.value }))} required />
                </label>
              </div>
              <label className="hp-label">
                Motif
                <textarea className="hp-textarea" value={form.motif} onChange={e => setForm(f => ({ ...f, motif: e.target.value }))} required minLength={5} rows={3} />
              </label>
              <button type="submit" className="hp-btn hp-btn--primary" disabled={submitting}>
                {submitting ? 'Envoi...' : 'Soumettre'}
              </button>
            </form>
          )}

          {permissions?.length === 0 && <p className="hp-empty-text">Aucune demande de permission.</p>}
          {permissions?.length > 0 && (
            <table className="hp-table">
              <thead>
                <tr><th>Date début</th><th>Date fin</th><th>Motif</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {permissions.map(p => (
                  <tr key={p.id}>
                    <td>{new Date(p.date_debut).toLocaleDateString('fr-FR')}</td>
                    <td>{new Date(p.date_fin).toLocaleDateString('fr-FR')}</td>
                    <td>{p.motif}</td>
                    <td><span className={`hp-badge ${STATUT_BADGE[p.statut] || ''}`}>{STATUT_LABEL[p.statut] || p.statut}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'requetes' && (
        <div className="hp-card">
          <div className="hp-flex" style={{ justifyContent: 'space-between' }}>
            <h2 className="hp-card-title">Requêtes de correction</h2>
            <button className="hp-btn hp-btn--primary" onClick={() => setShowReqForm(v => !v)}>{showReqForm ? 'Annuler' : 'Nouvelle requête'}</button>
          </div>
          {showReqForm && (
            <form onSubmit={submitRequete} className="hp-form">
              {reqError && <div className="hp-error"><p>{reqError}</p></div>}
              <label>Absence à contester<AbsenceSelect eleveId={eleveId} value={reqForm.presence_id} onChange={v => setReqForm(f => ({ ...f, presence_id: v }))} /></label>
              <label>Objet<input type="text" value={reqForm.objet} onChange={e => setReqForm(f => ({ ...f, objet: e.target.value }))} required /></label>
              <label>Message<textarea value={reqForm.message} onChange={e => setReqForm(f => ({ ...f, message: e.target.value }))} required rows={3} /></label>
              <button type="submit" className="hp-btn hp-btn--primary" disabled={submitting}>{submitting ? 'Envoi...' : 'Envoyer'}</button>
            </form>
          )}
          {requetes?.length === 0 && <p className="hp-empty-text">Aucune requête.</p>}
          {requetes?.length > 0 && (
            <table className="hp-table">
              <thead>
                <tr><th>Objet</th><th>Matière</th><th>Date séance</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {requetes.map(r => (
                  <tr key={r.id}>
                    <td>{r.objet}</td>
                    <td>{r.presence?.seance?.cours?.matiere?.nom}</td>
                    <td>{r.presence?.seance?.date && new Date(r.presence.seance.date).toLocaleDateString('fr-FR')}</td>
                    <td><span className={`hp-badge ${STATUT_BADGE[r.statut] || ''}`}>{STATUT_LABEL[r.statut] || r.statut}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
