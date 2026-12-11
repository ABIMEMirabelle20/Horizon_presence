import { useState } from 'react'
import { CalendarCheck, Download, TriangleAlert, UserCheck, Users } from 'lucide-react'
import { Button, Card, DataTable, Input, PageHeader, Select, StatCard, formatDate, useToast } from '../../components/portal/ui'
import { RateBadge } from '../../components/portal/StatusBadges'
import { useAuth } from '../../context/auth'
import { useStore } from '../../services/mockStore'
import { appelsStore, buildReport, classes } from '../../services/teacherService'
import { exportClassReportPdf } from './reportPdf'

export default function TeacherReports() {
  const { user } = useAuth()
  const toast = useToast()
  const appels = useStore(appelsStore)
  const [classeId, setClasseId] = useState(classes[0]?.id)
  const [du, setDu] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toLocaleDateString('fr-CA') })
  const [au, setAu] = useState(() => new Date().toLocaleDateString('fr-CA'))
  const [busy, setBusy] = useState(false)
  const report = buildReport(appels, classeId, du, au)

  const exportPdf = async () => {
    setBusy(true)
    try { await exportClassReportPdf({ report, du, au, teacher: `${user.firstName} ${user.lastName}` }); toast.success('PDF généré', 'Le rapport a été téléchargé.') }
    catch { toast.error('Export impossible', 'Le PDF n’a pas pu être généré.') }
    finally { setBusy(false) }
  }

  const byStudent = [
    { key: 'matricule', label: 'Matricule' },
    { key: 'nom', label: 'Élève', sortable: true, render: (r) => `${r.nom} ${r.prenom}` },
    { key: 'pres', label: 'Présences', sortable: true },
    { key: 'ret', label: 'Retards', sortable: true },
    { key: 'abs', label: 'Absences', sortable: true },
    { key: 'taux', label: 'Taux', sortable: true, sortValue: (r) => r.taux ?? -1, render: (r) => (r.taux === null ? '-' : <RateBadge value={r.taux} />) },
  ]
  const bySession = [
    { key: 'date', label: 'Date', sortable: true, render: (r) => formatDate(r.date) },
    { key: 'creneau', label: 'Créneau' },
    { key: 'p', label: 'Présents', render: (r) => report.classe.etudiants.length - r.absents.length - r.retards.length },
    { key: 'r', label: 'Retards', render: (r) => r.retards.length },
    { key: 'a', label: 'Absents', render: (r) => r.absents.length },
  ]

  return (
    <>
      <PageHeader title="Mes rapports" subtitle="Rapports de présence par classe, exportables en PDF."
        actions={<Button icon={Download} loading={busy} disabled={report.seances.length === 0} onClick={exportPdf}>Exporter en PDF</Button>} />
      <Card>
        <div className="grid grid-3">
          <Select label="Classe" value={classeId} onChange={(e) => setClasseId(e.target.value)} options={classes.map((c) => ({ value: c.id, label: `${c.nom} · ${c.matiere}` }))} />
          <Input label="Du" type="date" value={du} max={au || undefined} onChange={(e) => setDu(e.target.value)} />
          <Input label="Au" type="date" value={au} min={du || undefined} error={!report.valid ? 'La date de fin doit être après la date de début.' : undefined} onChange={(e) => setAu(e.target.value)} />
        </div>
      </Card>

      <div className="pt-report-kpis" style={{ marginTop: 18 }}>
        <StatCard icon={CalendarCheck} label="Séances" value={report.seances.length} />
        <StatCard icon={Users} label="Élèves" value={report.classe.etudiants.length} />
        <StatCard icon={UserCheck} label="Présence moyenne" value={report.tauxMoyen ?? 0} suffix=" %" tone="success" />
        <StatCard icon={TriangleAlert} label="Absences cumulées" value={report.totalAbsences} tone="error" />
      </div>

      <Card flush title="Présence par élève" style={{ marginTop: 18 }}>
        <DataTable columns={byStudent} rows={report.lignes} pageSize={10} caption="Présence par élève"
          empty={<p className="text-muted" style={{ padding: 24 }}>Aucune séance enregistrée sur cette période.</p>} />
      </Card>
      {report.seances.length > 0 && (
        <Card flush title="Détail des séances" style={{ marginTop: 18 }}>
          <DataTable columns={bySession} rows={report.seances} pageSize={8} caption="Détail des séances" />
        </Card>
      )}
    </>
  )
}
