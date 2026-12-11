import { useState } from 'react'
import { ClipboardCheck, UserCheck } from 'lucide-react'
import { Card, DataTable, PageHeader, Select, StatCard, formatDate } from '../../components/portal/ui'
import { AttendanceBadge } from '../../components/portal/StatusBadges'
import { useStore } from '../../services/mockStore'
import { classInfo, computeStats, historyStore } from '../../services/studentService'

export default function StudentAttendance() {
  const history = useStore(historyStore)
  const [subject, setSubject] = useState('')
  const presences = history.filter((h) => h.statut === 'present')
  const subjects = [...new Set(presences.map((p) => p.matiere))].sort()
  const rows = presences.filter((p) => !subject || p.matiere === subject).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  const stats = computeStats(history)

  const columns = [
    { key: 'date', label: 'Date', sortable: true, render: (r) => formatDate(r.date) },
    { key: 'matiere', label: 'Matière', sortable: true },
    { key: 'creneau', label: 'Créneau' },
    { key: 'statut', label: 'Statut', render: () => <AttendanceBadge status="present" /> },
  ]
  return (
    <>
      <PageHeader title="Mes présences" subtitle={`Classe ${classInfo.classe} · historique récent des séances où vous étiez présent`} />
      <div className="grid grid-3" style={{ marginBottom: 18 }}>
        <StatCard icon={ClipboardCheck} label="Taux de présence" value={stats.taux} suffix=" %" tone="success" />
        <StatCard icon={UserCheck} label="Présences du semestre" value={stats.presences} />
        <StatCard icon={UserCheck} label="Séances affichées" value={rows.length} />
      </div>
      <Card flush>
        <div className="toolbar" style={{ padding: '18px 22px' }}>
          <Select aria-label="Filtrer par matière" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Toutes les matières" options={subjects.map((s) => ({ value: s, label: s }))} />
          <span className="text-sm text-muted">{rows.length} présence{rows.length > 1 ? 's' : ''}</span>
        </div>
        <DataTable columns={columns} rows={rows} pageSize={8} caption="Mes présences" />
      </Card>
    </>
  )
}
