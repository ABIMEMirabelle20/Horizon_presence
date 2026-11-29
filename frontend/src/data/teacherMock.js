// Données de démonstration de l'espace enseignant (à remplacer par l'API plus tard).
// Cohérent avec la partie élève : Dr. Mensah enseigne les Probabilités à la classe L2-IA,
// Jeudi 08h – 10h, Salle 4 (le prochain cours affiché côté élève).

export const enseignant = {
  id: 1,
  titre: 'Dr.',
  prenom: 'Koffi',
  nom: 'Mensah',
  email: 'k.mensah@ifri.uac.bj',
  telephone: '+229 01 95 00 00 00',
  departement: 'Intelligence Artificielle',
  matricule: 'ENS-0042',
};

export const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
export const creneaux = ['08h – 10h', '10h – 12h', '14h – 16h', '16h – 18h'];

// Nombre d'absences consécutives à partir duquel un élève est signalé
export const SEUIL_ALERTE = 3;

// couleur : 'blue' | 'teal' | 'sky'  (mêmes couleurs que l'emploi du temps élève)
// statut d'un chapitre : 'termine' | 'en_cours' | 'a_venir'
export const classes = [
  {
    id: 'l2-ia',
    nom: 'L2-IA',
    niveau: 'L2',
    filiere: 'Intelligence Artificielle',
    matiere: 'Probabilités',
    couleur: 'blue',
    etudiants: [
      { id: 1, matricule: 'IFRI-2025-0142', nom: 'Houessou', prenom: 'Élève', taux: 93, absencesConsecutives: 0 },
      { id: 2, matricule: 'IFRI-2025-0101', nom: 'Adjovi', prenom: 'Carine', taux: 97, absencesConsecutives: 0 },
      { id: 3, matricule: 'IFRI-2025-0108', nom: 'Kpadonou', prenom: 'Landry', taux: 88, absencesConsecutives: 1 },
      { id: 4, matricule: 'IFRI-2025-0115', nom: 'Dossou', prenom: 'Mireille', taux: 95, absencesConsecutives: 0 },
      { id: 5, matricule: 'IFRI-2025-0123', nom: 'Sossou', prenom: 'Rodrigue', taux: 76, absencesConsecutives: 3 },
      { id: 6, matricule: 'IFRI-2025-0131', nom: 'Tchibozo', prenom: 'Aïcha', taux: 91, absencesConsecutives: 0 },
      { id: 7, matricule: 'IFRI-2025-0137', nom: 'Gnonlonfoun', prenom: 'Ismaël', taux: 84, absencesConsecutives: 1 },
      { id: 8, matricule: 'IFRI-2025-0150', nom: 'Fassinou', prenom: 'Prisca', taux: 98, absencesConsecutives: 0 },
    ],
    programme: [
      { id: 1, titre: 'Rappels de dénombrement', heures: 4, statut: 'termine' },
      { id: 2, titre: 'Espaces probabilisés et probabilités conditionnelles', heures: 6, statut: 'termine' },
      { id: 3, titre: 'Variables aléatoires discrètes', heures: 8, statut: 'termine' },
      { id: 4, titre: 'Variables aléatoires continues', heures: 8, statut: 'en_cours' },
      { id: 5, titre: 'Lois usuelles', heures: 6, statut: 'a_venir' },
      { id: 6, titre: 'Théorèmes limites', heures: 4, statut: 'a_venir' },
    ],
  },
  {
    id: 'l3-ia',
    nom: 'L3-IA',
    niveau: 'L3',
    filiere: 'Intelligence Artificielle',
    matiere: 'Statistiques',
    couleur: 'teal',
    etudiants: [
      { id: 11, matricule: 'IFRI-2024-0033', nom: 'Hounkpatin', prenom: 'Séraphin', taux: 90, absencesConsecutives: 0 },
      { id: 12, matricule: 'IFRI-2024-0041', nom: 'Agbodjan', prenom: 'Nadège', taux: 94, absencesConsecutives: 0 },
      { id: 13, matricule: 'IFRI-2024-0047', nom: 'Zinsou', prenom: 'Cédric', taux: 81, absencesConsecutives: 2 },
      { id: 14, matricule: 'IFRI-2024-0052', nom: 'Akpovi', prenom: 'Judith', taux: 96, absencesConsecutives: 0 },
      { id: 15, matricule: 'IFRI-2024-0058', nom: 'Bocco', prenom: 'Théodore', taux: 72, absencesConsecutives: 4 },
      { id: 16, matricule: 'IFRI-2024-0063', nom: 'Lokonon', prenom: 'Esther', taux: 89, absencesConsecutives: 0 },
    ],
    programme: [
      { id: 1, titre: 'Statistique descriptive', heures: 4, statut: 'termine' },
      { id: 2, titre: 'Estimation ponctuelle', heures: 6, statut: 'termine' },
      { id: 3, titre: 'Intervalles de confiance', heures: 6, statut: 'termine' },
      { id: 4, titre: "Tests d'hypothèses", heures: 8, statut: 'en_cours' },
      { id: 5, titre: 'Régression linéaire', heures: 8, statut: 'a_venir' },
      { id: 6, titre: "Introduction à l'ANOVA", heures: 4, statut: 'a_venir' },
    ],
  },
  {
    id: 'l1-ia',
    nom: 'L1-IA',
    niveau: 'L1',
    filiere: 'Intelligence Artificielle',
    matiere: "Mathématiques pour l'IA",
    couleur: 'sky',
    etudiants: [
      { id: 21, matricule: 'IFRI-2026-0201', nom: 'Ahouansou', prenom: 'Wilfried', taux: 92, absencesConsecutives: 0 },
      { id: 22, matricule: 'IFRI-2026-0208', nom: 'Gbaguidi', prenom: 'Sandra', taux: 87, absencesConsecutives: 1 },
      { id: 23, matricule: 'IFRI-2026-0215', nom: 'Houessou', prenom: 'Grace', taux: 89, absencesConsecutives: 3 },
      { id: 24, matricule: 'IFRI-2026-0222', nom: 'Tognon', prenom: 'Bénédicte', taux: 95, absencesConsecutives: 0 },
      { id: 25, matricule: 'IFRI-2026-0230', nom: 'Yovo', prenom: 'Emmanuel', taux: 79, absencesConsecutives: 2 },
      { id: 26, matricule: 'IFRI-2026-0237', nom: 'Ayivi', prenom: 'Flora', taux: 93, absencesConsecutives: 0 },
    ],
    programme: [
      { id: 1, titre: 'Ensembles et applications', heures: 4, statut: 'termine' },
      { id: 2, titre: 'Suites et limites', heures: 6, statut: 'termine' },
      { id: 3, titre: 'Fonctions et dérivées', heures: 8, statut: 'en_cours' },
      { id: 4, titre: 'Intégrales', heures: 8, statut: 'a_venir' },
      { id: 5, titre: 'Calcul matriciel', heures: 6, statut: 'a_venir' },
    ],
  },
];

export const emploiDuTemps = [
  { jour: 'Lundi', creneau: '10h – 12h', classeId: 'l2-ia', salle: 'Salle 4' },
  { jour: 'Lundi', creneau: '14h – 16h', classeId: 'l3-ia', salle: 'Salle 9' },
  { jour: 'Mardi', creneau: '08h – 10h', classeId: 'l1-ia', salle: 'Salle 3' },
  { jour: 'Mercredi', creneau: '14h – 16h', classeId: 'l2-ia', salle: 'Salle 4' },
  { jour: 'Jeudi', creneau: '08h – 10h', classeId: 'l2-ia', salle: 'Salle 4' },
  { jour: 'Jeudi', creneau: '14h – 16h', classeId: 'l3-ia', salle: 'Salle 9' },
  { jour: 'Vendredi', creneau: '08h – 10h', classeId: 'l1-ia', salle: 'Salle 3' },
];

export const prochainCours = { classeId: 'l2-ia', jour: 'Jeudi', horaire: '08h – 10h', salle: 'Salle 4' };

// ---------- Fonctions utilitaires ----------

export const getClasse = (id) => classes.find((c) => c.id === id);

// Pourcentage d'avancement d'un programme (heures des chapitres terminés / heures totales)
export const progression = (programme) => {
  const total = programme.reduce((s, ch) => s + ch.heures, 0);
  const faites = programme.filter((ch) => ch.statut === 'termine').reduce((s, ch) => s + ch.heures, 0);
  return total === 0 ? 0 : Math.round((faites / total) * 100);
};

export const tauxMoyen = (etudiants) =>
  etudiants.length === 0
    ? 0
    : Math.round(etudiants.reduce((s, e) => s + e.taux, 0) / etudiants.length);

// Élèves ayant atteint le seuil d'absences consécutives, toutes classes confondues
export const elevesASurveiller = () =>
  classes.flatMap((c) =>
    c.etudiants
      .filter((e) => e.absencesConsecutives >= SEUIL_ALERTE)
      .map((e) => ({ ...e, classe: c.nom }))
  );

// Classe de badge selon le taux de présence
export const badgeTaux = (taux) =>
  taux >= 90 ? 'badge--present' : taux >= 80 ? 'badge--retard' : 'badge--absent';
