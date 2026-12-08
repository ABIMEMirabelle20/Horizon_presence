/**
 * DONNÉES DE DÉMONSTRATION (SIMULATION)
 * Jeu de données fictif en français généré de façon déterministe.
 * Aucune de ces informations ne provient d'une vraie base de données.
 */
import { addDays, toISODate, startOfToday, toMinutes } from '../utils/format';

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TIME_CELLS = [
  { start: '08:00', end: '10:00' },
  { start: '10:00', end: '12:00' },
  { start: '14:00', end: '16:00' },
  { start: '16:00', end: '18:00' },
];

const teachers = [
  ['t1', 'Dr.', 'Prosper', 'Adégnon', 'Intelligence artificielle'],
  ['t2', 'Dr.', 'Judith', 'Tohou', 'Développement web'],
  ['t3', 'Dr.', 'Eugène', 'Mensah', 'Bases de données'],
  ['t4', 'Dr.', 'Clément', 'Kpadonou', 'Mathématiques'],
  ['t5', 'Pr.', 'Armelle', 'Sossou', 'Apprentissage automatique'],
  ['t6', 'Dr.', 'Florent', 'Gnonlonfoun', 'Réseaux et systèmes'],
  ['t7', 'Dr.', 'Estelle', 'Houessou', 'Génie logiciel'],
  ['t8', 'M.', 'Marc', 'Agbodjan', 'Anglais technique'],
].map(([id, title, firstName, lastName, specialty], i) => ({
  id, title, firstName, lastName, specialty,
  email: `${firstName[0].toLowerCase()}.${lastName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}@horizon-presence.fr`,
  phone: `+229 97 ${10 + i * 7} ${20 + i * 5} ${30 + i * 3}`,
  status: 'active',
}));

const subjects = [
  ['s1', 'Intelligence Artificielle', 'IA101', 4, 'Intelligence artificielle'],
  ['s2', 'Machine Learning', 'ML201', 4, 'Intelligence artificielle'],
  ['s3', 'Développement Web', 'WEB101', 3, 'Génie logiciel'],
  ['s4', 'Bases de Données', 'BDD101', 3, 'Génie logiciel'],
  ['s5', 'Mathématiques Discrètes', 'MAT101', 4, 'Mathématiques'],
  ['s6', 'Probabilités', 'PRO201', 3, 'Mathématiques'],
  ['s7', 'Réseaux', 'RES201', 3, 'Génie logiciel'],
  ['s8', 'Génie Logiciel', 'GL201', 4, 'Génie logiciel'],
  ['s9', 'Algorithmique', 'ALG101', 4, 'Génie logiciel'],
  ['s10', 'IA Avancée', 'IA301', 4, 'Intelligence artificielle'],
  ['s11', 'Projet IA', 'PRJ301', 5, 'Intelligence artificielle'],
  ['s12', 'Anglais technique', 'ANG101', 2, 'Langues'],
].map(([id, name, code, credits, department]) => ({ id, name, code, credits, department }));

const classes = [
  ['c1', 'L1-IA', 'L1', 'Intelligence artificielle', 't4', 'Amphi A'],
  ['c2', 'L2-IA', 'L2', 'Intelligence artificielle', 't1', 'Salle 101'],
  ['c3', 'L3-IA', 'L3', 'Intelligence artificielle', 't5', 'Salle 102'],
  ['c4', 'L1-GL', 'L1', 'Génie logiciel', 't2', 'Amphi B'],
  ['c5', 'L2-GL', 'L2', 'Génie logiciel', 't7', 'Salle 201'],
  ['c6', 'L3-GL', 'L3', 'Génie logiciel', 't3', 'Salle 202'],
].map(([id, name, level, track, mainTeacherId, room]) => ({ id, name, level, track, mainTeacherId, room, academicYear: '2026-2027' }));

// [classe, [[matière, enseignant, nb de séances hebdomadaires], ...]]
const courseSets = {
  c1: [['s9', 't7', 2], ['s5', 't4', 1], ['s4', 't3', 1], ['s12', 't8', 1], ['s1', 't1', 1]],
  c2: [['s10', 't1', 2], ['s6', 't4', 1], ['s3', 't2', 1], ['s4', 't3', 1], ['s12', 't8', 1]],
  c3: [['s10', 't1', 1], ['s2', 't5', 2], ['s11', 't5', 1], ['s6', 't4', 1], ['s7', 't6', 1]],
  c4: [['s9', 't7', 2], ['s3', 't2', 1], ['s5', 't4', 1], ['s12', 't8', 1], ['s4', 't3', 1]],
  c5: [['s8', 't7', 2], ['s7', 't6', 1], ['s3', 't2', 1], ['s6', 't4', 1], ['s4', 't3', 1]],
  c6: [['s8', 't7', 1], ['s7', 't6', 1], ['s2', 't5', 1], ['s11', 't2', 2], ['s12', 't8', 1]],
};

const studentRows = [
  ['Amoussou', 'Grâce', 'F'], ['Dossou', 'Romaric', 'M'], ['Houngbèdji', 'Mireille', 'F'], ['Kouassi', 'Jonathan', 'M'],
  ['Ekoué', 'Sara', 'F'], ['Agossou', 'David', 'M'], ['Mensah', 'Gloria', 'F'], ['Adjovi', 'Fiacre', 'M'],
  ['Tossou', 'Prudence', 'F'], ['Hounkpatin', 'Armand', 'M'], ['Akpo', 'Chimène', 'F'], ['Zinsou', 'Judicaël', 'M'],
  ['Gbaguidi', 'Esther', 'F'], ['Sossou', 'Cédric', 'M'], ['Agbo', 'Nadège', 'F'], ['Bio', 'Hermann', 'M'],
  ['Yaya', 'Flore', 'F'], ['Dansou', 'Ulrich', 'M'], ['Fassinou', 'Estelle', 'F'], ['Lawson', 'Gaspard', 'M'],
  ['Kpadonou', 'Rosine', 'F'], ['Soglo', 'Brice', 'M'], ['Atchadé', 'Murielle', 'F'], ['Dagba', 'Wilfried', 'M'],
  ['Houessou', 'Carine', 'F'], ['Ahouansou', 'Yves', 'M'], ['Tchibozo', 'Aurore', 'F'], ['Gandaho', 'Léa', 'F'],
  ['Boko', 'Parfait', 'M'], ['Zannou', 'Sylvie', 'F'], ['Azonhiho', 'Josué', 'M'], ['Codjia', 'Léonie', 'F'],
  ['Sagbo', 'Rodrigue', 'M'], ['Hounsa', 'Diane', 'F'], ['Medenou', 'Patrick', 'M'], ['Quenum', 'Eunice', 'F'],
  ['Vignon', 'Samuel', 'M'], ['Gnacadja', 'Laure', 'F'], ['Alladaye', 'Dorcas', 'F'], ['Béhanzin', 'Franck', 'M'],
  ['Capo-Chichi', 'Naomie', 'F'], ['Djossou', 'Hugues', 'M'],
];
const parentFirst = ['Marcelline', 'Alphonse', 'Bernadette', 'Théophile', 'Colette', 'Gilbert', 'Honorine', 'Maxime', 'Pascaline', 'Léopold', 'Odette', 'Raymond'];
const rooms = ['Amphi A', 'Amphi B', 'Salle 101', 'Salle 102', 'Salle 201', 'Salle 202', 'Labo Info 1', 'Labo Info 2'];
const labSubjects = new Set(['s2', 's3', 's11', 's4']);
const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z-]/g, '').toLowerCase();

export function buildSeed() {
  const rnd = mulberry32(2026);
  const today = startOfToday();
  const nowTs = Date.now();
  const ago = (minutes) => new Date(nowTs - minutes * 60000).toISOString();

  // ---- Élèves
  const students = studentRows.map(([lastName, firstName, sex], i) => {
    const classId = classes[Math.floor(i / 2) % 6].id;
    const parentName = `${parentFirst[i % parentFirst.length]} ${lastName}`;
    const birthYear = 2002 + Math.floor(rnd() * 5);
    return {
      id: `st${i + 1}`,
      matricule: `HP-26-${String(i + 1).padStart(4, '0')}`,
      lastName, firstName, sex,
      birthDate: `${birthYear}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`,
      email: `${strip(firstName)}.${strip(lastName)}@etudiant.horizon-presence.fr`,
      phone: `+229 96 ${String(10 + Math.floor(rnd() * 89))} ${String(10 + Math.floor(rnd() * 89))} ${String(10 + Math.floor(rnd() * 89))}`,
      address: ['Cotonou, Cadjèhoun', 'Abomey-Calavi, Godomey', 'Cotonou, Fidjrossè', 'Porto-Novo, Ouando', 'Cotonou, Akpakpa'][i % 5],
      classId,
      status: i === 11 || i === 26 ? 'inactive' : 'active',
      parent: {
        name: parentName,
        relation: i % 3 === 0 ? 'Père' : i % 3 === 1 ? 'Mère' : 'Tuteur',
        phone: `+229 97 ${String(10 + Math.floor(rnd() * 89))} ${String(10 + Math.floor(rnd() * 89))} ${String(10 + Math.floor(rnd() * 89))}`,
        email: `${strip(parentName.split(' ')[0])}.${strip(lastName)}@exemple.fr`,
      },
      createdAt: '2026-09-14',
    };
  });

  // ---- Cours
  const courses = [];
  classes.forEach((cl) => {
    courseSets[cl.id].forEach(([subjectId, teacherId, sessionsPerWeek]) => {
      courses.push({ id: `co${courses.length + 1}`, subjectId, classId: cl.id, teacherId, hoursPerWeek: sessionsPerWeek * 2, description: '' });
    });
  });

  // ---- Emploi du temps sans conflit (classe, enseignant, salle)
  const slots = [];
  const busy = (key) => slots.some((s) => key(s));
  courses.forEach((co, ci) => {
    const cl = classes.find((c) => c.id === co.classId);
    const n = co.hoursPerWeek / 2;
    for (let k = 0; k < n; k += 1) {
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const cell = (ci * 7 + k * 9 + attempt * 3) % 20;
        const day = Math.floor(cell / 4) + 1;
        const time = TIME_CELLS[cell % 4];
        const room = labSubjects.has(co.subjectId) && attempt % 2 === 0 ? (ci % 2 ? 'Labo Info 1' : 'Labo Info 2') : cl.room;
        const same = (s) => s.day === day && s.start === time.start;
        if (busy((s) => same(s) && s.classId === co.classId)) continue;
        if (busy((s) => same(s) && s.teacherId === co.teacherId)) continue;
        if (busy((s) => same(s) && s.room === room)) continue;
        // pas deux séances du même cours le même jour
        if (busy((s) => s.courseId === co.id && s.day === day)) continue;
        slots.push({ id: `sl${slots.length + 1}`, classId: co.classId, courseId: co.id, teacherId: co.teacherId, day, start: time.start, end: time.end, room });
        break;
      }
    }
  });

  // ---- Séances de présence (28 derniers jours ouvrés)
  const proneness = {}; // probabilités d'absence et de retard par élève
  students.forEach((s, i) => {
    proneness[s.id] = { absent: 0.05 + rnd() * 0.05, late: 0.03 + rnd() * 0.04 };
    if ([4, 12, 21, 30].includes(i)) proneness[s.id] = { absent: 0.3, late: 0.08 };
    if ([7, 18, 33].includes(i)) proneness[s.id] = { absent: 0.1, late: 0.2 };
  });
  const sessions = [];
  for (let off = 0; off >= -27; off -= 1) {
    const date = addDays(today, off);
    const wd = date.getDay();
    if (wd === 0 || wd === 6) continue;
    slots.filter((sl) => sl.day === wd).forEach((sl) => {
      const records = {};
      students.filter((s) => s.classId === sl.classId && s.status === 'active').forEach((s) => {
        const r = rnd();
        const p = proneness[s.id];
        records[s.id] = r < p.absent ? 'absent' : r < p.absent + p.late ? 'late' : 'present';
      });
      sessions.push({
        id: `se${sessions.length + 1}`, date: toISODate(date), classId: sl.classId, courseId: sl.courseId,
        teacherId: sl.teacherId, start: sl.start, end: sl.end, room: sl.room, status: 'validated', records, corrections: [],
      });
    });
  }
  sessions.sort((a, b) => (a.date === b.date ? toMinutes(b.start) - toMinutes(a.start) : b.date.localeCompare(a.date)));
  if (sessions[8]) {
    const sid = Object.keys(sessions[8].records)[0];
    sessions[8].corrections.push({ id: 'cr1', studentId: sid, from: 'absent', to: 'present', reason: "Erreur de saisie de l'enseignant, présence confirmée par l'émargement papier.", by: 'Clarisse Adjovi', at: ago(60 * 30) });
    sessions[8].records[sid] = 'present';
  }

  // ---- Demandes et plaintes
  const yesterday = toISODate(addDays(today, -1));
  const d = (n) => toISODate(addDays(today, n));
  const requests = [
    { id: 'rq1', type: 'permission', studentId: 'st5', absenceDate: yesterday, reason: "Rendez-vous médical pour un contrôle de routine. L'étudiante ne pouvait pas s'y soustraire.", documents: [{ name: 'certificat-medical.pdf', size: '184 Ko' }], status: 'pending', createdAt: ago(95), courseId: null },
    { id: 'rq2', type: 'complaint', studentId: 'st6', absenceDate: d(-3), reason: "L'étudiant affirme avoir assisté au cours mais figure absent sur la feuille de présence.", documents: [], status: 'processed', createdAt: ago(60 * 26), courseId: courses[0].id, adminComment: 'Vérification faite avec les émargements : la présence a été corrigée.', decidedAt: ago(60 * 20) },
    { id: 'rq3', type: 'permission', studentId: 'st7', absenceDate: d(-2), reason: 'Décès dans la famille proche, déplacement à Parakou pour les obsèques.', documents: [{ name: 'avis-de-deces.pdf', size: '96 Ko' }], status: 'approved', createdAt: ago(60 * 31), courseId: null, adminComment: 'Condoléances de la direction. Absence justifiée.', decidedAt: ago(60 * 28) },
    { id: 'rq4', type: 'permission', studentId: 'st9', absenceDate: d(-4), reason: "Convocation à un entretien consulaire pour une demande de visa d'études.", documents: [{ name: 'convocation.pdf', size: '210 Ko' }, { name: 'passeport-page1.jpg', size: '1,2 Mo' }], status: 'pending', createdAt: ago(60 * 5), courseId: null },
    { id: 'rq5', type: 'permission', studentId: 'st13', absenceDate: d(-6), reason: "Hospitalisation d'urgence, sortie le surlendemain.", documents: [{ name: 'bulletin-hospitalisation.pdf', size: '320 Ko' }], status: 'approved', createdAt: ago(60 * 24 * 5), courseId: null, adminComment: 'Justificatif conforme.', decidedAt: ago(60 * 24 * 4) },
    { id: 'rq6', type: 'permission', studentId: 'st14', absenceDate: d(-8), reason: 'Panne de transport collectif sur le trajet, arrivée tardive puis absence en matinée.', documents: [], status: 'rejected', createdAt: ago(60 * 24 * 7), courseId: null, adminComment: 'Motif insuffisant et aucun justificatif fourni.', decidedAt: ago(60 * 24 * 6) },
    { id: 'rq7', type: 'complaint', studentId: 'st21', absenceDate: d(-5), reason: "Erreur de classe sur la feuille : l'étudiante était dans l'autre groupe de travaux pratiques.", documents: [], status: 'pending', createdAt: ago(60 * 9), courseId: courses[12].id },
    { id: 'rq8', type: 'permission', studentId: 'st22', absenceDate: d(-9), reason: 'Participation à un concours de programmation inter-universitaire à Lomé.', documents: [{ name: 'attestation-concours.pdf', size: '140 Ko' }], status: 'approved', createdAt: ago(60 * 24 * 9), courseId: null, adminComment: "Absence autorisée au titre d'une activité académique.", decidedAt: ago(60 * 24 * 8) },
    { id: 'rq9', type: 'complaint', studentId: 'st30', absenceDate: d(-7), reason: "Le retard enregistré ne correspond pas à l'heure d'arrivée réelle, le portail était fermé.", documents: [], status: 'processed', createdAt: ago(60 * 24 * 6), courseId: courses[8].id, adminComment: 'Retard transformé en présence après contrôle du portail.', decidedAt: ago(60 * 24 * 5) },
    { id: 'rq10', type: 'permission', studentId: 'st35', absenceDate: d(-1), reason: 'Naissance de son enfant, congé exceptionnel de trois jours demandé.', documents: [{ name: 'acte-de-naissance.pdf', size: '150 Ko' }], status: 'pending', createdAt: ago(60 * 3), courseId: null },
  ];

  // ---- Alertes (absences répétées calculées sur 30 jours)
  const absCount = {};
  sessions.forEach((se) => Object.entries(se.records).forEach(([sid, st]) => { if (st === 'absent') absCount[sid] = (absCount[sid] || 0) + 1; }));
  const alerts = Object.entries(absCount)
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([sid, n], i) => {
      const st = students.find((s) => s.id === sid);
      return { id: `al${i + 1}`, kind: 'repeated', studentId: sid, classId: st.classId, count: n, periodDays: 30, status: i > 3 ? 'handled' : 'open', note: i > 3 ? 'Parent contacté par téléphone, rendez-vous fixé.' : '', createdAt: ago(60 * (3 + i * 7)) };
    });
  alerts.push({ id: `al${alerts.length + 1}`, kind: 'absence', studentId: 'st5', classId: students[4].classId, count: 1, periodDays: 1, status: 'open', note: '', createdAt: ago(80) });

  const nameOf = (id) => { const s = students.find((x) => x.id === id); return `${s.firstName} ${s.lastName}`; };
  const notifications = [
    { id: 'n1', type: 'absence', title: `Absence détectée pour ${nameOf('st2')}`, message: "L'étudiant était absent au cours d'Algorithmique. Le parent a été notifié automatiquement.", createdAt: ago(120), read: false, link: '/attendance', studentId: 'st2' },
    { id: 'n2', type: 'request', title: 'Nouvelle demande de permission', message: `${nameOf('st5')} a déposé une demande de permission pour la journée d'hier.`, createdAt: ago(180), read: false, link: '/requests' },
    { id: 'n3', type: 'report', title: 'Rapport mensuel disponible', message: 'Le rapport de présence du mois est prêt. Vous pouvez le télécharger au format PDF.', createdAt: ago(300), read: false, link: '/reports' },
    { id: 'n4', type: 'reminder', title: 'Rappel : réunion parents-professeurs', message: 'La réunion parents-professeurs du premier semestre aura lieu samedi à 9h00 dans l’amphi A.', createdAt: ago(60 * 24), read: true, link: null },
    { id: 'n5', type: 'absence', title: 'Absences répétées détectées', message: `${nameOf(alerts[0] ? alerts[0].studentId : 'st5')} a atteint le seuil d'absences sur les 30 derniers jours.`, createdAt: ago(60 * 26), read: false, link: '/notifications', studentId: alerts[0] ? alerts[0].studentId : 'st5' },
    { id: 'n6', type: 'request', title: 'Plainte déposée', message: "Une plainte concernant une absence au cours d'Algorithmique a été traitée.", createdAt: ago(60 * 28), read: true, link: '/requests' },
    { id: 'n7', type: 'system', title: 'Sauvegarde automatique terminée', message: 'La sauvegarde quotidienne des données de présence a été effectuée avec succès.', createdAt: ago(60 * 40), read: true, link: null },
    { id: 'n8', type: 'request', title: 'Permission approuvée', message: `La permission de ${nameOf('st7')} a été approuvée et le parent informé.`, createdAt: ago(60 * 48), read: true, link: '/requests' },
    { id: 'n9', type: 'system', title: "Nouvelle année académique configurée", message: "L'année académique 2026-2027 est active. Les classes ont été reconduites.", createdAt: ago(60 * 24 * 9), read: true, link: '/settings' },
    { id: 'n10', type: 'absence', title: `Absence détectée pour ${nameOf('st13')}`, message: 'Absence enregistrée au cours de Développement Web.', createdAt: ago(60 * 24 * 3), read: true, link: '/attendance', studentId: 'st13' },
  ];

  const activities = [
    { id: 'ac1', kind: 'attendance', text: "L'enseignant Dr. Adégnon a validé la feuille de présence de L2-IA", at: ago(25) },
    { id: 'ac2', kind: 'request', text: `${nameOf('st5')} a déposé une demande de permission`, at: ago(95) },
    { id: 'ac3', kind: 'student', text: `Inscription de ${nameOf('st40')} en L2-GL`, at: ago(60 * 5) },
    { id: 'ac4', kind: 'alert', text: 'Alerte absences répétées déclenchée pour un étudiant de L1-GL', at: ago(60 * 7) },
    { id: 'ac5', kind: 'report', text: 'Le rapport hebdomadaire a été généré', at: ago(60 * 22) },
    { id: 'ac6', kind: 'timetable', text: "Modification de l'emploi du temps de L3-IA par l'administration", at: ago(60 * 30) },
  ];

  const staffAccounts = [
    { id: 'u-admin', name: 'Clarisse Adjovi', email: 'admin@horizon-presence.fr', role: 'Administrateur', active: true },
    { id: 'u-sec', name: 'Béatrice Lokossou', email: 'secretariat@horizon-presence.fr', role: 'Gestionnaire pédagogique', active: true },
    ...teachers.map((t) => ({ id: `u-${t.id}`, name: `${t.title} ${t.firstName} ${t.lastName}`, email: t.email, role: 'Enseignant', active: true })),
  ];

  return {
    version: 2,
    adminProfile: {
      id: 'u-admin', firstName: 'Clarisse', lastName: 'Adjovi', email: 'admin@horizon-presence.fr', phone: '+229 96 00 11 22',
      role: 'admin', roleLabel: 'Administrateur', avatar: null, createdAt: '2025-09-01', lastLogin: ago(60 * 3),
    },
    school: {
      name: 'Institut Supérieur Horizon', motto: 'Une école connectée, une présence maîtrisée.', address: 'Avenue Jean-Paul II, Cotonou, Bénin',
      phone: '+229 21 30 00 00', email: 'contact@horizon-presence.fr', website: 'www.horizon-presence.fr',
    },
    academicYear: { label: '2026-2027', startDate: '2026-09-14', endDate: '2027-07-10', periods: [
      { id: 'p1', label: 'Semestre 1', start: '2026-09-14', end: '2027-01-30' },
      { id: 'p2', label: 'Semestre 2', start: '2027-02-08', end: '2027-07-10' },
    ] },
    settings: {
      attendance: { repeatedThreshold: 3, repeatedPeriodDays: 30, lateToleranceMinutes: 10, correctionWindowHours: 48, qrEnabled: true, teacherCorrection: true },
      notifications: { parentEmail: true, parentSms: false, inApp: true, dailyDigest: true, alertAdmins: true },
      security: { twoFactor: false, sessionTimeoutMin: 60 },
    },
    teachers, subjects, classes, courses, students, slots, sessions, requests, notifications, alerts, activities, staffAccounts, rooms,
  };
}
