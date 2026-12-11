import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Clock3, Printer, X } from 'lucide-react'
import { Avatar, Button, Card, DataTable, FilterChips, PageHeader, SearchInput, Select, StatCard, formatDate } from '../../components/portal/ui'
import { AttendanceBadge } from '../../components/portal/StatusBadges'
import AttendanceCalendar from '../../components/portal/AttendanceCalendar'
import WeekGrid from '../../components/portal/WeekGrid'
import { useChild } from '../../components/portal/useChild'
import { absencesForChild, children, childStats, currentMonth, scheduleSlots, statusesForChild } from '../../services/parentService'

const SORTS = [{ value: 'date-desc', label: 'Plus récentes' }, { value: 'date-asc', label: 'Plus anciennes' }, { value: 'status', label: 'Par statut' }]

export default function Assiduite() {
  const { child, select, unknown } = useChild(children)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('date-desc')
  const [month] = useState(currentMonth)
  const stats = childStats(child.id)
  const slots = (scheduleSlots[child.id] || []).map((s) => ({ day: s.day, order: Number(s.time.slice(0, 2)), time: s.time.replace('–', ' – '), title: s.course, meta: `Salle ${s.room}`, tone: s.tone }))
  const rows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('fr-FR')
    const label = { absent: 'absent', excused: 'justifié' }
    const list = absencesForChild(child.id).filter((r) => !needle || [r.course, r.reason, formatDate(r.date), label[r.status]].join(' ').toLocaleLowerCase('fr-FR').includes(needle))
    return [...list].sort((a, b) => (sort === 'date-asc' ? a.date.localeCompare(b.date) : sort === 'status' ? a.status.localeCompare(b.status) || b.date.localeCompare(a.date) : b.date.localeCompare(a.date)))
  }, [child.id, query, sort])

  const columns = [
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'course', label: 'Cours' },
    { key: 'time', label: 'Heure' },
    { key: 'status', label: 'Statut', render: (r) => <AttendanceBadge status={r.status} /> },
    { key: 'reason', label: 'Motif' },
  ]

  return (
    <>
      <PageHeader title={`Assiduité · ${child.name.split(' ')[0]}`} subtitle={`${child.name} · classe ${child.className}`}
        actions={<div className="pt-scroll-x no-print"><FilterChips value={child.id} onChange={select} options={children.map((c) => ({ value: c.id, label: c.name.split(' ')[0] }))} /></div>} />
      {unknown && <div className="info-box info-box--warning text-sm" role="status" style={{ marginBottom: 18 }}>Cet identifiant d'enfant est inconnu : l'assiduité de {child.name} est affichée.</div>}

      <div className="grid grid-3">
        <StatCard icon={Check} label="Présents" value={stats.present} tone="success" />
        <StatCard icon={X} label="Absents" value={stats.absent} tone="error" />
        <StatCard icon={Clock3} label="Absences justifiées" value={stats.excused} tone="warning" />
      </div>

      <Card title="Emploi du temps de la semaine" subtitle="Lundi → Samedi" style={{ marginTop: 18 }}><WeekGrid slots={slots} days={6} /></Card>

      <div className="grid grid-2" style={{ marginTop: 18, alignItems: 'start' }}>
        <Card title="Calendrier des présences" subtitle="Naviguez de mois en mois"><AttendanceCalendar key={child.id} statuses={statusesForChild(child.id)} today={month.today} start={month.start} /></Card>
        <Card title="Bilan" subtitle={child.name}>
          <div className="row" style={{ gap: 16 }}><Avatar name={child.name} size="xl" /><div><div className="fw-700" style={{ fontSize: 28 }}>{stats.rate} %</div><div className="text-muted">de présence sur {stats.total} séances</div></div></div>
          <div className="info-box text-sm" style={{ marginTop: 16 }}>Les absences sans motif peuvent être justifiées depuis la page <Link to="/parent/justifier-absence">Justifier une absence</Link>.</div>
        </Card>
      </div>

      <Card flush title={`Absences de ${child.name.split(' ')[0]}`} subtitle="Avec ou sans motif" style={{ marginTop: 18 }}
        actions={<Button size="sm" variant="secondary" icon={Printer} className="no-print" onClick={() => window.print()}>Imprimer</Button>}>
        <div className="toolbar no-print" style={{ padding: '0 22px 16px' }}>
          <SearchInput value={query} onChange={setQuery} placeholder="Rechercher (cours, motif, date…)" />
          <Select aria-label="Trier les absences" value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS} />
        </div>
        <DataTable columns={columns} rows={rows} pageSize={5} caption={`Absences de ${child.name}`} />
      </Card>
    </>
  )
}
