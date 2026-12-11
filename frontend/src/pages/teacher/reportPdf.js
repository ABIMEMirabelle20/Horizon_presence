import { palette } from '../../components/portal/ui'

const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
const fr = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR')

/** Rapport de présence d'une classe en PDF (jsPDF chargé à la demande), dans les couleurs de la plateforme. */
export async function exportClassReportPdf({ report, du, au, teacher }) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const autoTable = autoTableModule.default
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const M = 40
  const { classe } = report

  doc.setFillColor(...rgb(palette.deepNavy)); doc.rect(0, 0, W, 96, 'F')
  doc.setFillColor(...rgb(palette.blueHorizon)); doc.rect(0, 96, W, 5, 'F')
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(21); doc.text('Horizon Présence', M, 46)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...rgb(palette.softBlue))
  doc.text(`Classe ${classe.nom} - ${classe.matiere}`, M, 66)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(255, 255, 255); doc.text('Rapport de présence', W - M, 46, { align: 'right' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...rgb(palette.softBlue))
  doc.text(`Du ${fr(du)} au ${fr(au)}`, W - M, 64, { align: 'right' }); doc.text(`Enseignant : ${teacher}`, W - M, 79, { align: 'right' })

  const kpis = [['Séances', String(report.seances.length)], ['Élèves', String(classe.etudiants.length)], ['Présence moyenne', report.tauxMoyen === null ? '-' : `${report.tauxMoyen} %`], ['Absences cumulées', String(report.totalAbsences)]]
  const gap = 10; const bw = (W - M * 2 - gap * 3) / 4
  kpis.forEach(([label, value], i) => {
    const x = M + i * (bw + gap)
    doc.setFillColor(...rgb(palette.lightBlue)); doc.roundedRect(x, 120, bw, 56, 8, 8, 'F')
    doc.setTextColor(...rgb(palette.neutral)); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(label, x + 12, 138)
    doc.setTextColor(...rgb(palette.deepNavy)); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text(value, x + 12, 164)
  })

  const common = { theme: 'grid', styles: { font: 'helvetica', fontSize: 9, cellPadding: 6, lineColor: rgb(palette.border), lineWidth: 0.5, textColor: rgb(palette.deepNavy) }, headStyles: { fillColor: rgb(palette.deepNavy), textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: rgb(palette.paleBlue) }, margin: { left: M, right: M } }
  doc.setTextColor(...rgb(palette.deepNavy)); doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.text('Présence par élève', M, 204)
  autoTable(doc, { ...common, startY: 212, head: [['Matricule', 'Élève', 'Présences', 'Retards', 'Absences', 'Taux']], body: report.lignes.map((l) => [l.matricule, `${l.nom} ${l.prenom}`, l.pres, l.ret, l.abs, l.taux === null ? '-' : `${l.taux} %`]) })
  const y = doc.lastAutoTable.finalY + 26
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.text('Détail des séances', M, y)
  autoTable(doc, { ...common, startY: y + 8, head: [['Date', 'Créneau', 'Présents', 'Retards', 'Absents']], body: report.seances.map((s) => [fr(s.date), s.creneau, classe.etudiants.length - s.absents.length - s.retards.length, s.retards.length, s.absents.length]) })

  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...rgb(palette.neutral))
    doc.text(`Horizon Présence - édité le ${new Date().toLocaleDateString('fr-FR')}`, M, 820); doc.text(`Page ${p} / ${pages}`, W - M, 820, { align: 'right' })
  }
  doc.save(`Rapport-presence-${classe.nom}-${du}_${au}.pdf`)
}
