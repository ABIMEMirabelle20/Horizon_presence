import { useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarDays, ClipboardCheck, Clock, FileText, MapPin, ScanLine, TriangleAlert, UserCheck, UserRound, UserX } from 'lucide-react'
import { Badge, Button, Card, PageHeader, StatCard, formatDateLong, formatDateShort, palette } from '../../components/portal/ui'
import { DonutChart, Legend2 } from '../../components/portal/charts'
import { RequestBadge } from '../../components/portal/StatusBadges'
import { useNow } from '../../components/portal/useNow'
import { useAuth } from '../../context/auth'
import { useStore } from '../../services/mockStore'
import { nextCourse, upcomingCourses, whenLabel } from '../../services/schedule'
import { classInfo, computeStats, emploiDuTemps, historyStore, justifiableAbsences, requestsStore } from '../../services/studentService'

export default function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const now = useNow(60000)
  const history = useStore(historyStore)
  const requests = useStore(requestsStore)
  const stats = computeStats(history)
  const next = nextCourse(emploiDuTemps, now)
  const later = upcomingCourses(emploiDuTemps, now, 4).slice(1)
  const toJustify = justifiableAbsences(history, requests)
  const distribution = [
    { name: 'Présences', value: stats.presences, color: palette.success },
    { name: 'Retards', value: stats.retards, color: palette.warning },
    { name: 'Absences', value: stats.absences, color: palette.error },
  ]

  return (
    <>
      <PageHeader title={`Bonjour ${user.firstName}`} subtitle={`Classe ${classInfo.classe} · ${formatDateLong(new Date(now))}`}
        actions={<Button icon={ScanLine} onClick={() => navigate('/student/scanner')}>Scanner ma présence</Button>} />

      <div className="grid grid-4">
        <StatCard icon={ClipboardCheck} label="Taux de présence" value={stats.taux} suffix=" %" tone="success" delay={0} />
        <StatCard icon={UserCheck} label="Présences" value={stats.presences} delay={0.06} />
        <StatCard icon={UserX} label="Absences" value={stats.absences} tone="error" delay={0.12} />
        <StatCard icon={Clock} label="Retards" value={stats.retards} tone="warning" delay={0.18} />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <section className="pt-hero">
          <div className="pt-hero__eyebrow">Prochain cours</div>
          {next ? (
            <div className="pt-hero__row">
              <div>
                <h2 className="pt-hero__title">{next.slot.matiere}</h2>
                <div className="pt-hero__meta">
                  <span><CalendarDays size={16} />{next.slot.jour} · {next.slot.creneau}</span>
                  <span><MapPin size={16} />{next.slot.salle}</span>
                </div>
              </div>
              <span className="pt-hero__pill">{whenLabel(next)}</span>
            </div>
          ) : <h2 className="pt-hero__title">Aucun cours à venir</h2>}
          <div style={{ marginTop: 22 }}><Button onClick={() => navigate('/student/emploi-du-temps')} icon={CalendarDays}>Voir mon emploi du temps</Button></div>
          {later.length > 0 && (
            <div className="pt-next">
              <div className="pt-hero__eyebrow">Ensuite</div>
              {later.map((l) => <div key={`${l.slot.jour}-${l.slot.creneau}`} className="pt-next__row"><strong>{l.slot.matiere}</strong><span>{l.slot.salle}</span><span className="pt-next__when">{whenLabel(l)} · {l.slot.creneau}</span></div>)}
            </div>
          )}
        </section>
        <Card title="Assiduité du semestre" subtitle="Répartition de vos présences">
          <DonutChart data={distribution} center={{ value: `${stats.taux} %`, label: 'de présence' }} />
          <div style={{ marginTop: 14 }}><Legend2 items={distribution.map((d) => ({ name: d.name, color: d.color, display: String(d.value) }))} /></div>
        </Card>
      </div>

      <div className="grid grid-2" style={{ marginTop: 18 }}>
        <Card title="Absences à justifier" subtitle="Sans justification ni demande en cours"
          actions={<Button size="sm" variant="ghost" onClick={() => navigate('/student/absences')}>Tout voir <ArrowRight size={15} /></Button>}>
          {toJustify.length === 0 ? <p className="text-muted">Rien à justifier : tout est en ordre.</p> : (
            <div className="stack stack--sm">
              {toJustify.map((a) => (
                <div key={a.id} className="list-row list-row--static">
                  <span className="list-row__icon list-row__icon--error"><TriangleAlert size={18} /></span>
                  <span className="grow"><span className="fw-700" style={{ display: 'block' }}>{a.matiere}</span><span className="text-sm text-muted">{formatDateShort(a.date)} · {a.creneau}</span></span>
                  <Button size="sm" variant="soft" onClick={() => navigate(`/student/demandes?type=justification&absence=${a.id}`)}>Justifier</Button>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Mes demandes récentes" actions={<Button size="sm" variant="ghost" onClick={() => navigate('/student/demandes')}>Tout voir <ArrowRight size={15} /></Button>}>
          {requests.length === 0 ? <p className="text-muted">Aucune demande pour le moment.</p> : (
            <div className="stack stack--sm">
              {requests.slice(0, 3).map((r) => (
                <div key={r.id} className="list-row list-row--static">
                  <span className="list-row__icon"><FileText size={18} /></span>
                  <span className="grow"><span className="fw-700" style={{ display: 'block' }}>{r.type === 'justification' ? "Justification d'absence" : "Autorisation d'absence"}</span><span className="text-sm text-muted truncate" style={{ display: 'block' }}>{r.motif}</span></span>
                  <RequestBadge status={r.statut} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <p className="text-xs text-muted" style={{ marginTop: 18 }}><UserRound size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> Les cumuls du semestre sont mis à jour à chaque présence enregistrée. <Badge tone="neutral" dot={false}>Démo</Badge></p>
    </>
  )
}
