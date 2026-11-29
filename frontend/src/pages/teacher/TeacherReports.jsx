import { useState } from 'react';
import { Printer } from 'lucide-react';
import { classes, getClasse, enseignant, badgeTaux } from '../../data/teacherMock';
import { historiqueAppels } from '../../data/appelMock';
import './TeacherReports.css';

const aujourdhui = new Date().toLocaleDateString('fr-CA'); // AAAA-MM-JJ

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

export default function TeacherReports() {
  const [classeId, setClasseId] = useState(classes[0].id);
  const [du, setDu] = useState('2026-11-01');
  const [au, setAu] = useState(aujourdhui);

  const classe = getClasse(classeId);
  const periodeValide = du && au && du <= au;

  const seances = periodeValide
    ? historiqueAppels
        .filter((s) => s.classeId === classeId && s.date >= du && s.date <= au)
        .sort((a, b) => a.date.localeCompare(b.date) || a.creneau.localeCompare(b.creneau))
    : [];

  const lignes = classe.etudiants
    .map((e) => {
      const abs = seances.filter((s) => s.absents.includes(e.id)).length;
      const ret = seances.filter((s) => s.retards.includes(e.id)).length;
      const pres = seances.length - abs - ret;
      const taux = seances.length === 0 ? null : Math.round(((pres + ret) / seances.length) * 100);
      return { ...e, abs, ret, pres, taux };
    })
    .sort((a, b) => a.nom.localeCompare(b.nom));

  const avecTaux = lignes.filter((l) => l.taux !== null);
  const tauxMoyenPeriode = avecTaux.length
    ? Math.round(avecTaux.reduce((s, l) => s + l.taux, 0) / avecTaux.length)
    : null;
  const totalAbsences = lignes.reduce((s, l) => s + l.abs, 0);

  const exporterPdf = () => {
    const ancienTitre = document.title;
    document.title = `Rapport-presence-${classe.nom}-${du}_${au}`; // devient le nom du fichier PDF
    window.print();
    document.title = ancienTitre;
  };

  return (
    <div className="treports">
      <h1 className="treports__noprint">Mes rapports</h1>
      <p className="treports__subtitle treports__noprint">
        Rapports de présence par classe, exportables en PDF.
      </p>

      <section className="treports__card treports__noprint">
        <div className="treports__filters">
          <label className="treports__field">
            Classe
            <select value={classeId} onChange={(e) => setClasseId(e.target.value)}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.nom} · {c.matiere}</option>
              ))}
            </select>
          </label>
          <label className="treports__field">
            Du
            <input type="date" value={du} max={au || undefined} onChange={(e) => setDu(e.target.value)} />
          </label>
          <label className="treports__field">
            Au
            <input type="date" value={au} min={du || undefined} onChange={(e) => setAu(e.target.value)} />
          </label>
          <button className="treports__btn" onClick={exporterPdf} disabled={seances.length === 0}>
            <Printer size={18} /> Exporter en PDF
          </button>
        </div>
        {!periodeValide && (
          <p className="treports__error">La date de fin doit être après la date de début.</p>
        )}
        <p className="treports__hint">
          Dans la fenêtre d'impression, choisissez « Enregistrer au format PDF » comme imprimante.
        </p>
      </section>

      {/* En-tête visible uniquement sur le PDF imprimé */}
      <div className="treports__printhead">
        <h1>Horizon Présence · Rapport de présence</h1>
        <p>
          Classe {classe.nom} · {classe.matiere} · {enseignant.titre} {enseignant.nom}
        </p>
        <p>
          Période : du {formatDate(du)} au {formatDate(au)} · édité le {formatDate(aujourdhui)}
        </p>
      </div>

      <section className="treports__stats">
        <div className="treports__stat">
          <div className="treports__stat-label">Séances</div>
          <div className="treports__stat-value">{seances.length}</div>
        </div>
        <div className="treports__stat">
          <div className="treports__stat-label">Élèves</div>
          <div className="treports__stat-value">{classe.etudiants.length}</div>
        </div>
        <div className="treports__stat treports__stat--success">
          <div className="treports__stat-label">Présence moyenne</div>
          <div className="treports__stat-value">{tauxMoyenPeriode === null ? '—' : `${tauxMoyenPeriode}%`}</div>
        </div>
        <div className="treports__stat treports__stat--danger">
          <div className="treports__stat-label">Absences cumulées</div>
          <div className="treports__stat-value">{totalAbsences}</div>
        </div>
      </section>

      <section className="treports__card">
        <h2>Présence par élève</h2>
        {seances.length === 0 ? (
          <p className="treports__empty">Aucune séance enregistrée sur cette période.</p>
        ) : (
          <div className="treports__wrapper">
            <table className="treports__table">
              <thead>
                <tr>
                  <th>Matricule</th>
                  <th>Élève</th>
                  <th>Présences</th>
                  <th>Retards</th>
                  <th>Absences</th>
                  <th>Taux</th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l) => (
                  <tr key={l.id}>
                    <td>{l.matricule}</td>
                    <td>{l.nom} {l.prenom}</td>
                    <td>{l.pres}</td>
                    <td>{l.ret}</td>
                    <td>{l.abs}</td>
                    <td><span className={`badge ${badgeTaux(l.taux)}`}>{l.taux}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {seances.length > 0 && (
        <section className="treports__card">
          <h2>Détail des séances</h2>
          <div className="treports__wrapper">
            <table className="treports__table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Créneau</th>
                  <th>Présents</th>
                  <th>Retards</th>
                  <th>Absents</th>
                </tr>
              </thead>
              <tbody>
                {seances.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDate(s.date)}</td>
                    <td>{s.creneau}</td>
                    <td>{classe.etudiants.length - s.absents.length - s.retards.length}</td>
                    <td>{s.retards.length}</td>
                    <td>{s.absents.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
