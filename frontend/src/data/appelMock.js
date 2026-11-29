// Logique de l'appel côté enseignant (simulation du serveur).
// Le format du QR code et l'algorithme du code manuel sont IDENTIQUES à ceux de la partie
// élève (scanMock.js) : QR valable 120 s, code à 6 chiffres qui change toutes les 40 s.
// Le jour où un vrai serveur existera, c'est lui qui générera ces valeurs pour les deux côtés.

const VALIDITE_MS = 120 * 1000;
const NB_CODES = 3;
const INTERVALLE_MS = VALIDITE_MS / NB_CODES;

const CLE_SEANCE_ACTIVE = 'horizon-presence:seance-active';

const hash = (str) => {
  let h = 0;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

// Crée une session de QR code pour un appel
export const creerSeanceQr = (id) => {
  const debut = Date.now();
  return {
    id,
    debut,
    finValidite: debut + VALIDITE_MS,
    token: `horizon-presence:${id}:${debut}`, // contenu du QR code
  };
};

// Code manuel (6 chiffres) valable à l'instant t
export const getCodeManuel = (seanceQr, t = Date.now()) => {
  const slot = Math.min(NB_CODES - 1, Math.max(0, Math.floor((t - seanceQr.debut) / INTERVALLE_MS)));
  const finSlot = seanceQr.debut + (slot + 1) * INTERVALLE_MS;
  const code = String(hash(`${seanceQr.id}-${seanceQr.debut}-${slot}`) % 1000000).padStart(6, '0');
  return { code, expireDans: Math.max(0, finSlot - t) };
};

// Publie la séance active pour que la partie élève puisse la lire (même navigateur / même site).
// Sans effet si le stockage est indisponible.
export const publierSeance = (seance) => {
  try {
    localStorage.setItem(CLE_SEANCE_ACTIVE, JSON.stringify(seance));
  } catch {
    /* stockage indisponible : on ignore */
  }
};

export const retirerSeance = () => {
  try {
    localStorage.removeItem(CLE_SEANCE_ACTIVE);
  } catch {
    /* stockage indisponible : on ignore */
  }
};

// ---------- Historique des appels (alimente la page Mes rapports) ----------
// Un appel : { id, date, classeId, creneau, absents: [idÉlève], retards: [idÉlève] }
// Les élèves absents de ces deux listes sont présents.
const appel = (id, date, classeId, creneau, absents = [], retards = []) => ({
  id, date, classeId, creneau, absents, retards,
});

export const historiqueAppels = [
  // L2-IA : Probabilités (lundi, mercredi, jeudi)
  appel(1, '2026-11-16', 'l2-ia', '10h – 12h', [], []),
  appel(2, '2026-11-18', 'l2-ia', '14h – 16h', [3], [6]),
  appel(3, '2026-11-19', 'l2-ia', '08h – 10h', [], [7]),
  appel(4, '2026-11-23', 'l2-ia', '10h – 12h', [5], [6]),
  appel(5, '2026-11-25', 'l2-ia', '14h – 16h', [5], []),
  appel(6, '2026-11-26', 'l2-ia', '08h – 10h', [5, 3, 7], [4]),
  // L3-IA : Statistiques (lundi, jeudi)
  appel(7, '2026-11-16', 'l3-ia', '14h – 16h', [15], []),
  appel(8, '2026-11-19', 'l3-ia', '14h – 16h', [15], [16]),
  appel(9, '2026-11-23', 'l3-ia', '14h – 16h', [15, 13], []),
  appel(10, '2026-11-26', 'l3-ia', '14h – 16h', [15, 13], []),
  // L1-IA : Mathématiques pour l'IA (mardi, vendredi)
  appel(11, '2026-11-17', 'l1-ia', '08h – 10h', [], [21]),
  appel(12, '2026-11-20', 'l1-ia', '08h – 10h', [23], []),
  appel(13, '2026-11-24', 'l1-ia', '08h – 10h', [23, 25], []),
  appel(14, '2026-11-27', 'l1-ia', '08h – 10h', [23, 25, 22], []),
];

// Ajoute un appel clôturé à l'historique (même principe que scanMock côté élève)
export const enregistrerAppel = (a) => {
  historiqueAppels.push(a);
};
