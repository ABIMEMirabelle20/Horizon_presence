import { Link } from 'react-router-dom';
import { ClipboardCheck, TriangleAlert } from 'lucide-react';
import {
  enseignant, classes, emploiDuTemps, prochainCours,
  getClasse, tauxMoyen, elevesASurveiller, SEUIL_ALERTE,
} from '../../data/teacherMock';
import './TeacherDashboard.css';

export default function TeacherDashboard() {
  const tousLesEleves = classes.flatMap((c) => c.etudiants);
  const prochaine = getClasse(prochainCours.classeId);
  const alertes = elevesASurveiller();

  return (
    <div>
      <section className="teacher-home__welcome">
        <h1>Espace enseignant</h1>
        <p>Bienvenue, {enseignant.titre} {enseignant.nom}</p>
      </section>

      <section className="teacher-home__stats">
        <div className="teacher-card">
          <div className="teacher-card__label">Classes</div>
          <div className="teacher-card__value">{classes.length}</div>
        </div>
        <div className="teacher-card">
          <div className="teacher-card__label">Élèves suivis</div>
          <div className="teacher-card__value">{tousLesEleves.length}</div>
        </div>
        <div className="teacher-card">
          <div className="teacher-card__label">Cours par semaine</div>
          <div className="teacher-card__value">{emploiDuTemps.length}</div>
        </div>
        <div className="teacher-card teacher-card--success">
          <div className="teacher-card__label">Présence moyenne</div>
          <div className="teacher-card__value">{tauxMoyen(tousLesEleves)}%</div>
        </div>
      </section>

      <section className="teacher-card teacher-card--primary teacher-home__next">
        <div>
          <div className="teacher-card__label">Prochain cours</div>
          <div className="teacher-card__value">{prochaine.matiere}</div>
          <p>
            {prochainCours.jour} · {prochainCours.horaire} · {prochainCours.salle} · Classe {prochaine.nom}
          </p>
        </div>
        <Link className="teacher-home__btn" to="/teacher/appel">
          <ClipboardCheck size={18} /> Faire l'appel
        </Link>
      </section>

      <section className="teacher-card teacher-home__alerts">
        <h2>
          <TriangleAlert size={18} /> Élèves à surveiller
        </h2>
        <p className="teacher-home__hint">
          Élèves absents à au moins {SEUIL_ALERTE} cours consécutifs.
        </p>
        {alertes.length === 0 ? (
          <p className="teacher-home__empty">Aucune alerte pour le moment.</p>
        ) : (
          <ul className="teacher-home__list">
            {alertes.map((e) => (
              <li key={e.id}>
                <div>
                  <strong>{e.prenom} {e.nom}</strong>
                  <span> · {e.classe} · {e.matricule}</span>
                </div>
                <span className="badge badge--absent">
                  {e.absencesConsecutives} absences consécutives
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
