import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, FileWarning, UserX } from 'lucide-react'
import { Badge, Button, Card, DataTable, FilterChips, PageHeader, StatCard, formatDate } from '../../components/portal/ui'
import { AttendanceBadge } from '../../components/portal/StatusBadges'
import { useStore } from '../../services/mockStore'
import { classInfo, historyStore } from '../../services/studentService'

export default function StudentAbsences() {
  const navigate = useNavigate()
  const history = useStore(historyStore)
  const [filter, setFilter] = useState('tous')
  const incidents = history.filter((h) => h.statut !== 'present')
  const nbAbs = incidents.filter((i) => i.statut === 'absent').length
  const nbLate = incidents.filter((i) => i.statut === 'retard').length
  const nbOpen = incidents.filter((i) => i.statut === 'absent' && !i.justifie).length
  const rows = incidents.filter((i) => filter === 'tous' || i.statut === filter).sort((a, b) => b.date.localeCompare(a.date))

  const columns = [
    { key: 'date', label: 'Date', sortable: true, render: (r) => formatDate(r.date) },
    { key: 'matiere', label: 'Matière', sortable: true },
    { key: 'creneau', label: 'Créneau' },
    { key: 'statut', label: 'Type', render: (r) => <AttendanceBadge status={r.statut} /> },
    { key: 'detail', label: 'Détail', render: (r) => (
      r.statut === 'retard' ? (r.minutes ? `${r.minutes} min de retard` : 'Arrivée en retard')
        : r.justifie ? <Badge tone="success" dot={false}>Justifiée</Badge>
        : <span className="row row--wrap" style={{ gap: 8 }}><Badge tone="error" dot={false}>Non justifiée</Badge><Button size="sm" variant="soft" onClick={() => navigate(`/student/demandes?type=justification&absence=${r.id}`)}>Justifier</Button></span>
    ) },
  ]
  return (
    <>
      <PageHeader title="Absences et retards" subtitle={`Classe ${classInfo.classe}`} />
      <div className="grid grid-3" style={{ marginBottom: 18 }}>
        <StatCard icon={UserX} label="Absences" value={nbAbs} tone="error" />
        <StatCard icon={Clock} label="Retards" value={nbLate} tone="warning" />
        <StatCard icon={FileWarning} label="Non justifiées" value={nbOpen} />
      </div>
      <Card flush>
        <div style={{ padding: '18px 22px' }}><FilterChips value={filter} onChange={setFilter} options={[{ value: 'tous', label: 'Tous', count: incidents.length }, { value: 'absent', label: 'Absences', count: nbAbs }, { value: 'retard', label: 'Retards', count: nbLate }]} /></div>
        <DataTable columns={columns} rows={rows} pageSize={8} caption="Absences et retards" />
      </Card>
    </>
  )
}
