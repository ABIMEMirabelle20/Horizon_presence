import { Badge, Card, PageHeader } from '../../components/portal/ui'
import WeekGrid, { WeekLegend } from '../../components/portal/WeekGrid'
import { useNow } from '../../components/portal/useNow'
import { CRENEAUX, JOURS, dayIndex } from '../../services/schedule'
import { classInfo, emploiDuTemps } from '../../services/studentService'

export default function StudentSchedule() {
  const now = useNow(60000)
  const slots = emploiDuTemps.map((c) => ({ day: JOURS.indexOf(c.jour) + 1, order: CRENEAUX.indexOf(c.creneau), time: c.creneau, title: c.matiere, meta: c.salle, tone: c.couleur }))
  const subjects = [...new Map(emploiDuTemps.map((c) => [c.matiere, c.couleur])).entries()].map(([label, tone]) => ({ label, tone }))
  const today = dayIndex(new Date(now)) + 1
  return (
    <>
      <PageHeader title="Mon emploi du temps" subtitle={`Classe ${classInfo.classe} · ${emploiDuTemps.length} cours par semaine`} />
      <WeekLegend items={subjects} />
      <div style={{ marginTop: 18 }}><WeekGrid slots={slots} days={5} todayIndex={today <= 5 ? today : undefined} /></div>
      <Card className="no-print" style={{ marginTop: 18 }}><p className="text-sm text-muted">Créneaux : {CRENEAUX.join(' · ')}. <Badge tone="info" dot={false}>Aujourd’hui</Badge> met en avant le jour en cours.</p></Card>
    </>
  )
}
