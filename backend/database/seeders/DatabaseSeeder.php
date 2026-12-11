<?php

namespace Database\Seeders;

use App\Models\AbsenceRequest;
use App\Models\Activity;
use App\Models\Alert;
use App\Models\AppNotification;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\Chapter;
use App\Models\Correction;
use App\Models\Course;
use App\Models\SchoolClass;
use App\Models\Slot;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Support\Horizon;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Jeu de données de démonstration (reprise de modules/horizon-admin/data/seed.js du frontend).
 * Comptes de test, mot de passe commun « Horizon2026! » :
 *   admin@horizon.test, prof@horizon.test, eleve@horizon.test, parent@horizon.test
 */
class DatabaseSeeder extends Seeder
{
    public const PASSWORD = 'Horizon2026!';

    private string $hash;

    private function rnd(): float
    {
        return mt_rand() / mt_getrandmax();
    }

    private static function strip(string $s): string
    {
        return strtolower(preg_replace('/[^a-zA-Z-]/', '', Str::ascii($s)));
    }

    private function user(array $data): User
    {
        $u = new User($data + ['role_label' => User::ROLE_LABELS[$data['role']]]);
        $u->password = $this->hash; // déjà haché (le cast « hashed » ne rehache pas un hachage)
        $u->created_at = $data['created_at'] ?? '2026-09-01 08:00:00';
        $u->save();
        return $u;
    }

    public function run(): void
    {
        mt_srand(2026);
        $this->hash = Hash::make(self::PASSWORD);
        DB::transaction(fn () => $this->seed());
    }

    private function seed(): void
    {
        $now = now();
        $ago = fn (int $minutes) => $now->copy()->subMinutes($minutes);
        $today = Carbon::today();

        /* ---------- Paramètres ---------- */
        Horizon::putSetting('school', ['name' => 'Complexe Scolaire Horizon', 'motto' => 'Une école connectée, une présence maîtrisée.', 'address' => 'Avenue Jean-Paul II, Cotonou, Bénin',
            'phone' => '+229 21 30 00 00', 'email' => 'contact@horizon-presence.fr', 'website' => 'www.horizon-presence.fr']);
        Horizon::putSetting('academicYear', ['label' => '2026-2027', 'startDate' => '2026-09-14', 'endDate' => '2027-07-10', 'periods' => [
            ['id' => 'p1', 'label' => 'Semestre 1', 'start' => '2026-09-14', 'end' => '2027-01-30'],
            ['id' => 'p2', 'label' => 'Semestre 2', 'start' => '2027-02-08', 'end' => '2027-07-10'],
        ]]);
        Horizon::putSetting('settings', Horizon::DEFAULT_SETTINGS);

        /* ---------- Personnel ---------- */
        $admin = $this->user(['first_name' => 'Clarisse', 'last_name' => 'Adjovi', 'email' => 'admin@horizon.test', 'phone' => '+229 96 00 11 22', 'role' => 'admin', 'created_at' => '2025-09-01 08:00:00', 'last_login_at' => $ago(180)]);
        $this->user(['first_name' => 'Béatrice', 'last_name' => 'Lokossou', 'email' => 'secretariat@horizon.test', 'phone' => '+229 96 00 33 44', 'role' => 'staff']);

        $teacherRows = [
            ['M.', 'Prosper', 'Adégnon', 'Mathématiques'], ['Mme', 'Judith', 'Tohou', 'Communication écrite et Lecture'],
            ['M.', 'Eugène', 'Mensah', 'Mathématiques'], ['M.', 'Clément', 'Kpadonou', 'Physique-Chimie-Technologie'],
            ['Mme', 'Armelle', 'Sossou', 'Sciences de la Vie et de la Terre'], ['M.', 'Florent', 'Gnonlonfoun', 'Histoire-Géographie'],
            ['Mme', 'Estelle', 'Houessou', 'Éducation Physique et Sportive'], ['M.', 'Marc', 'Agbodjan', 'Anglais'],
            ['Mme', 'Rachelle', 'Dossa', 'Français'], ['M.', 'Basile', 'Akakpo', 'Philosophie'],
            ['Mme', 'Inès', 'Padonou', 'Espagnol'], ['M.', 'Serge', 'Houndété', 'Allemand'],
            ['M.', 'Roland', 'Ahyi', 'Économie'],
        ];
        $teachers = [];
        foreach ($teacherRows as $i => [$title, $first, $last, $specialty]) {
            $email = $i === 0 ? 'prof@horizon.test' : self::strip($first[0]).'.'.self::strip($last).'@horizon-presence.fr';
            $u = $this->user(['first_name' => $first, 'last_name' => $last, 'email' => $email, 'phone' => '+229 97 '.(10 + $i * 7).' '.(20 + $i * 5).' '.(30 + $i * 3), 'role' => 'teacher']);
            $teachers['t'.($i + 1)] = Teacher::create(['user_id' => $u->id, 'title' => $title, 'specialty' => $specialty, 'matricule' => 'ENS-'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT)]);
        }

        /* ---------- Matières et classes ---------- */
        // Matières du secondaire général au Bénin. Les coefficients sont indicatifs : ils varient selon la série.
        $subjects = [];
        foreach ([
            ['MATH', 'Mathématiques', 4, 'Sciences'], ['CE', 'Communication écrite', 3, 'Lettres'], ['LECT', 'Lecture', 2, 'Lettres'],
            ['FR', 'Français', 3, 'Lettres'], ['PHILO', 'Philosophie', 3, 'Lettres'],
            ['PCT', 'Physique-Chimie-Technologie', 3, 'Sciences'], ['SVT', 'Sciences de la Vie et de la Terre', 3, 'Sciences'],
            ['HG', 'Histoire-Géographie', 2, 'Sciences humaines'], ['ECO', 'Économie', 3, 'Sciences humaines'],
            ['ANG', 'Anglais', 2, 'Langues'], ['ESP', 'Espagnol', 2, 'Langues'], ['ALL', 'Allemand', 2, 'Langues'],
            ['EPS', 'Éducation Physique et Sportive', 1, 'Sport'],
        ] as [$code, $name, $credits, $department]) {
            $subjects[$code] = Subject::create(compact('name', 'code', 'credits', 'department'));
        }

        // Collège : une classe par niveau. Les séries n'apparaissent qu'à partir de la Seconde.
        $classes = [];
        foreach ([['6e', 't2'], ['5e', 't1'], ['4e', 't4'], ['3e', 't3']] as $i => [$level, $main]) {
            $classes[$level] = SchoolClass::create(['name' => $level, 'level' => $level, 'track' => 'Tronc commun', 'main_teacher_id' => $teachers[$main]->id, 'room' => 'Salle '.(101 + $i), 'academic_year' => '2026-2027']);
        }
        // Lycée : séries A, B, C et D de la Seconde à la Terminale.
        $room = 201;
        foreach (['2nde', '1ère', 'Tle'] as $level) {
            foreach (['A' => 't9', 'B' => 't13', 'C' => 't3', 'D' => 't5'] as $serie => $main) {
                $classes["$level $serie"] = SchoolClass::create(['name' => "$level $serie", 'level' => $level, 'track' => "Série $serie", 'main_teacher_id' => $teachers[$main]->id, 'room' => 'Salle '.$room++, 'academic_year' => '2026-2027']);
            }
        }
        $classKeys = array_keys($classes);

        /* ---------- Élèves et parents ---------- */
        $studentRows = [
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
            ['Amoussou', 'Koffi', 'M'], // frère de Grâce : le compte parent de démonstration suit deux enfants
        ];
        $parentFirst = ['Marcelline', 'Alphonse', 'Bernadette', 'Théophile', 'Colette', 'Gilbert', 'Honorine', 'Maxime', 'Pascaline', 'Léopold', 'Odette', 'Raymond'];
        $addresses = ['Cotonou, Cadjèhoun', 'Abomey-Calavi, Godomey', 'Cotonou, Fidjrossè', 'Porto-Novo, Ouando', 'Cotonou, Akpakpa'];
        $phone = fn ($p) => "+229 $p ".(10 + mt_rand(0, 88)).' '.(10 + mt_rand(0, 88)).' '.(10 + mt_rand(0, 88));
        $students = [];
        $parents = [];
        foreach ($studentRows as $i => [$last, $first, $sex]) {
            $sibling = $i === 42;
            $classKey = $sibling ? '3e' : $classKeys[intdiv($i, 2) % count($classKeys)];
            $studentEmail = $i === 0 ? 'eleve@horizon.test' : self::strip($first).'.'.self::strip($last).'@eleve.horizon-presence.fr';
            $u = $this->user(['first_name' => $first, 'last_name' => $last, 'email' => $studentEmail, 'phone' => $phone('96'), 'address' => $addresses[$i % 5],
                'role' => 'student', 'active' => !in_array($i, [11, 26], true), 'created_at' => '2026-09-14 08:00:00']);
            if ($sibling) {
                $parent = $parents[0];
            } else {
                $pFirst = $parentFirst[$i % count($parentFirst)];
                $parentEmail = $i === 0 ? 'parent@horizon.test' : self::strip($pFirst).'.'.self::strip($last).($i > 11 ? $i : '').'@exemple.fr';
                $parent = $this->user(['first_name' => $pFirst, 'last_name' => $last, 'email' => $parentEmail, 'phone' => $phone('97'), 'address' => $addresses[$i % 5], 'role' => 'parent']);
            }
            $parents[$i] = $parent;
            $students[$i] = Student::create([
                'user_id' => $u->id, 'matricule' => 'HP-26-'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT), 'sex' => $sex,
                'birth_date' => sprintf('%d-%02d-%02d', ['6e' => 2015, '5e' => 2014, '4e' => 2013, '3e' => 2012, '2nde' => 2011, '1ère' => 2010, 'Tle' => 2009][$classes[$classKey]->level] - mt_rand(0, 1), mt_rand(1, 12), mt_rand(1, 28)),
                'class_id' => $classes[$classKey]->id, 'status' => in_array($i, [11, 26], true) ? 'inactive' : 'active',
                'parent_user_id' => $parent->id, 'parent_relation' => $i % 3 === 0 ? ($sex === 'F' && $i === 0 ? 'Mère' : 'Père') : ($i % 3 === 1 ? 'Mère' : 'Tuteur'),
                'created_at' => '2026-09-14 08:00:00',
            ]);
        }
        $students[0]->update(['parent_relation' => 'Mère']);
        $students[42]->update(['parent_relation' => 'Mère']);

        /* ---------- Cours, programme et emploi du temps ---------- */
        // [matière, enseignant, séances de 2 h par semaine]
        $college = [['CE', 't2', 1], ['LECT', 't2', 1], ['MATH', 't1', 2], ['PCT', 't4', 1], ['SVT', 't5', 1], ['HG', 't6', 1], ['ANG', 't8', 1], ['EPS', 't7', 1]];
        $commun = [['FR', 't9', 1], ['PHILO', 't10', 1], ['HG', 't6', 1], ['ANG', 't8', 1], ['EPS', 't7', 1]];
        $series = [
            'A' => [['FR', 't9', 2], ['PHILO', 't10', 1], ['HG', 't6', 1], ['ANG', 't8', 1], ['ESP', 't11', 1], ['MATH', 't1', 1], ['SVT', 't5', 1], ['EPS', 't7', 1]],
            'B' => [['ECO', 't13', 2], ['MATH', 't1', 1], ...$commun],
            'C' => [['MATH', 't3', 2], ['PCT', 't4', 2], ['SVT', 't5', 1], ...$commun],
            'D' => [['MATH', 't1', 2], ['PCT', 't4', 1], ['SVT', 't5', 2], ...$commun],
        ];
        $courseSets = [
            '6e' => $college,
            '5e' => $college,
            '4e' => [...$college, ['ESP', 't11', 1]],   // LV2 (Espagnol ou Allemand) à partir de la 4e
            '3e' => [...$college, ['ALL', 't12', 1]],
        ];
        // Les matières communes sont placées après les matières principales de chaque série.
        foreach (['2nde', '1ère', 'Tle'] as $level) {
            foreach ($series as $serie => $set) $courseSets["$level $serie"] = $set;
        }
        $chapterPlan = [['Introduction et objectifs du cours', 4, 'termine'], ['Notions fondamentales', 6, 'termine'], ['Approfondissement', 8, 'en_cours'],
            ['Exercices et travaux pratiques', 8, 'a_venir'], ['Révisions et évaluation', 6, 'a_venir']];
        $courses = [];
        foreach ($courseSets as $classKey => $set) {
            foreach ($set as [$subjectKey, $teacherKey, $perWeek]) {
                $co = Course::create(['subject_id' => $subjects[$subjectKey]->id, 'class_id' => $classes[$classKey]->id, 'teacher_id' => $teachers[$teacherKey]->id, 'hours_per_week' => $perWeek * 2, 'description' => '']);
                $co->classKey = $classKey;
                $co->subjectKey = $subjectKey;
                $courses[] = $co;
                foreach ($chapterPlan as $p => [$title, $hours, $status]) {
                    Chapter::create(['course_id' => $co->id, 'title' => $title.' - '.$subjects[$subjectKey]->name, 'hours' => $hours, 'status' => $status, 'position' => $p]);
                }
            }
        }
        $cells = [['08:00', '10:00'], ['10:00', '12:00'], ['14:00', '16:00'], ['16:00', '18:00']];
        $specialRooms = ['PCT' => 'Labo PCT', 'SVT' => 'Labo SVT', 'EPS' => 'Terrain de sport'];
        $slots = [];
        foreach ($courses as $ci => $co) {
            $room0 = $classes[$co->classKey]->room;
            for ($k = 0; $k < $co->hours_per_week / 2; $k++) {
                for ($attempt = 0; $attempt < 40; $attempt++) {
                    $cell = ($ci * 7 + $k * 9 + $attempt * 3) % 20; // 3 et 20 premiers entre eux : toutes les cases sont essayées
                    $day = intdiv($cell, 4) + 1;
                    [$start, $end] = $cells[$cell % 4];
                    $room = isset($specialRooms[$co->subjectKey]) && $attempt % 2 === 0 ? $specialRooms[$co->subjectKey] : $room0;
                    $busy = fn ($f) => collect($slots)->contains(fn ($s) => $s->day === $day && $s->start === $start && $f($s));
                    if ($busy(fn ($s) => $s->class_id === $co->class_id) || $busy(fn ($s) => $s->teacher_id === $co->teacher_id) || $busy(fn ($s) => $s->room === $room)) continue;
                    if (collect($slots)->contains(fn ($s) => $s->course_id === $co->id && $s->day === $day)) continue;
                    $slots[] = Slot::create(['class_id' => $co->class_id, 'course_id' => $co->id, 'teacher_id' => $co->teacher_id, 'day' => $day, 'start' => $start, 'end' => $end, 'room' => $room]);
                    break;
                }
            }
        }

        /* ---------- Séances de présence des 4 dernières semaines (séances terminées uniquement) ---------- */
        $proneness = [];
        foreach ($students as $i => $s) {
            $proneness[$s->id] = ['absent' => 0.05 + $this->rnd() * 0.05, 'late' => 0.03 + $this->rnd() * 0.04];
            if (in_array($i, [4, 12, 21, 30], true)) $proneness[$s->id] = ['absent' => 0.3, 'late' => 0.08];
            if (in_array($i, [7, 18, 33], true)) $proneness[$s->id] = ['absent' => 0.1, 'late' => 0.2];
        }
        $activeByClass = collect($students)->where('status', 'active')->groupBy('class_id');
        $nowMin = Horizon::toMinutes($now->format('H:i'));
        $sessionCount = 0;
        for ($off = -27; $off <= 0; $off++) {
            $date = $today->copy()->addDays($off);
            if ($date->isWeekend()) continue;
            foreach ($slots as $sl) {
                if ($sl->day !== $date->dayOfWeek) continue;
                if ($off === 0 && Horizon::toMinutes($sl->end) > $nowMin) continue; // les cours à venir du jour restent à faire
                $validatedAt = $date->copy()->setTimeFromTimeString($sl->end);
                $se = AttendanceSession::create(['date' => $date->toDateString(), 'class_id' => $sl->class_id, 'course_id' => $sl->course_id, 'teacher_id' => $sl->teacher_id,
                    'slot_id' => $sl->id, 'start' => $sl->start, 'end' => $sl->end, 'room' => $sl->room, 'status' => 'validated',
                    'opened_at' => $date->copy()->setTimeFromTimeString($sl->start), 'expires_at' => $date->copy()->setTimeFromTimeString($sl->start)->addSeconds(120), 'validated_at' => $validatedAt]);
                $sessionCount++;
                $rows = [];
                foreach ($activeByClass[$sl->class_id] ?? [] as $s) {
                    $r = $this->rnd();
                    $p = $proneness[$s->id];
                    $status = $r < $p['absent'] ? 'absent' : ($r < $p['absent'] + $p['late'] ? 'late' : 'present');
                    $rows[] = ['session_id' => $se->id, 'student_id' => $s->id, 'status' => $status, 'mode' => $status === 'absent' ? 'manual' : (mt_rand(0, 3) ? 'qr' : 'code'),
                        'marked_at' => $status === 'absent' ? $validatedAt : $se->opened_at->copy()->addMinutes(($s->id * 7 + $se->id) % 10 + ($status === 'late' ? 16 : 0)),
                        'created_at' => $validatedAt, 'updated_at' => $validatedAt];
                }
                AttendanceRecord::insert($rows);
            }
        }

        // Une correction de présence déjà effectuée par l'administration
        $corrected = AttendanceRecord::where('status', 'absent')->orderByDesc('session_id')->skip(5)->first();
        if ($corrected) {
            Correction::create(['session_id' => $corrected->session_id, 'student_id' => $corrected->student_id, 'from' => 'absent', 'to' => 'present',
                'reason' => "Erreur de saisie de l'enseignant, présence confirmée par l'émargement papier.", 'by' => 'Clarisse Adjovi', 'created_at' => $ago(60 * 30)]);
            $corrected->update(['status' => 'present']);
        }

        /* ---------- Demandes et plaintes ---------- */
        $st = fn (int $n) => $students[$n - 1];
        $d = fn (int $n) => $today->copy()->addDays($n)->toDateString();
        foreach ([
            ['permission', 5, -1, "Rendez-vous médical pour un contrôle de routine. L'élève ne pouvait pas s'y soustraire.", [['name' => 'certificat-medical.pdf', 'size' => '184 Ko']], 'pending', 95, null, null, null],
            ['complaint', 6, -3, "L'élève affirme avoir assisté au cours mais figure absent sur la feuille de présence.", [], 'processed', 60 * 26, 0, 'Vérification faite avec les émargements : la présence a été corrigée.', 60 * 20],
            ['permission', 7, -2, 'Décès dans la famille proche, déplacement à Parakou pour les obsèques.', [['name' => 'avis-de-deces.pdf', 'size' => '96 Ko']], 'approved', 60 * 31, null, 'Condoléances de la direction. Absence justifiée.', 60 * 28],
            ['permission', 9, -4, "Convocation à la mairie pour l'établissement de l'acte de naissance exigé au dossier d'examen.", [['name' => 'convocation.pdf', 'size' => '210 Ko'], ['name' => 'photo-convocation.jpg', 'size' => '1,2 Mo']], 'pending', 60 * 5, null, null, null],
            ['permission', 13, -6, "Hospitalisation d'urgence, sortie le surlendemain.", [['name' => 'bulletin-hospitalisation.pdf', 'size' => '320 Ko']], 'approved', 60 * 24 * 5, null, 'Justificatif conforme.', 60 * 24 * 4],
            ['permission', 14, -8, 'Panne de transport collectif sur le trajet, arrivée tardive puis absence en matinée.', [], 'rejected', 60 * 24 * 7, null, 'Motif insuffisant et aucun justificatif fourni.', 60 * 24 * 6],
            ['complaint', 21, -5, "Erreur sur la feuille d'appel : l'élève était bien présente au cours.", [], 'pending', 60 * 9, 12, null, null],
            ['permission', 22, -9, 'Participation au concours interscolaire de mathématiques à Porto-Novo.', [['name' => 'attestation-concours.pdf', 'size' => '140 Ko']], 'approved', 60 * 24 * 9, null, "Absence autorisée au titre d'une activité scolaire.", 60 * 24 * 8],
            ['complaint', 30, -7, "Le retard enregistré ne correspond pas à l'heure d'arrivée réelle, le portail était fermé.", [], 'processed', 60 * 24 * 6, 8, 'Retard transformé en présence après contrôle du portail.', 60 * 24 * 5],
            ['permission', 35, -1, 'Maladie (paludisme), repos de trois jours prescrit par le centre de santé.', [['name' => 'certificat-de-repos.pdf', 'size' => '150 Ko']], 'pending', 60 * 3, null, null, null],
        ] as [$type, $n, $dayOff, $reason, $docs, $status, $createdAgo, $courseIdx, $comment, $decidedAgo]) {
            $q = new AbsenceRequest(['type' => $type, 'origin' => 'admin', 'student_id' => $st($n)->id, 'course_id' => $courseIdx !== null ? collect($courses)->firstWhere('class_id', $st($n)->class_id)->id : null,
                'absence_date' => $d($dayOff), 'reason' => $reason, 'documents' => $docs, 'status' => $status, 'admin_comment' => $comment,
                'decided_at' => $decidedAgo ? $ago($decidedAgo) : null, 'created_by' => $admin->id]);
            $q->created_at = $ago($createdAgo);
            $q->save();
        }
        // Comptes de démonstration : quelques absences pour Grâce et Koffi (justifications, calendrier du parent)
        foreach ([[$students[0], [3, 11, 19]], [$students[count($students) - 1], [6, 15]]] as [$demo, $positions]) {
            $recs = AttendanceRecord::where('student_id', $demo->id)->orderBy('session_id')->get();
            foreach ($positions as $i) if (isset($recs[$i])) $recs[$i]->update(['status' => 'absent', 'mode' => 'manual', 'marked_at' => $recs[$i]->updated_at]);
        }

        // Justification déjà acceptée pour Grâce (élève de démonstration)
        $graceAbsence = AttendanceRecord::with('session')->where('student_id', $students[0]->id)->where('status', 'absent')->orderBy('session_id')->first();
        if ($graceAbsence) {
            $q = new AbsenceRequest(['type' => 'permission', 'origin' => 'justification', 'student_id' => $students[0]->id, 'record_id' => $graceAbsence->id,
                'course_id' => $graceAbsence->session->course_id, 'absence_date' => $graceAbsence->session->date->toDateString(), 'reason' => 'Rendez-vous médical',
                'documents' => [['name' => 'certificat.pdf', 'size' => '120 Ko']], 'status' => 'approved', 'admin_comment' => 'Justificatif conforme.',
                'decided_at' => $graceAbsence->session->date->copy()->addDays(2), 'created_by' => $students[0]->user_id]);
            $q->created_at = $graceAbsence->session->date->copy()->addDay();
            $q->save();
        }

        /* ---------- Alertes d'absences répétées (30 derniers jours) ---------- */
        $absCount = AttendanceRecord::where('status', 'absent')->groupBy('student_id')->selectRaw('student_id, count(*) as n')->pluck('n', 'student_id')
            ->filter(fn ($n) => $n >= 3)->sortDesc()->take(6);
        $i = 0;
        foreach ($absCount as $sid => $n) {
            $s = Student::find($sid);
            $a = new Alert(['kind' => 'repeated', 'student_id' => $sid, 'class_id' => $s->class_id, 'count' => $n, 'period_days' => 30,
                'status' => $i > 3 ? 'handled' : 'open', 'note' => $i > 3 ? 'Parent contacté par téléphone, rendez-vous fixé.' : '']);
            $a->created_at = $ago(60 * (3 + $i * 7));
            $a->save();
            $i++;
        }
        $a = new Alert(['kind' => 'absence', 'student_id' => $st(5)->id, 'class_id' => $st(5)->class_id, 'count' => 1, 'period_days' => 1, 'status' => 'open', 'note' => '']);
        $a->created_at = $ago(80);
        $a->save();

        /* ---------- Notifications ---------- */
        $name = fn (Student $s) => $s->user->first_name.' '.$s->user->last_name;
        $firstAlert = Alert::where('kind', 'repeated')->orderBy('id')->first()?->student ?? $st(5);
        $note = function (User $u, string $type, string $title, string $message, int $minutesAgo, bool $read, ?string $link = null, ?int $studentId = null) {
            $n = new AppNotification(['user_id' => $u->id, 'type' => $type, 'title' => $title, 'message' => $message, 'read' => $read, 'link' => $link, 'student_id' => $studentId]);
            $n->created_at = now()->subMinutes($minutesAgo);
            $n->save();
        };
        $note($admin, 'absence', 'Absence détectée pour '.$name($st(2)), "L'élève était absent au cours de Mathématiques. Le parent a été notifié automatiquement.", 120, false, '/attendance', $st(2)->id);
        $note($admin, 'request', 'Nouvelle demande de permission', $name($st(5))." a déposé une demande de permission pour la journée d'hier.", 180, false, '/requests');
        $note($admin, 'report', 'Rapport mensuel disponible', 'Le rapport de présence du mois est prêt. Vous pouvez le télécharger au format PDF.', 300, false, '/reports');
        $note($admin, 'reminder', 'Rappel : réunion parents-professeurs', 'La réunion parents-professeurs du premier semestre aura lieu samedi à 9h00 dans la grande salle.', 60 * 24, true);
        $note($admin, 'absence', 'Absences répétées détectées', $name($firstAlert)." a atteint le seuil d'absences sur les 30 derniers jours.", 60 * 26, false, '/notifications', $firstAlert->id);
        $note($admin, 'request', 'Plainte déposée', "Une plainte concernant une absence au cours de Mathématiques a été traitée.", 60 * 28, true, '/requests');
        $note($admin, 'system', 'Sauvegarde automatique terminée', 'La sauvegarde quotidienne des données de présence a été effectuée avec succès.', 60 * 40, true);
        $note($admin, 'request', 'Permission approuvée', 'La permission de '.$name($st(7)).' a été approuvée et le parent informé.', 60 * 48, true, '/requests');
        $note($admin, 'system', 'Nouvelle année académique configurée', "L'année académique 2026-2027 est active. Les classes ont été reconduites.", 60 * 24 * 9, true, '/settings');
        $note($admin, 'absence', 'Absence détectée pour '.$name($st(13)), "Absence enregistrée au cours d'Anglais.", 60 * 24 * 3, true, '/attendance', $st(13)->id);

        // Élève et parent de démonstration : une notification par absence ou retard récent
        foreach ([$students[0], $students[42]] as $s) {
            $recent = AttendanceRecord::with('session.course.subject')->where('student_id', $s->id)->whereIn('status', ['absent', 'late'])->get()
                ->sortByDesc(fn ($r) => $r->session->date->toDateString())->take(4);
            foreach ($recent as $k => $r) {
                $when = $r->session->date->copy()->setTimeFromTimeString($r->session->end);
                $minutes = (int) max(1, $when->diffInMinutes($now));
                $subject = $r->session->course->subject->name;
                $date = $r->session->date->format('d/m/Y');
                if ($s->id === $students[0]->id) {
                    $r->status === 'absent'
                        ? $note($s->user, 'absence', 'Absence enregistrée', "Tu as été marqué absent en $subject le $date. Pense à la justifier.", $minutes, $k > 1)
                        : $note($s->user, 'retard', 'Retard enregistré', "Un retard a été noté en $subject le $date.", $minutes, $k > 1);
                }
                if ($r->status === 'absent') $note($parents[0], 'absence', 'Absence détectée', "{$s->user->first_name} était absent(e) au cours de $subject du $date.", $minutes, $k > 1, null, $s->id);
            }
        }
        $note($students[0]->user, 'emploi', 'Emploi du temps publié', "L'emploi du temps de ta classe pour le semestre est disponible.", 60 * 24 * 12, true);
        $note($parents[0], 'info', 'Emploi du temps publié', 'Les emplois du temps des classes 6e et 3e sont disponibles.', 60 * 24 * 12, true);

        /* ---------- Journal d'activité ---------- */
        foreach ([
            ['attendance', "M. Adégnon a validé la feuille de présence de la Tle D", 25], ['request', $name($st(5)).' a déposé une demande de permission', 95],
            ['student', 'Inscription de '.$name($st(40)).' en 2nde D', 60 * 5], ['alert', 'Alerte absences répétées déclenchée pour un élève de 3e', 60 * 7],
            ['report', 'Le rapport hebdomadaire a été généré', 60 * 22], ['timetable', "Modification de l'emploi du temps de la Tle C par l'administration", 60 * 30],
        ] as [$kind, $text, $minutes]) {
            $act = new Activity(['kind' => $kind, 'text' => $text]);
            $act->created_at = $ago($minutes);
            $act->save();
        }

        $this->command?->info("Jeu de démonstration : {$sessionCount} séances, ".count($students).' élèves. Mot de passe des comptes : '.self::PASSWORD);
    }
}
