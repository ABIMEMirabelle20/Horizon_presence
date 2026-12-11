import { PageHeader } from '../../components/portal/ui'
import WeekGrid, { WeekLegend } from '../../components/portal/WeekGrid'
import { useNow } from '../../components/portal/useNow'
import { CRENEAUX, JOURS, dayIndex } from '../../services/schedule'
import { classes, emploiDuTemps, getClasse } from '../../services/teacherService'

export default function TeacherSchedule() {
  const now = useNow(60000)
  const slots = emploiDuTemps.map((c) => {
    const classe = getClasse(c.classeId)
    return { day: JOURS.indexOf(c.jour) + 1, order: CRENEAUX.indexOf(c.creneau), time: c.creneau, title: classe.matiere, meta: `${classe.nom} · ${c.salle}`, tone: classe.couleur }
  })
  const today = dayIndex(new Date(now)) + 1
  return (
    <>
      <PageHeader title="Mon emploi du temps" subtitle={`${emploiDuTemps.length} cours par semaine`} />
      <WeekLegend items={classes.map((c) => ({ label: `${c.nom} · ${c.matiere}`, tone: c.couleur }))} />
      <div style={{ marginTop: 18 }}><WeekGrid slots={slots} days={5} todayIndex={today <= 5 ? today : undefined} /></div>
    </>
  )
}
