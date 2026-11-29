import { jours, creneaux, emploiDuTemps, classes, getClasse, enseignant } from '../../data/teacherMock';
import './TeacherSchedule.css';

const findCours = (jour, creneau) =>
  emploiDuTemps.find((c) => c.jour === jour && c.creneau === creneau);

export default function TeacherSchedule() {
  return (
    <div>
      <h1>Mon emploi du temps</h1>
      <p className="tschedule__subtitle">
        {enseignant.titre} {enseignant.nom} · {emploiDuTemps.length} cours par semaine
      </p>

      <div className="tschedule__legend">
        {classes.map((c) => (
          <span key={c.id} className={`tschedule__chip tschedule__course--${c.couleur}`}>
            {c.nom} · {c.matiere}
          </span>
        ))}
      </div>

      <div className="tschedule__wrapper">
        <table className="tschedule">
          <thead>
            <tr>
              <th />
              {jours.map((j) => <th key={j}>{j}</th>)}
            </tr>
          </thead>
          <tbody>
            {creneaux.map((c) => (
              <tr key={c}>
                <th scope="row">{c}</th>
                {jours.map((j) => {
                  const cours = findCours(j, c);
                  const classe = cours ? getClasse(cours.classeId) : null;
                  return (
                    <td key={j}>
                      {cours ? (
                        <div className={`tschedule__course tschedule__course--${classe.couleur}`}>
                          <strong>{classe.matiere}</strong>
                          <span>{classe.nom} · {cours.salle}</span>
                        </div>
                      ) : (
                        <span className="tschedule__empty">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
