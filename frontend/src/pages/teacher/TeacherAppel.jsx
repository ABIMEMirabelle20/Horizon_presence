import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Bell, Check, CheckCircle2, Clock, RefreshCw, UserX } from 'lucide-react';
import { enseignant, emploiDuTemps, prochainCours, getClasse } from '../../data/teacherMock';
import {
  creerSeanceQr, getCodeManuel, publierSeance, retirerSeance, enregistrerAppel,
} from '../../data/appelMock';
import './TeacherAppel.css';

const MODE_DEMO = true; // passer à false pour masquer le panneau de démonstration

const STATUTS = [
  { value: 'present', label: 'Présent', Icon: Check },
  { value: 'retard', label: 'Retard', Icon: Clock },
  { value: 'absent', label: 'Absent', Icon: UserX },
];

const formatTemps = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
};

const dateAujourdhui = () => new Date().toLocaleDateString('fr-CA'); // AAAA-MM-JJ

const dateLongue = () =>
  new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Contenu publié pour la partie élève (même structure que la séance de scanMock.js)
const versSeancePubliee = (appel) => {
  const classe = getClasse(appel.classeId);
  return {
    id: appel.qr.id,
    matiere: classe.matiere,
    salle: appel.salle,
    enseignant: `${enseignant.titre} ${enseignant.nom}`,
    creneau: appel.creneau,
    debut: appel.qr.debut,
    finValidite: appel.qr.finValidite,
    token: appel.qr.token,
  };
};

export default function TeacherAppel() {
  const indexProchain = emploiDuTemps.findIndex(
    (c) =>
      c.classeId === prochainCours.classeId &&
      c.jour === prochainCours.jour &&
      c.creneau === prochainCours.horaire
  );

  const [choix, setChoix] = useState(Math.max(0, indexProchain));
  const [appel, setAppel] = useState(null);      // appel en cours (null = aucun)
  const [statuts, setStatuts] = useState({});    // { idÉlève: 'present' | 'retard' | 'absent' }
  const [mode, setMode] = useState('qr');
  const [now, setNow] = useState(() => Date.now());
  const [confirmer, setConfirmer] = useState(false);
  const [resultat, setResultat] = useState(null);

  // Le chronomètre tourne tant qu'un appel est ouvert
  useEffect(() => {
    if (!appel) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [appel]);

  // Si l'enseignant quitte la page, la séance publiée est retirée
  useEffect(() => () => retirerSeance(), []);

  const classe = appel ? getClasse(appel.classeId) : null;

  const ouvrir = () => {
    const cours = emploiDuTemps[choix];
    const id = Date.now();
    const nouvelAppel = {
      id,
      classeId: cours.classeId,
      jour: cours.jour,
      creneau: cours.creneau,
      salle: cours.salle,
      date: dateAujourdhui(),
      qr: creerSeanceQr(id),
    };
    publierSeance(versSeancePubliee(nouvelAppel));
    setAppel(nouvelAppel);
    setStatuts({});
    setMode('qr');
    setNow(Date.now());
    setConfirmer(false);
    setResultat(null);
  };

  const regenererQr = () => {
    const maj = { ...appel, qr: creerSeanceQr(appel.id) };
    publierSeance(versSeancePubliee(maj));
    setAppel(maj);
    setNow(Date.now());
  };

  const marquer = (idEleve, statut) =>
    setStatuts((prev) => {
      const suivant = { ...prev };
      if (suivant[idEleve] === statut) delete suivant[idEleve];
      else suivant[idEleve] = statut;
      return suivant;
    });

  const toutMarquerPresent = () =>
    setStatuts((prev) => {
      const suivant = { ...prev };
      for (const e of classe.etudiants) if (!suivant[e.id]) suivant[e.id] = 'present';
      return suivant;
    });

  // Démonstration : un élève « scanne » le QR code (le premier non marqué passe présent)
  const simulerScan = () => {
    const eleve = classe.etudiants.find((e) => !statuts[e.id]);
    if (eleve) setStatuts((prev) => ({ ...prev, [eleve.id]: 'present' }));
  };

  const annuler = () => {
    retirerSeance();
    setAppel(null);
    setStatuts({});
    setConfirmer(false);
  };

  const cloturer = () => {
    const absents = [];
    const retards = [];
    for (const e of classe.etudiants) {
      const s = statuts[e.id];
      if (s === 'retard') retards.push(e.id);
      else if (s !== 'present') absents.push(e.id); // non marqué = absent
    }
    enregistrerAppel({
      id: appel.id, date: appel.date, classeId: appel.classeId,
      creneau: appel.creneau, absents, retards,
    });
    retirerSeance();
    setResultat({
      classe: classe.nom,
      matiere: classe.matiere,
      creneau: appel.creneau,
      presents: classe.etudiants.length - absents.length - retards.length,
      retards: retards.length,
      absents: absents.length,
      notifies: classe.etudiants.filter((e) => absents.includes(e.id)),
    });
    setAppel(null);
    setStatuts({});
    setConfirmer(false);
  };

  const demanderCloture = () => {
    if (restants > 0 && !confirmer) return setConfirmer(true);
    cloturer();
  };

  // Compteurs
  const comptes = { present: 0, retard: 0, absent: 0 };
  if (classe) for (const e of classe.etudiants) if (statuts[e.id]) comptes[statuts[e.id]]++;
  const restants = classe ? classe.etudiants.length - comptes.present - comptes.retard - comptes.absent : 0;

  // ----- Appel clôturé : résumé -----
  if (resultat) {
    return (
      <div>
        <h1>Faire l'appel</h1>
        <section className="tappel__card tappel__done">
          <CheckCircle2 size={56} />
          <h2>Appel clôturé</h2>
          <p>{resultat.matiere} · {resultat.classe} · {resultat.creneau}</p>
          <div className="tappel__summary">
            <span className="badge badge--present">{resultat.presents} présents</span>
            <span className="badge badge--retard">{resultat.retards} retards</span>
            <span className="badge badge--absent">{resultat.absents} absents</span>
          </div>
          {resultat.notifies.length > 0 && (
            <p className="tappel__notified">
              <Bell size={16} /> Les parents de {resultat.notifies.map((e) => `${e.prenom} ${e.nom}`).join(', ')}{' '}
              seront prévenus automatiquement.
            </p>
          )}
          <div className="tappel__actions tappel__actions--center">
            <button className="tappel__btn" onClick={() => setResultat(null)}>Nouvel appel</button>
            <Link className="tappel__btn tappel__btn--ghost" to="/teacher/rapports">Voir les rapports</Link>
          </div>
        </section>
      </div>
    );
  }

  // ----- Aucun appel ouvert : ouverture de la liste de présence -----
  if (!appel) {
    return (
      <div>
        <h1>Faire l'appel</h1>
        <p className="tappel__subtitle">Ouvrez la liste de présence d'un de vos cours.</p>

        <section className="tappel__card">
          <h2>Ouvrir une liste de présence</h2>
          <label className="tappel__field">
            Cours concerné
            <select value={choix} onChange={(e) => setChoix(Number(e.target.value))}>
              {emploiDuTemps.map((c, i) => {
                const cl = getClasse(c.classeId);
                return (
                  <option key={`${c.jour}-${c.creneau}`} value={i}>
                    {c.jour} · {c.creneau} · {cl.nom} · {cl.matiere}
                  </option>
                );
              })}
            </select>
          </label>
          <p className="tappel__hint">Date de l'appel : {dateLongue()}</p>
          <button className="tappel__btn" onClick={ouvrir}>Ouvrir l'appel</button>
        </section>
      </div>
    );
  }

  // ----- Appel en cours -----
  const restantQr = appel.qr.finValidite - now;
  const expiree = restantQr <= 0;
  const codeManuel = getCodeManuel(appel.qr, now);

  return (
    <div>
      <h1>Faire l'appel</h1>
      <p className="tappel__subtitle">Ne quittez pas cette page avant de clôturer l'appel.</p>

      <section className="tappel__card">
        <div className="tappel__course">
          <div>
            <div className="tappel__course-name">{classe.matiere}</div>
            <p className="tappel__course-meta">
              {classe.nom} · {appel.jour} {appel.creneau} · {appel.salle} · {dateLongue()}
            </p>
          </div>
          <div className="tappel__counters">
            <span className="badge badge--present">{comptes.present} présents</span>
            <span className="badge badge--retard">{comptes.retard} retards</span>
            <span className="badge badge--absent">{comptes.absent} absents</span>
            <span className="badge tappel__badge--rest">{restants} non marqués</span>
          </div>
        </div>
      </section>

      <section className="tappel__card">
        <div className="tappel__tabs">
          <button
            className={`tappel__tab${mode === 'qr' ? ' tappel__tab--active' : ''}`}
            onClick={() => setMode('qr')}
          >
            QR code
          </button>
          <button
            className={`tappel__tab${mode === 'liste' ? ' tappel__tab--active' : ''}`}
            onClick={() => setMode('liste')}
          >
            Liste à cocher
          </button>
        </div>

        {mode === 'qr' ? (
          <div className="tappel__qr">
            <div className="tappel__qr-box">
              {expiree ? (
                <div className="tappel__qr-expired">QR code expiré</div>
              ) : (
                <QRCodeSVG value={appel.qr.token} size={200} />
              )}
            </div>
            <div className="tappel__qr-info">
              <span className={`tappel__timer${expiree ? ' tappel__timer--expired' : ''}`}>
                {expiree ? 'Session expirée' : `Valide encore ${formatTemps(restantQr)}`}
              </span>
              {expiree ? (
                <button className="tappel__btn" onClick={regenererQr}>
                  <RefreshCw size={16} /> Régénérer le QR code
                </button>
              ) : (
                <>
                  <p>Les élèves scannent ce QR code depuis leur espace (menu « Scanner »), ou saisissent le code à 6 chiffres :</p>
                  <div className="tappel__code">{codeManuel.code}</div>
                  <p className="tappel__hint">Le code change toutes les 40 s · prochain changement dans {formatTemps(codeManuel.expireDans)}</p>
                </>
              )}
            </div>
          </div>
        ) : (
          <p className="tappel__hint">
            Cochez le statut de chaque élève dans la liste ci-dessous. Un élève non marqué est compté absent à la clôture.
          </p>
        )}

        {MODE_DEMO && mode === 'qr' && (
          <div className="tappel__demo">
            <strong>Mode démo (à supprimer plus tard)</strong>
            <button
              className="tappel__btn tappel__btn--ghost"
              onClick={simulerScan}
              disabled={expiree || restants === 0}
            >
              Simuler le scan d'un élève
            </button>
          </div>
        )}
      </section>

      <section className="tappel__card">
        <div className="tappel__toolbar">
          <h2>Liste de présence · {classe.nom}</h2>
          <button className="tappel__btn tappel__btn--ghost" onClick={toutMarquerPresent} disabled={restants === 0}>
            Tout marquer présent
          </button>
        </div>
        <div className="tappel__wrapper">
          <table className="tappel__table">
            <thead>
              <tr>
                <th>Matricule</th>
                <th>Élève</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {[...classe.etudiants].sort((a, b) => a.nom.localeCompare(b.nom)).map((e) => (
                <tr key={e.id}>
                  <td>{e.matricule}</td>
                  <td>{e.nom} {e.prenom}</td>
                  <td>
                    <div className="tappel__status">
                      {STATUTS.map(({ value, label, Icon }) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={statuts[e.id] === value}
                          className={`tappel__check tappel__check--${value}${statuts[e.id] === value ? ' tappel__check--on' : ''}`}
                          onClick={() => marquer(e.id, value)}
                        >
                          <Icon size={14} /> {label}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {confirmer && (
          <p className="tappel__confirm">
            {restants} élève{restants > 1 ? 's' : ''} non marqué{restants > 1 ? 's' : ''} seront comptés absents.
            Cliquez de nouveau sur « Clôturer l'appel » pour confirmer.
          </p>
        )}

        <div className="tappel__actions">
          <button className="tappel__btn" onClick={demanderCloture}>Clôturer l'appel</button>
          <button className="tappel__btn tappel__btn--ghost" onClick={annuler}>Annuler l'appel</button>
        </div>
      </section>
    </div>
  );
}
