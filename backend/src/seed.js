import { prisma } from './config.js'
import bcrypt from 'bcryptjs'
import { absencesConsecutives, creerAlerteAbsences } from './helpers.js'

const HASH = await bcrypt.hash('password', 10)

const MATIERES = [
  { nom: 'Mathématiques', code: 'MATH' },
  { nom: 'Français', code: 'FR' },
  { nom: 'Anglais', code: 'ANG' },
  { nom: 'Physique-Chimie-Technologie', code: 'PCT' },
  { nom: 'Sciences de la Vie et de la Terre', code: 'SVT' },
  { nom: 'Histoire-Géographie', code: 'HG' },
  { nom: 'Éducation Physique et Sportive', code: 'EPS' },
]

const PRENOMS_M = ['Koffi', 'Codjo', 'Sènou', 'Fiacre', 'Boris', 'Gildas', 'Rachid', 'Yves', 'Serge', 'Patrick', 'Claude', 'Marcel']
const PRENOMS_F = ['Nadège', 'Grâce', 'Fifamè', 'Akouavi', 'Estelle', 'Carole', 'Inès', 'Chantal', 'Adjovi', 'Mariette', 'Sylvie', 'Rosine']
const NOMS = ['Glèlè', 'Hounkanrin', 'Adjagba', 'Assogba', 'Dossou', 'Agbangla', 'Hounkpè', 'Zinsou', 'Amoussou', 'Gbaguidi', 'Tossou', 'Kpatchavi']
const PROFS = [
  { prenom: 'Marc', nom: 'Adjovi' },
  { prenom: 'Félicité', nom: 'Hounsa' },
  { prenom: 'David', nom: 'Kossou' },
  { prenom: 'Irène', nom: 'Boko' },
  { prenom: 'Samuel', nom: 'Agossa' },
  { prenom: 'Perpétue', nom: 'Dansou' },
  { prenom: 'Gilbert', nom: 'Zomahoun' },
]
const LIENS = ['pere', 'mere', 'tuteur']
const SLOTS = [
  { heure_debut: '08:00', heure_fin: '10:00' },
  { heure_debut: '10:15', heure_fin: '12:15' },
  { heure_debut: '15:00', heure_fin: '17:00' },
]

function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function randomDate(year, monthMin, monthMax) {
  const m = monthMin + Math.floor(Math.random() * (monthMax - monthMin))
  const d = 1 + Math.floor(Math.random() * 28)
  return new Date(year, m, d)
}
function pad(n) { return String(n).padStart(2, '0') }
function phoneNum(i) { return `01${String(90000001 + i).padStart(8, '0')}` }

async function seed() {
  console.log('Seeding database...')

  // Clean
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = OFF')
  const tables = ['tokens', 'notifications', 'alertes_absence', 'requetes', 'demandes_permission',
    'presences', 'seances', 'creneaux', 'cours', 'eleve_tuteur', 'tuteurs', 'eleves',
    'enseignants', 'classes', 'annees_scolaires', 'matieres', 'parametres', 'users']
  for (const t of tables) {
    await prisma.$executeRawUnsafe(`DELETE FROM "${t}"`)
  }
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON')

  // Parametres
  await prisma.parametre.createMany({
    data: [
      { cle: 'seuil_absences_successives', valeur: '3', description: 'Nombre d\'absences consécutives déclenchant une alerte' },
      { cle: 'tolerance_retard_minutes', valeur: '15', description: 'Tolérance en minutes avant de marquer un retard' },
      { cle: 'duree_validite_qr_minutes', valeur: '5', description: 'Durée de validité du QR code en minutes' },
    ],
  })

  // Annee scolaire
  const annee = await prisma.anneeScolaire.create({
    data: { libelle: '2026-2027', dateDebut: new Date('2026-10-01'), dateFin: new Date('2027-07-31'), active: true },
  })

  // Admin
  await prisma.user.create({
    data: { nom: 'Principal', prenom: 'Administrateur', email: 'admin@ecole.test', password: HASH, role: 'admin' },
  })

  // Matieres
  const matieres = []
  for (const m of MATIERES) {
    matieres.push(await prisma.matiere.create({ data: m }))
  }

  // Enseignants
  const enseignants = []
  for (let i = 0; i < 7; i++) {
    const user = await prisma.user.create({
      data: {
        nom: PROFS[i].nom, prenom: PROFS[i].prenom,
        email: `enseignant${i + 1}@ecole.test`, telephone: phoneNum(i),
        password: HASH, role: 'enseignant',
      },
    })
    enseignants.push(await prisma.enseignant.create({
      data: { userId: user.id, matricule: `ENS${String(i + 1).padStart(4, '0')}`, specialite: matieres[i].nom },
    }))
  }

  // Classes
  const classes = [
    await prisma.classe.create({ data: { nom: '6e A', niveau: '6e', anneeScolaireId: annee.id } }),
    await prisma.classe.create({ data: { nom: '3e B', niveau: '3e', anneeScolaireId: annee.id } }),
  ]

  // Eleves + Parents
  let eleveIdx = 0
  for (const classe of classes) {
    for (let i = 0; i < 12; i++) {
      eleveIdx++
      const sexe = i % 2 === 0 ? 'M' : 'F'
      const prenom = sexe === 'M' ? PRENOMS_M[i % PRENOMS_M.length] : PRENOMS_F[i % PRENOMS_F.length]
      const nom = NOMS[i % NOMS.length]

      const eleveUser = await prisma.user.create({
        data: {
          nom, prenom,
          email: `eleve${eleveIdx}@ecole.test`, telephone: phoneNum(100 + eleveIdx),
          password: HASH, role: 'eleve',
        },
      })
      const eleve = await prisma.eleve.create({
        data: {
          userId: eleveUser.id, classeId: classe.id,
          matricule: `EL${String(eleveIdx).padStart(5, '0')}`,
          dateNaissance: randomDate(2012, 0, 11),
          sexe,
        },
      })

      // Parent
      const parentPrenom = sexe === 'M' ? randomItem(PRENOMS_F) : randomItem(PRENOMS_M)
      const parentUser = await prisma.user.create({
        data: {
          nom, prenom: parentPrenom,
          email: `parent${eleveIdx}@ecole.test`, telephone: phoneNum(200 + eleveIdx),
          password: HASH, role: 'parent',
        },
      })
      const tuteur = await prisma.tuteur.create({
        data: { userId: parentUser.id, profession: 'Commerçant(e)' },
      })
      await prisma.eleveTuteur.create({
        data: {
          eleveId: eleve.id, tuteurId: tuteur.id,
          lien: randomItem(LIENS), contactPrincipal: true,
        },
      })
    }
  }

  // Cours (7 matieres x 2 classes = 14)
  const coursList = []
  for (const classe of classes) {
    for (let i = 0; i < 7; i++) {
      coursList.push(await prisma.cours.create({
        data: { classeId: classe.id, matiereId: matieres[i].id, enseignantId: enseignants[i].id },
      }))
    }
  }

  // Creneaux (5 jours x 3 slots par classe = 30)
  const creneauxList = []
  for (const [classeIdx, classe] of classes.entries()) {
    const classeCours = coursList.filter(c => c.classeId === classe.id)
    // Décalage par classe : un même enseignant n'est jamais sur deux classes au même créneau
    let ci = classeIdx * 3
    for (let jour = 1; jour <= 5; jour++) {
      for (const slot of SLOTS) {
        const cours = classeCours[ci % classeCours.length]
        ci++
        creneauxList.push(await prisma.creneau.create({
          data: { coursId: cours.id, jourSemaine: jour, heureDebut: slot.heure_debut, heureFin: slot.heure_fin, salle: `Salle ${classe.nom}` },
        }))
      }
    }
  }

  // Historical presences (14 weekdays)
  const today = new Date()
  const allEleves = await prisma.eleve.findMany({ include: { classe: true } })
  const eleve1 = allEleves.find(e => e.matricule === 'EL00001')

  for (let daysBack = 1; daysBack <= 20; daysBack++) {
    const d = new Date(today)
    d.setDate(d.getDate() - daysBack)
    const dow = d.getDay()
    if (dow === 0 || dow === 6) continue

    const isoDay = dow === 0 ? 7 : dow
    const dateStr = d.toISOString().slice(0, 10)

    const dayCreneaux = creneauxList.filter(c => c.jourSemaine === isoDay)

    for (const creneau of dayCreneaux) {
      const cours = coursList.find(c => c.id === creneau.coursId)
      const seance = await prisma.seance.create({
        data: {
          coursId: cours.id, creneauId: creneau.id,
          date: new Date(dateStr), heureDebut: creneau.heureDebut, heureFin: creneau.heureFin,
          statut: 'cloturee', clotureeeLe: new Date(dateStr + 'T17:00:00'),
        },
      })

      const classeEleves = allEleves.filter(e => e.classeId === cours.classeId)
      for (const eleve of classeEleves) {
        let statut
        if (eleve.id === eleve1?.id) {
          statut = Math.random() < 0.7 ? 'absent' : 'present'
        } else {
          const r = Math.random()
          if (r < 0.85) statut = 'present'
          else if (r < 0.90) statut = 'retard'
          else statut = 'absent'
        }
        await prisma.presence.create({
          data: {
            seanceId: seance.id, eleveId: eleve.id,
            statut, mode: 'manuel',
            marqueLe: statut !== 'absent' ? new Date(dateStr + 'T08:05:00') : null,
          },
        })
      }
    }
  }

  // Démonstration déterministe : l'élève 1 cumule toujours des absences consécutives récentes
  if (eleve1) {
    const dernieres = await prisma.presence.findMany({
      where: { eleveId: eleve1.id }, orderBy: { seance: { date: 'desc' } }, take: 6, select: { id: true },
    })
    await prisma.presence.updateMany({ where: { id: { in: dernieres.map(p => p.id) } }, data: { statut: 'absent', marqueLe: null } })
  }

  // Alertes d'absences consécutives (les séances ci-dessus sont insérées déjà clôturées :
  // la clôture normale, qui déclenche les alertes, n'est pas exécutée)
  const seuil = 3
  for (const e of allEleves) {
    const nb = await absencesConsecutives(e.id)
    if (nb >= seuil) {
      const eleve = await prisma.eleve.findUnique({
        where: { id: e.id },
        include: { user: true, classe: true, tuteurs: { include: { tuteur: true } } },
      })
      await creerAlerteAbsences(eleve, nb)
    }
  }

  // Sample demande for eleve2
  const eleve2 = allEleves.find(e => e.matricule === 'EL00002')
  if (eleve2) {
    const parentLink = await prisma.eleveTuteur.findFirst({ where: { eleveId: eleve2.id }, include: { tuteur: true } })
    if (parentLink) {
      await prisma.demandePermission.create({
        data: {
          eleveId: eleve2.id, demandeurId: parentLink.tuteur.userId,
          dateDebut: new Date(), dateFin: new Date(Date.now() + 86400000 * 2),
          motif: 'Consultation médicale prévue.', statut: 'en_attente',
        },
      })
    }

    const pres = await prisma.presence.findFirst({ where: { eleveId: eleve2.id, statut: 'absent' } })
    if (pres) {
      await prisma.requete.create({
        data: {
          presenceId: pres.id, demandeurId: eleve2.userId,
          objet: 'Erreur de scan', message: 'J\'étais présent mais le scan n\'a pas fonctionné.',
          statut: 'en_attente',
        },
      })
    }
  }

  console.log('Seed complete!')
  console.log(`  - 1 admin, 7 enseignants, 24 élèves, 24 parents`)
  console.log(`  - 7 matières, 2 classes, 14 cours, 30 créneaux`)
  console.log(`  - ~14 days of historical presences`)
  await prisma.$disconnect()
}

seed().catch(e => { console.error(e); process.exit(1) })
