/**
 * Génération de PDF côté navigateur (jsPDF). Les bibliothèques sont chargées à la demande
 * pour ne pas alourdir le chargement initial de l'application.
 */
import { palette } from '../config/theme';
import { formatDate, formatDateLong } from './format';

const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const pct = (v) => `${Number(v).toFixed(1).replace('.', ',')} %`;
const plain = (s) => String(s).replace(/[\u202f\u00a0]/g, ' ');

async function loadPdf() {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  return { jsPDF, autoTable: autoTableModule.default };
}

export async function generateReportPdf(report, { title = 'Rapport de présence' } = {}) {
  const { jsPDF, autoTable } = await loadPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;

  // En-tête
  doc.setFillColor(...rgb(palette.deepNavy)); doc.rect(0, 0, W, 108, 'F');
  doc.setFillColor(...rgb(palette.blueHorizon)); doc.rect(0, 108, W, 5, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text('Horizon Présence', M, 50);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...rgb(palette.softBlue));
  doc.text(report.school.name, M, 70);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(255, 255, 255);
  doc.text(title, W - M, 50, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...rgb(palette.softBlue));
  doc.text(`Du ${formatDate(report.range.from)} au ${formatDate(report.range.to)}`, W - M, 68, { align: 'right' });
  doc.text(`${report.classLabel} - Année ${report.academicYear}`, W - M, 84, { align: 'right' });

  // Indicateurs
  const k = report.kpis;
  const boxes = [
    ['Taux de présence', pct(k.rate), palette.blueHorizon], ['Présents', String(k.present), palette.success],
    ['Retards', String(k.late), palette.warning], ['Absents', String(k.absent), palette.error], ['Séances', String(k.sessions), palette.deepNavy],
  ];
  const gap = 10; const bw = (W - M * 2 - gap * 4) / 5;
  boxes.forEach(([label, value, color], i) => {
    const x = M + i * (bw + gap);
    doc.setFillColor(...rgb(palette.lightBlue)); doc.roundedRect(x, 134, bw, 62, 8, 8, 'F');
    doc.setFillColor(...rgb(color)); doc.roundedRect(x, 134, 4, 62, 2, 2, 'F');
    doc.setTextColor(...rgb(palette.neutral)); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(label, x + 14, 154);
    doc.setTextColor(...rgb(palette.deepNavy)); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text(value, x + 14, 180);
  });

  const head = { fillColor: rgb(palette.deepNavy), textColor: 255, fontStyle: 'bold', fontSize: 9 };
  const common = { theme: 'grid', styles: { font: 'helvetica', fontSize: 9, cellPadding: 6, lineColor: rgb(palette.border), lineWidth: 0.5, textColor: rgb(palette.deepNavy) }, headStyles: head, alternateRowStyles: { fillColor: rgb(palette.paleBlue) }, margin: { left: M, right: M } };
  const section = (text, y) => { doc.setTextColor(...rgb(palette.deepNavy)); doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.text(text, M, y); };

  let y = 226;
  section('Présence par classe', y);
  autoTable(doc, { ...common, startY: y + 8, head: [['Classe', 'Séances', 'Présents', 'Retards', 'Absents', 'Taux']],
    body: report.byClass.map((c) => [c.name, c.sessions, c.present, c.late, c.absent, pct(c.rate)]) });
  y = doc.lastAutoTable.finalY + 26;

  if (report.weekly.length) {
    section('Évolution hebdomadaire', y);
    autoTable(doc, { ...common, startY: y + 8, head: [['Semaine', 'Séances', 'Retards', 'Absents', 'Taux']],
      body: report.weekly.map((w) => [w.label, w.sessions, w.late, w.absent, pct(w.rate)]) });
    y = doc.lastAutoTable.finalY + 26;
  }
  if (y > H - 180) { doc.addPage(); y = 60; }
  section('Élèves les plus absents', y);
  autoTable(doc, { ...common, startY: y + 8, head: [['Élève', 'Matricule', 'Classe', 'Absences', 'Retards', 'Taux']],
    body: report.byStudent.slice(0, 15).map((s) => [s.name, s.matricule, s.className, s.absent, s.late, pct(s.rate)]) });

  // Pieds de page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...rgb(palette.border)); doc.line(M, H - 44, W - M, H - 44);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...rgb(palette.neutral));
    doc.text(plain(`Document de démonstration - données simulées - généré le ${formatDateLong(new Date())}`), M, H - 28);
    doc.text(`Page ${p} / ${pages}`, W - M, H - 28, { align: 'right' });
  }
  doc.save(`rapport-presence-${report.range.from}-${report.range.to}.pdf`);
}

/** Pièce justificative factice (aucun vrai fichier n'est stocké dans la démonstration). */
export async function downloadPlaceholderDocument(name, request) {
  const { jsPDF } = await loadPdf();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFillColor(...rgb(palette.deepNavy)); doc.rect(0, 0, 595, 90, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('Horizon Présence', 40, 52);
  doc.setTextColor(...rgb(palette.deepNavy)); doc.setFontSize(14); doc.text(plain(name), 40, 140);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
  doc.text(plain(`Pièce justificative de ${request.studentName}`), 40, 170);
  doc.text(plain(`Absence du ${formatDate(request.absenceDate)}`), 40, 190);
  doc.setTextColor(...rgb(palette.neutral));
  doc.text('Ce document est un exemple généré par la version de démonstration.', 40, 230);
  doc.text("Dans l'application réelle, le fichier déposé par le parent serait téléchargé ici.", 40, 248);
  doc.save(`${name.replace(/\.[^.]+$/, '')}-demo.pdf`);
}
