import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function TeacherClasses() {
  const [classes, setClasses] = useState(null)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const [students, setStudents] = useState(null)
  const [studentsLoading, setStudentsLoading] = useState(false)

  useEffect(() => {
    api.get('/enseignant/classes')
      .then(r => setClasses(r.data))
      .catch(e => setError(e.response?.data?.message || 'Erreur de chargement.'))
  }, [])

  const openClass = async (cls) => {
    setSelected(cls)
    setStudents(null)
    setStudentsLoading(true)
    try {
      const r = await api.get(`/classes/${cls.id}/eleves`)
      setStudents(r.data.eleves)
    } catch {
      setStudents([])
    } finally {
      setStudentsLoading(false)
    }
  }

  if (error) return <div className="hp-error"><p>{error}</p><button className="hp-btn hp-btn-primary" onClick={() => window.location.reload()}>Réessayer</button></div>
  if (!classes) return <div className="hp-loading">Chargement...</div>

  if (selected) {
    return (
      <>
        <button type="button" className="hp-back-link" onClick={() => setSelected(null)}>
          &larr; Retour aux classes
        </button>
        <h1 className="hp-page-title">{selected.nom}</h1>
        <p className="hp-page-subtitle">{selected._count?.eleves || 0} élèves</p>

        <div className="hp-panel">
          {studentsLoading ? (
            <div className="hp-loading">Chargement des élèves...</div>
          ) : students?.length === 0 ? (
            <p className="hp-empty">Aucun élève dans cette classe.</p>
          ) : (
            <table className="hp-table">
              <thead>
                <tr>
                  <th>Matricule</th>
                  <th>Nom</th>
                  <th>Taux de présence</th>
                  <th>Absences consécutives</th>
                </tr>
              </thead>
              <tbody>
                {students?.map(s => (
                  <tr key={s.id}>
                    <td>{s.matricule}</td>
                    <td>{s.user?.nom_complet}</td>
                    <td>{s.statistiques?.taux_presence != null ? `${s.statistiques.taux_presence} %` : '—'}</td>
                    <td>{s.absences_consecutives || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="hp-page-title">Mes classes</h1>
      <p className="hp-page-subtitle">{classes.length} classe{classes.length > 1 ? 's' : ''}</p>

      {classes.length === 0 ? (
        <p className="hp-empty">Aucune classe assignée.</p>
      ) : (
        <div className="hp-stats">
          {classes.map(cls => (
            <div key={cls.id} className="hp-stat-card hp-clickable" style={{ cursor: 'pointer' }} onClick={() => openClass(cls)}>
              <div className="hp-stat-value">{cls.nom}</div>
              <div className="hp-stat-label">{cls._count?.eleves || 0} élèves</div>
              <div style={{ marginTop: 8, fontSize: 13, color: '#627D98' }}>
                {cls.cours?.map(c => c.matiere?.nom).join(', ')}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
