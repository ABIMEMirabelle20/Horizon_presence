import { useEffect, useState, useCallback } from 'react'
import api from '../../services/api'
import QrPanel from '../../components/QrPanel'

const STATUT_LABEL = { planifiee: 'Planifiée', ouverte: 'Ouverte', cloturee: 'Clôturée' }

export default function TeacherSeances() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [seances, setSeances] = useState(null)
  const [error, setError] = useState(null)
  const [detail, setDetail] = useState(null)
  const [presenceMap, setPresenceMap] = useState({})
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setError(null)
    setSeances(null)
    api.get(`/seances?date=${date}`)
      .then(r => setSeances(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
  }, [date])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement de données déclenché par l'effet
  useEffect(() => { load() }, [load])

  const openDetail = async (seance) => {
    try {
      const r = await api.get(`/seances/${seance.id}`)
      setDetail(r.data)
      const map = {}
      for (const p of r.data.presences || []) {
        map[p.eleve_id] = p.statut
      }
      setPresenceMap(map)
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur.')
    }
  }

  const ouvrirSeance = async () => {
    if (!detail) return
    try {
      setSaving(true)
      const r = await api.post(`/seances/${detail.id}/ouvrir`)
      setDetail(r.data.seance)
      const map = {}
      for (const p of r.data.seance.presences || []) {
        map[p.eleve_id] = p.statut
      }
      setPresenceMap(map)
      load()
    } catch (e) {
      alert(e.response?.data?.message || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  const cloturerSeance = async () => {
    if (!detail) return
    try {
      setSaving(true)
      await api.post(`/seances/${detail.id}/cloturer`)
      setDetail(null)
      load()
    } catch (e) {
      alert(e.response?.data?.message || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  const setPresence = (eleveId, statut) => {
    setPresenceMap(prev => ({ ...prev, [eleveId]: statut }))
  }

  const sauvegarderPresences = async () => {
    if (!detail) return
    setSaving(true)
    try {
      const presences = Object.entries(presenceMap).map(([eleve_id, statut]) => ({ eleve_id: Number(eleve_id), statut }))
      await api.patch(`/seances/${detail.id}/presences`, { presences })
      await openDetail(detail)
    } catch (e) {
      alert(e.response?.data?.message || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  if (detail) {
    const isOpen = detail.statut === 'ouverte'
    return (
      <>
        <button type="button" className="hp-back-link" onClick={() => setDetail(null)}>&larr; Retour aux séances</button>
        <div className="hp-flex" style={{ marginBottom: 16 }}>
          <h1 className="hp-page-title" style={{ marginBottom: 0 }}>
            {detail.cours?.matiere?.nom} — {detail.cours?.classe?.nom}
          </h1>
          <span className={`hp-badge hp-badge-${detail.statut}`}>{STATUT_LABEL[detail.statut] || detail.statut}</span>
        </div>
        <p className="hp-page-subtitle">{detail.heure_debut} – {detail.heure_fin}</p>

        {detail.statut === 'planifiee' && (
          <button className="hp-btn hp-btn-success" disabled={saving} onClick={ouvrirSeance} style={{ marginBottom: 20 }}>
            Ouvrir la séance
          </button>
        )}

        {isOpen && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
            <button className="hp-btn hp-btn-primary" disabled={saving} onClick={sauvegarderPresences}>Sauvegarder les présences</button>
            <button className="hp-btn hp-btn-danger" disabled={saving} onClick={cloturerSeance}>Clôturer la séance</button>
          </div>
        )}

        {isOpen && <QrPanel seanceId={detail.id} />}

        <div className="hp-panel">
          <h2 className="hp-panel-title" style={{ marginBottom: 16 }}>Liste de présence ({detail.presences?.length || 0} élèves)</h2>
          {(detail.presences || []).map(p => {
            const currentStatut = presenceMap[p.eleve_id] || p.statut
            return (
              <div key={p.id} className="hp-presence-row">
                <span style={{ fontSize: 14 }}>{p.eleve?.user?.prenom} {p.eleve?.user?.nom}</span>
                {isOpen ? (
                  <div className="hp-presence-actions">
                    {['present', 'retard', 'absent'].map(s => (
                      <button
                        key={s}
                        className={`hp-presence-btn${currentStatut === s ? ` selected-${s}` : ''}`}
                        onClick={() => setPresence(p.eleve_id, s)}
                      >
                        {s === 'present' ? 'Présent' : s === 'retard' ? 'Retard' : 'Absent'}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className={`hp-badge hp-badge-${currentStatut}`}>
                    {currentStatut === 'present' ? 'Présent' : currentStatut === 'retard' ? 'Retard' : currentStatut === 'absent' ? 'Absent' : currentStatut === 'excuse' ? 'Excusé' : currentStatut}
                  </span>
                )}
              </div>
            )
          })}
          {(detail.presences || []).length === 0 && <p className="hp-empty">Aucun élève enregistré.</p>}
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="hp-page-title">Séances</h1>
      <p className="hp-page-subtitle">Gérez vos séances de cours et l'appel des élèves.</p>

      <div className="hp-flex" style={{ marginBottom: 20 }}>
        <label className="hp-label" style={{ marginBottom: 0 }}>Date :</label>
        <input type="date" className="hp-input" style={{ width: 200 }} value={date} onChange={e => setDate(e.target.value)} />
      </div>

      {error && <div className="hp-error"><p>{error}</p><button className="hp-btn hp-btn-primary" onClick={load}>Réessayer</button></div>}

      {!error && !seances && <div className="hp-loading">Chargement...</div>}

      {seances && seances.length === 0 && <p className="hp-empty">Aucune séance pour cette date.</p>}

      {seances && seances.length > 0 && (
        <div className="hp-panel">
          <table className="hp-table">
            <thead>
              <tr>
                <th>Matière</th>
                <th>Classe</th>
                <th>Horaire</th>
                <th>Présents</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {seances.map(s => (
                <tr key={s.id} className="hp-clickable" onClick={() => openDetail(s)}>
                  <td>{s.cours?.matiere?.nom}</td>
                  <td>{s.cours?.classe?.nom}</td>
                  <td>{s.heure_debut} – {s.heure_fin}</td>
                  <td>{s.nb_presents}/{s.nb_eleves}</td>
                  <td><span className={`hp-badge hp-badge-${s.statut}`}>{STATUT_LABEL[s.statut] || s.statut}</span></td>
                  <td><button className="hp-btn hp-btn-sm hp-btn-outline">Détails</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
