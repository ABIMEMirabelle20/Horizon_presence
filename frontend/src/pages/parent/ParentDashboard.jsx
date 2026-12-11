import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, ClipboardCheck, FilePlus2, TriangleAlert, Users } from 'lucide-react'
import { Avatar, Badge, Button, Card, DataTable, PageHeader, StatCard, formatDateLong, formatDate, ProgressBar } from '../../components/portal/ui'
import { AttendanceBadge } from '../../components/portal/StatusBadges'
import { useNow } from '../../components/portal/useNow'
import { useAuth } from '../../context/auth'
import { useStore } from '../../services/mockStore'
import { absencesForChild, attendanceRecords, childStats, children, justificationsStore, notificationsStore } from '../../services/parentService'

export default function ParentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const now = useNow(60000)
  const unread = useStore(notificationsStore).filter((n) => !n.read).length
  const requests = useStore(justificationsStore)
  const toValidate = requests.filter((j) => j.status === 'to_validate').length
  const pending = requests.filter((j) => j.status === 'pending').length
  const stats = children.map((c) => ({ child: c, ...childStats(c.id) }))
  const avg = stats.length ? Math.round(stats.reduce((s, x) => s + x.rate, 0) / stats.length) : 0
  const absences = children.reduce((s, c) => s + absencesForChild(c.id).length, 0)
  const latest = attendanceRecords.filter((r) => r.status !== 'present').slice(-5).reverse()
  const nameOf = (id) => children.find((c) => c.id === id)?.name

  const columns = [
    { key: 'child', label: 'Enfant', render: (r) => nameOf(r.childId) },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'course', label: 'Cours' },
    { key: 'status', label: 'Statut', render: (r) => <AttendanceBadge status={r.status} /> },
    { key: 'reason', label: 'Motif' },
  ]

  return (
    <>
      <PageHeader title={`Bonjour ${user.firstName}`} subtitle={`${formatDateLong(new Date(now))}. Vue d'ensemble de la scolarité de vos enfants.`}
        actions={<Button icon={FilePlus2} onClick={() => navigate('/parent/justifier-absence')}>Justifier une absence</Button>} />
      <div className="grid grid-4">
        <StatCard icon={Users} label="Enfants suivis" value={children.length} delay={0} />
        <StatCard icon={ClipboardCheck} label="Présence moyenne" value={avg} suffix=" %" tone="success" delay={0.06} />
        <StatCard icon={TriangleAlert} label="Absences enregistrées" value={absences} tone="error" delay={0.12} />
        <StatCard icon={Bell} label="Notifications non lues" value={unread} tone="warning" delay={0.18} />
      </div>

      <div className="section-label"><span>Mes enfants</span></div>
      <div className="grid grid-3">
        {stats.map(({ child, rate, absent, excused }) => (
          <Link key={child.id} to={`/parent/assiduite?enfant=${child.id}`} className="card card--hover pt-child">
            <div className="pt-child__top">
              <Avatar name={child.name} size="lg" />
              <div className="grow"><div className="fw-700" style={{ fontSize: 16 }}>{child.name}</div><div className="text-sm text-muted">Classe {child.className}</div></div>
              <ArrowRight size={18} className="text-muted" />
            </div>
            <div><div className="row row--between text-sm" style={{ marginBottom: 6 }}><span className="text-muted">Présence</span><strong>{rate} %</strong></div><ProgressBar value={rate} /></div>
            <div className="row row--wrap" style={{ gap: 8 }}><Badge tone={absent > 3 ? 'error' : 'neutral'} dot={false}>{absent} absence{absent > 1 ? 's' : ''}</Badge><Badge tone="info" dot={false}>{excused} justifiée{excused > 1 ? 's' : ''}</Badge></div>
          </Link>
        ))}
      </div>

      {toValidate > 0 && <Link to="/parent/justifier-absence" className="info-box info-box--warning inline-note" style={{ marginTop: 18 }}><FilePlus2 size={17} /><span><strong>{toValidate} demande{toValidate > 1 ? 's' : ''} de votre enfant</strong> à valider</span><ArrowRight size={16} /></Link>}
      {pending > 0 && <Link to="/parent/justifier-absence" className="info-box info-box--warning inline-note" style={{ marginTop: 18 }}><FilePlus2 size={17} /><span><strong>{pending} demande{pending > 1 ? 's' : ''} de justification</strong> en attente de décision</span><ArrowRight size={16} /></Link>}

      <Card flush title="Dernières absences" subtitle="Absences récentes de vos enfants" style={{ marginTop: 18 }} actions={<Link to="/parent/assiduite" className="link-arrow">Tout voir <ArrowRight size={15} /></Link>}>
        <DataTable columns={columns} rows={latest} pageSize={5} caption="Dernières absences" />
      </Card>
    </>
  )
}
