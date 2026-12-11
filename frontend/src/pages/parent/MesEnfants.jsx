import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, FilePlus2 } from 'lucide-react'
import { Avatar, Badge, Card, PageHeader, ProgressBar } from '../../components/portal/ui'
import { absencesForChild, childStats, children } from '../../services/parentService'

export default function MesEnfants() {
  return (
    <>
      <PageHeader title="Mes enfants" subtitle="Accédez à l'assiduité et aux démarches de chacun de vos enfants." />
      <div className="grid grid-3">
        {children.map((c) => {
          const s = childStats(c.id)
          const last = absencesForChild(c.id)[0]
          return (
            <Card key={c.id} hover>
              <div className="pt-child">
                <div className="pt-child__top"><Avatar name={c.name} size="lg" /><div className="grow"><h3 style={{ fontSize: 17 }}>{c.name}</h3><p className="text-sm text-muted">Classe {c.className}</p></div></div>
                <div><div className="row row--between text-sm" style={{ marginBottom: 6 }}><span className="text-muted">Taux de présence</span><strong>{s.rate} %</strong></div><ProgressBar value={s.rate} /></div>
                <div className="pt-child__stats">
                  <div className="mini-stat" style={{ background: 'var(--surface-soft)' }}><strong>{s.present}</strong><span>Présences</span></div>
                  <div className="mini-stat" style={{ background: 'var(--surface-soft)' }}><strong>{s.absent}</strong><span>Absences</span></div>
                  <div className="mini-stat" style={{ background: 'var(--surface-soft)' }}><strong>{s.excused}</strong><span>Justifiées</span></div>
                </div>
                {last && <p className="text-sm text-muted">Dernière absence : <Badge tone={last.status === 'excused' ? 'info' : 'error'} dot={false}>{last.course}</Badge></p>}
                <div className="row row--wrap" style={{ gap: 10 }}>
                  <Link to={`/parent/assiduite?enfant=${c.id}`} className="btn btn--soft btn--sm"><CalendarDays size={16} />Voir l'assiduité <ArrowRight size={14} /></Link>
                  <Link to="/parent/justifier-absence" className="btn btn--ghost btn--sm"><FilePlus2 size={16} />Justifier</Link>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </>
  )
}
