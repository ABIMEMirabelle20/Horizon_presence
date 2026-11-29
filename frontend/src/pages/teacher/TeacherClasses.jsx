import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { classes, getClasse, progression, tauxMoyen, badgeTaux, SEUIL_ALERTE } from '../../data/teacherMock';
import './TeacherClasses.css';

const STATUTS = {
  termine: { label: 'Terminé', badge: 'badge--acceptee' },
  en_cours: { label: 'En cours', badge: 'badge--attente' },
  a_venir: { label: 'À venir', badge: 'tclasses__badge--avenir' },
};

export default function TeacherClasses() {
  const [classeId, setClasseId] = useState(classes[0].id);
  const [recherche, setRecherche] = useState('');
  const [programmes, setProgrammes] = useState(() =>
    Object.fromEntries(classes.map((c) => [c.id, c.programme]))
  );
  const [form, setForm] = useState({ titre: '', heures: '' });
  const [erreur, setErreur] = useState('');

  const classe = getClasse(classeId);
  const programme = programmes[classeId];
  const avancement = progression(programme);

  const terme = recherche.trim().toLowerCase();
  const eleves = classe.etudiants
    .filter((e) => `${e.prenom} ${e.nom} ${e.matricule}`.toLowerCase().includes(terme))
    .sort((a, b) => a.nom.localeCompare(b.nom));

  const changerClasse = (id) => {
    setClasseId(id);
    setRecherche('');
    setForm({ titre: '', heures: '' });
    setErreur('');
  };

  const majProgramme = (fn) =>
    setProgrammes((prev) => ({ ...prev, [classeId]: fn(prev[classeId]) }));

  const changerStatut = (chapitreId, statut) =>
    majProgramme((liste) => liste.map((ch) => (ch.id === chapitreId ? { ...ch, statut } : ch)));

  const supprimer = (chapitreId) =>
    majProgramme((liste) => liste.filter((ch) => ch.id !== chapitreId));

  const ajouter = (e) => {
    e.preventDefault();
    const titre = form.titre.trim();
    const heures = Number(form.heures);
    if (!titre) return setErreur('Le titre du chapitre est obligatoire.');
    if (!Number.isFinite(heures) || heures <= 0) return setErreur("Indique un nombre d'heures valide.");
    majProgramme((liste) => [...liste, { id: Date.now(), titre, heures, statut: 'a_venir' }]);
    setForm({ titre: '', heures: '' });
    setErreur('');
  };

  return (
    <div>
      <h1>Mes classes</h1>
      <p className="tclasses__subtitle">Élèves et programme de cours de chaque classe.</p>

      <div className="tclasses__tabs">
        {classes.map((c) => (
          <button
            key={c.id}
            className={`tclasses__tab${c.id === classeId ? ' tclasses__tab--active' : ''}`}
            onClick={() => changerClasse(c.id)}
          >
            {c.nom}
          </button>
        ))}
      </div>

      <section className="tclasses__card">
        <div className="tclasses__head">
          <div>
            <div className="tclasses__matiere">{classe.matiere}</div>
            <p className="tclasses__meta">
              {classe.niveau} · {classe.filiere} · {classe.etudiants.length} élèves
            </p>
          </div>
          <span className={`badge ${badgeTaux(tauxMoyen(classe.etudiants))}`}>
            Présence moyenne : {tauxMoyen(classe.etudiants)}%
          </span>
        </div>
        <div className="tclasses__progress-label">
          <span>Avancement du programme</span>
          <strong>{avancement}%</strong>
        </div>
        <div className="tclasses__bar">
          <div className="tclasses__bar-fill" style={{ width: `${avancement}%` }} />
        </div>
      </section>

      <section className="tclasses__card">
        <div className="tclasses__toolbar">
          <h2>Liste des élèves</h2>
          <input
            className="tclasses__search"
            type="search"
            placeholder="Rechercher un nom ou un matricule"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
        <div className="tclasses__wrapper">
          {eleves.length === 0 ? (
            <p className="tclasses__empty">Aucun élève trouvé.</p>
          ) : (
            <table className="tclasses__table">
              <thead>
                <tr>
                  <th>Matricule</th>
                  <th>Nom</th>
                  <th>Prénom</th>
                  <th>Présence</th>
                  <th>Alerte</th>
                </tr>
              </thead>
              <tbody>
                {eleves.map((e) => (
                  <tr key={e.id}>
                    <td>{e.matricule}</td>
                    <td>{e.nom}</td>
                    <td>{e.prenom}</td>
                    <td><span className={`badge ${badgeTaux(e.taux)}`}>{e.taux}%</span></td>
                    <td>
                      {e.absencesConsecutives >= SEUIL_ALERTE ? (
                        <span className="badge badge--absent">{e.absencesConsecutives} abs. consécutives</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="tclasses__card">
        <h2>Programme du cours</h2>
        <ul className="tclasses__chapters">
          {programme.map((ch, i) => (
            <li key={ch.id} className="tclasses__chapter">
              <span className="tclasses__num">{i + 1}</span>
              <div className="tclasses__chapter-body">
                <strong>{ch.titre}</strong>
                <span>{ch.heures} h</span>
              </div>
              <span className={`badge ${STATUTS[ch.statut].badge}`}>{STATUTS[ch.statut].label}</span>
              <select
                className="tclasses__select"
                value={ch.statut}
                aria-label={`Statut du chapitre ${ch.titre}`}
                onChange={(e) => changerStatut(ch.id, e.target.value)}
              >
                {Object.entries(STATUTS).map(([valeur, s]) => (
                  <option key={valeur} value={valeur}>{s.label}</option>
                ))}
              </select>
              <button
                className="tclasses__delete"
                onClick={() => supprimer(ch.id)}
                aria-label={`Supprimer le chapitre ${ch.titre}`}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>

        <form className="tclasses__form" onSubmit={ajouter}>
          <input
            className="tclasses__input"
            placeholder="Titre du nouveau chapitre"
            value={form.titre}
            onChange={(e) => setForm({ ...form, titre: e.target.value })}
          />
          <input
            className="tclasses__input tclasses__input--small"
            type="number"
            min="1"
            placeholder="Heures"
            value={form.heures}
            onChange={(e) => setForm({ ...form, heures: e.target.value })}
          />
          <button className="tclasses__btn" type="submit">
            <Plus size={16} /> Ajouter
          </button>
        </form>
        {erreur && <p className="tclasses__error">{erreur}</p>}
      </section>
    </div>
  );
}
