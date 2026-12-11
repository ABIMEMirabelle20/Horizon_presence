import { useNavigate } from 'react-router-dom'
import { CalendarDays, ClipboardCheck, MapPin, School, TriangleAlert, Users, UserCheck } from 'lucide-react'
import { Badge, Button, Card, PageHeader, ProgressBar, StatCard, formatDateLong, palette } from '../../components/portal/ui'
import { BarsChart } from '../../components/portal/charts'
import { useNow } from '../../components/portal/useNow'
import { useAuth } from '../../context/auth'
import { useStore } from '../../services/mockStore'
import { nextCourse, upcomingCourses, whenLabel } from '../../services/schedule'
import { SEUIL_ALERTE, classes, elevesASurveiller, emploiDuTemps, getClasse, programmesStore, progression, tauxMoyen } from '../../services/teacherService'

export default function TeacherDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const now = useNow(60000)
  const programmes = useStore(programmesStore)
  const students = classes.flatMap((c) => c.etudiants)
  const next = nextCourse(emploiDuTemps, now)
  const later = upcomingCourses(emploiDuTemps, now, 4).slice(1)
  const nextClass = next ? getClasse(next.slot.classeId) : null
  const alerts = elevesASurveiller()
  const byClass = classes.map((c) => ({ name: c.nom, rate: tauxMoyen(c.etudiants) }))

  return (
    <>
      <PageHeader title={`Bonjour ${user.firstName}`} subtitle={`${formatDateLong(new Date(now))}. Voici l'état de vos classes.`}
        actions={<Button icon={ClipboardCheck} onClick={() => navigate('/teacher/appel')}>Faire l'appel</Button>} />
      <div className="grid grid-4">
        <StatCard icon={School} label="Classes" value={classes.length} delay={0} />
        <StatCard icon={Users} label="Élèves suivis" value={students.length} delay={0.06} />
        <StatCard icon={CalendarDays} label="Cours par semaine" value={emploiDuTemps.length} delay={0.12} />
        <StatCard icon={UserCheck} label="Présence moyenne" value={tauxMoyen(students)} suffix=" %" tone="success" delay={0.18} />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <section className="pt-hero">
          <div className="pt-hero__eyebrow">Prochain cours</div>
          {next ? (
            <>
              <div className="pt-hero__row">
                <div>
                  <h2 className="pt-hero__title">{nextClass.matiere}</h2>
                  <div className="pt-hero__meta"><span><School size={16} />Classe {nextClass.nom}</span><span><CalendarDays size={16} />{next.slot.jour} · {next.slot.creneau}</span><span><MapPin size={16} />{next.slot.salle}</span></div>
                </div>
                <span className="pt-hero__pill">{whenLabel(next)}</span>
              </div>
              <div style={{ marginTop: 22 }}><Button icon={ClipboardCheck} onClick={() => navigate(`/teacher/appel?cours=${emploiDuTemps.indexOf(next.slot)}`)}>Ouvrir l'appel</Button></div>
              {later.length > 0 && (
                <div className="pt-next">
                  <div className="pt-hero__eyebrow">Ensuite</div>
                  {later.map((l) => <div key={`${l.slot.jour}-${l.slot.creneau}`} className="pt-next__row"><strong>{getClasse(l.slot.classeId).matiere}</strong><span>{getClasse(l.slot.classeId).nom}</span><span className="pt-next__when">{whenLabel(l)} · {l.slot.creneau}</span></div>)}
                </div>
              )}
            </>
          ) : <h2 className="pt-hero__title">Aucun cours à venir</h2>}
        </section>
        <Card title="Présence par classe" subtitle="Taux moyen de présence">
          <BarsChart data={byClass} bars={[{ key: 'rate', name: 'Présence', color: palette.blueHorizon }]} unit="%" domain={[60, 100]} height={210} />
        </Card>
      </div>

      <div className="grid grid-2" style={{ marginTop: 18 }}>
        <Card title="Élèves à surveiller" subtitle={`Au moins ${SEUIL_ALERTE} absences consécutives`}>
          {alerts.length === 0 ? <p className="text-muted">Aucune alerte pour le moment.</p> : (
            <div className="stack stack--sm">
              {alerts.map((e) => (
                <div key={e.id} className="list-row list-row--static">
                  <span className="list-row__icon list-row__icon--error"><TriangleAlert size={18} /></span>
                  <span className="grow"><span className="fw-700" style={{ display: 'block' }}>{e.prenom} {e.nom}</span><span className="text-sm text-muted">{e.classe} · {e.matricule}</span></span>
                  <Badge tone="error" dot={false}>{e.absencesConsecutives} absences</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Avancement des programmes" actions={<Button size="sm" variant="ghost" onClick={() => navigate('/teacher/classes')}>Gérer</Button>}>
          <div className="pt-mini-bars">
            {classes.map((c) => {
              const value = progression(programmes[c.id] || c.programme)
              return <div key={c.id}><div className="pt-mini-bars__head"><span className="fw-600">{c.nom} · {c.matiere}</span><strong>{value} %</strong></div><ProgressBar value={value} /></div>
            })}
          </div>
        </Card>
      </div>
    </>
  )
}
