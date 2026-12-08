import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import api from '../../services/api'
import AbsenceSelect from '../../components/AbsenceSelect'

const JOURS = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const STATUT_LABEL = { present: 'Présent', absent: 'Absent', retard: 'Retard', excuse: 'Excusé' }
const STATUT_CLASS = { present: 'hp-badge--present', absent: 'hp-badge--absent', retard: 'hp-badge--retard', excuse: 'hp-badge--excuse' }

export default function ParentChildDetail() {
  const { eleveId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('resume')
  const [resume, setResume] = useState(null)
  const [presences, setPresences] = useState(null)
  const [demandes, setDemandes] = useState(null)
  const [timetable, setTimetable] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [presencePage, setPresencePage] = useState(1)
  const [showPermForm, setShowPermForm] = useState(false)
  const [showReqForm, setShowReqForm] = useState(false)
  const [permForm, setPermForm] = useState({ date_debut: '', date_fin: '', motif: '' })
  const [reqForm, setReqForm] = useState({ presence_id: '', objet: '', message: '' })
  const [submitting, setSubmitting] = useState(false)

  const enfant = (user?.tuteur?.eleves || []).find(e => e.id === Number(eleveId))

  useEffect(() => {
    loadResume()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rechargement quand l'élève change
  }, [eleveId])

  useEffect(() => {
    if (tab === 'presences' && !presences) loadPresences(1)
    if (tab === 'demandes' && !demandes) loadDemandes()
    if (tab === 'emploi' && !timetable) loadTimetable()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chargement à l'ouverture de l'onglet
  }, [tab])

  async function loadResume() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.get(`/eleves/${eleveId}/resume`)
      setResume(data)
    } catch (err) {
      setError(err.response?.data?.message || err.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadPresences(page) {
    try {
      const { data } = await api.get(`/eleves/${eleveId}/presences?page=${page}`)
      setPresences(data)
      setPresencePage(page)
    } catch { /* erreur ignorée */ }
  }

  async function loadDemandes() {
    try {
      const { data } = await api.get(`/eleves/${eleveId}/demandes`)
      setDemandes(data)
    } catch { /* erreur ignorée */ }
  }

  async function loadTimetable() {
    try {
      const { data } = await api.get(`/eleves/${eleveId}/emploi-du-temps`)
      setTimetable(data)
    } catch { /* erreur ignorée */ }
  }

  async function submitPermission(e) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/demandes-permission', { ...permForm, eleve_id: Number(eleveId) })
      setShowPermForm(false)
      setPermForm({ date_debut: '', date_fin: '', motif: '' })
      loadDemandes()
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur')
    } finally {
      setSubmitting(false)
    }
  }

  async function submitRequete(e) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/requetes', { ...reqForm, presence_id: Number(reqForm.presence_id) })
      setShowReqForm(false)
      setReqForm({ presence_id: '', objet: '', message: '' })
      loadDemandes()
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="hp-loading">Chargement...</div>
  if (error) return <div className="hp-error">{error}<br /><button className="hp-btn hp-btn--primary" onClick={loadResume}>Réessayer</button></div>

  const stats = resume?.statistiques || {}
  const childName = enfant?.user?.nom_complet || resume?.eleve?.user?.nom_complet || 'Élève'
  const className = enfant?.classe?.nom || resume?.eleve?.classe?.nom || ''

  return (
    <div>
      <div className="hp-page-header">
        <button className="hp-btn hp-btn--secondary" onClick={() => navigate('/parent/enfants')}>← Retour</button>
        <div style={{ marginTop: 12 }}>
          <h1>{childName}</h1>
          <p>{className} — Matricule : {enfant?.matricule || resume?.eleve?.matricule || '—'}</p>
        </div>
      </div>

      <div className="hp-stats-grid">
        <div className="hp-stat-card">
          <div className="hp-stat-value" style={{ color: (stats.taux_presence ?? 100) >= 80 ? '#27AE60' : '#E74C3C' }}>
            {stats.taux_presence != null ? `${stats.taux_presence}%` : '—'}
          </div>
          <div className="hp-stat-label">Taux de présence</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-value">{stats.total || 0}</div>
          <div className="hp-stat-label">Séances</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-value" style={{ color: '#E74C3C' }}>{stats.absences || 0}</div>
          <div className="hp-stat-label">Absences</div>
        </div>
        <div className="hp-stat-card">
          <div className="hp-stat-value" style={{ color: '#F39C12' }}>{stats.retards || 0}</div>
          <div className="hp-stat-label">Retards</div>
        </div>
      </div>

      <div className="hp-tabs">
        {['resume', 'presences', 'demandes', 'emploi'].map(t => (
          <button key={t} className={`hp-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {{ resume: 'Résumé', presences: 'Présences', demandes: 'Demandes', emploi: 'Emploi du temps' }[t]}
          </button>
        ))}
      </div>

      {tab === 'resume' && <ResumeTab resume={resume} />}
      {tab === 'presences' && (
        <PresencesTab
          presences={presences}
          page={presencePage}
          onPageChange={loadPresences}
        />
      )}
      {tab === 'demandes' && (
        <DemandesTab
          eleveId={eleveId}
          demandes={demandes}
          showPermForm={showPermForm}
          setShowPermForm={setShowPermForm}
          permForm={permForm}
          setPermForm={setPermForm}
          submitPermission={submitPermission}
          showReqForm={showReqForm}
          setShowReqForm={setShowReqForm}
          reqForm={reqForm}
          setReqForm={setReqForm}
          submitRequete={submitRequete}
          submitting={submitting}
          presences={presences}
          loadPresences={() => { if (!presences) loadPresences(1) }}
        />
      )}
      {tab === 'emploi' && <TimetableTab timetable={timetable} />}
    </div>
  )
}

function ResumeTab({ resume }) {
  if (!resume) return null
  const { cours_du_jour = [], derniers_ecarts = [] } = resume

  return (
    <div className="hp-tab-content">
      <div className="hp-card">
        <h3>Cours du jour</h3>
        {cours_du_jour.length === 0 ? (
          <p className="hp-empty-inline">Aucun cours aujourd'hui</p>
        ) : (
          <div className="hp-list">
            {cours_du_jour.map((c, i) => (
              <div key={i} className="hp-list-item">
                <strong>{c.cours?.matiere?.nom}</strong>
                <span>{c.heure_debut} – {c.heure_fin}</span>
                <span>{c.cours?.enseignant?.user?.nom_complet}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="hp-card" style={{ marginTop: 16 }}>
        <h3>Derniers écarts</h3>
        {derniers_ecarts.length === 0 ? (
          <p className="hp-empty-inline">Aucun écart récent</p>
        ) : (
          <table className="hp-table">
            <thead>
              <tr><th>Date</th><th>Matière</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {derniers_ecarts.map(p => (
                <tr key={p.id}>
                  <td>{new Date(p.seance?.date).toLocaleDateString('fr-FR')}</td>
                  <td>{p.seance?.cours?.matiere?.nom}</td>
                  <td><span className={`hp-badge ${STATUT_CLASS[p.statut] || ''}`}>{STATUT_LABEL[p.statut] || p.statut}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function PresencesTab({ presences, onPageChange }) {
  if (!presences) return <div className="hp-loading">Chargement...</div>
  const { data = [], current_page, last_page } = presences.presences || {}

  return (
    <div className="hp-tab-content">
      <table className="hp-table">
        <thead>
          <tr><th>Date</th><th>Matière</th><th>Heure</th><th>Statut</th></tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr><td colSpan={4} className="hp-empty-inline">Aucune présence enregistrée</td></tr>
          ) : data.map(p => (
            <tr key={p.id}>
              <td>{new Date(p.seance?.date).toLocaleDateString('fr-FR')}</td>
              <td>{p.seance?.cours?.matiere?.nom}</td>
              <td>{p.seance?.heure_debut} – {p.seance?.heure_fin}</td>
              <td><span className={`hp-badge ${STATUT_CLASS[p.statut] || ''}`}>{STATUT_LABEL[p.statut] || p.statut}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {last_page > 1 && (
        <div className="hp-pagination">
          <button className="hp-btn hp-btn--secondary" disabled={current_page <= 1} onClick={() => onPageChange(current_page - 1)}>Précédent</button>
          <span>Page {current_page} / {last_page}</span>
          <button className="hp-btn hp-btn--secondary" disabled={current_page >= last_page} onClick={() => onPageChange(current_page + 1)}>Suivant</button>
        </div>
      )}
    </div>
  )
}

function DemandesTab({ eleveId, demandes, showPermForm, setShowPermForm, permForm, setPermForm, submitPermission, showReqForm, setShowReqForm, reqForm, setReqForm, submitRequete, submitting }) {
  if (!demandes) return <div className="hp-loading">Chargement...</div>
  const { permissions = [], requetes = [] } = demandes
  const permStatutClass = { en_attente: 'hp-badge--retard', acceptee: 'hp-badge--present', refusee: 'hp-badge--absent' }
  const permStatutLabel = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }

  return (
    <div className="hp-tab-content">
      <div className="hp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3>Demandes de permission</h3>
          <button className="hp-btn hp-btn--primary" onClick={() => setShowPermForm(!showPermForm)}>
            {showPermForm ? 'Annuler' : '+ Nouvelle demande'}
          </button>
        </div>

        {showPermForm && (
          <form onSubmit={submitPermission} className="hp-form">
            <div className="hp-form-row">
              <label>Date début<input type="date" value={permForm.date_debut} onChange={e => setPermForm(f => ({ ...f, date_debut: e.target.value }))} required /></label>
              <label>Date fin<input type="date" value={permForm.date_fin} onChange={e => setPermForm(f => ({ ...f, date_fin: e.target.value }))} required /></label>
            </div>
            <label>Motif<textarea value={permForm.motif} onChange={e => setPermForm(f => ({ ...f, motif: e.target.value }))} required minLength={5} rows={3} /></label>
            <button type="submit" className="hp-btn hp-btn--primary" disabled={submitting}>{submitting ? 'Envoi...' : 'Envoyer'}</button>
          </form>
        )}

        {permissions.length === 0 ? (
          <p className="hp-empty-inline">Aucune demande de permission</p>
        ) : (
          <table className="hp-table">
            <thead><tr><th>Du</th><th>Au</th><th>Motif</th><th>Statut</th></tr></thead>
            <tbody>
              {permissions.map(p => (
                <tr key={p.id}>
                  <td>{new Date(p.date_debut).toLocaleDateString('fr-FR')}</td>
                  <td>{new Date(p.date_fin).toLocaleDateString('fr-FR')}</td>
                  <td>{p.motif}</td>
                  <td><span className={`hp-badge ${permStatutClass[p.statut] || ''}`}>{permStatutLabel[p.statut] || p.statut}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="hp-card" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3>Requêtes de correction</h3>
          <button className="hp-btn hp-btn--primary" onClick={() => setShowReqForm(!showReqForm)}>
            {showReqForm ? 'Annuler' : '+ Nouvelle requête'}
          </button>
        </div>

        {showReqForm && (
          <form onSubmit={submitRequete} className="hp-form">
            <label>Absence à contester<AbsenceSelect eleveId={eleveId} value={reqForm.presence_id} onChange={v => setReqForm(f => ({ ...f, presence_id: v }))} /></label>
            <label>Objet<input type="text" value={reqForm.objet} onChange={e => setReqForm(f => ({ ...f, objet: e.target.value }))} required /></label>
            <label>Message<textarea value={reqForm.message} onChange={e => setReqForm(f => ({ ...f, message: e.target.value }))} required rows={3} /></label>
            <button type="submit" className="hp-btn hp-btn--primary" disabled={submitting}>{submitting ? 'Envoi...' : 'Envoyer'}</button>
          </form>
        )}

        {requetes.length === 0 ? (
          <p className="hp-empty-inline">Aucune requête</p>
        ) : (
          <table className="hp-table">
            <thead><tr><th>Objet</th><th>Matière</th><th>Statut</th></tr></thead>
            <tbody>
              {requetes.map(r => (
                <tr key={r.id}>
                  <td>{r.objet}</td>
                  <td>{r.presence?.seance?.cours?.matiere?.nom || '—'}</td>
                  <td><span className={`hp-badge ${permStatutClass[r.statut] || ''}`}>{permStatutLabel[r.statut] || r.statut}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function TimetableTab({ timetable }) {
  if (!timetable) return <div className="hp-loading">Chargement...</div>
  const { creneaux = [] } = timetable

  const byDay = {}
  for (const c of creneaux) {
    const day = c.jour_semaine
    if (!byDay[day]) byDay[day] = []
    byDay[day].push(c)
  }

  return (
    <div className="hp-tab-content">
      <div className="hp-timetable-grid">
        {[1, 2, 3, 4, 5, 6].map(day => (
          <div key={day} className="hp-timetable-day">
            <h4>{JOURS[day]}</h4>
            {(byDay[day] || []).length === 0 ? (
              <p className="hp-empty-inline">—</p>
            ) : (byDay[day] || []).map((c, i) => (
              <div key={i} className="hp-timetable-slot">
                <div className="hp-timetable-time">{c.heure_debut} – {c.heure_fin}</div>
                <div className="hp-timetable-subject">{c.cours?.matiere?.nom}</div>
                <div className="hp-timetable-teacher">{c.cours?.enseignant?.user?.nom_complet}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
