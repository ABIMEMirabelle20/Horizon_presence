<?php

namespace App\Http\Controllers\Portal;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Slot;
use App\Models\Student;
use App\Models\Teacher;
use App\Support\Horizon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Espace Enseignants : classes (une par cours), emploi du temps, appels et programme. */
class TeacherController extends Controller
{
    private function teacher(Request $request): Teacher
    {
        $t = $request->user()->teacher;
        abort_unless($t, 403, "Aucun dossier enseignant n'est rattaché à ce compte.");
        return $t->load('user');
    }

    private function ownCourse(Request $request, $courseId): Course
    {
        $course = Course::where('teacher_id', $this->teacher($request)->id)->find($courseId);
        abort_unless($course, 404, 'Cours introuvable.');
        return $course;
    }

    public function bootstrap(Request $request)
    {
        $teacher = $this->teacher($request);
        $courses = Course::with(['subject', 'schoolClass', 'chapters'])->where('teacher_id', $teacher->id)->orderBy('class_id')->get();
        $sessions = AttendanceSession::with('records')->whereIn('course_id', $courses->pluck('id'))->where('status', 'validated')
            ->orderBy('date')->orderBy('start')->get();

        $classes = $courses->values()->map(function ($co, $i) use ($sessions) {
            $students = Student::with('user')->where('class_id', $co->class_id)->where('status', 'active')->get()->sortBy(fn ($s) => $s->user->last_name);
            $mine = $sessions->where('course_id', $co->id);
            $etudiants = $students->map(function ($s) use ($mine) {
                $c = Horizon::blank();
                foreach ($mine as $se) foreach ($se->records as $r) if ($r->student_id === $s->id) $c[$r->status]++;
                $total = array_sum($c);
                return ['id' => $s->id, 'matricule' => $s->matricule, 'nom' => $s->user->last_name, 'prenom' => $s->user->first_name,
                    'taux' => $total ? (int) round(($c['present'] + $c['late']) / $total * 100) : 100,
                    'absencesConsecutives' => Horizon::consecutiveAbsences($s->id)];
            })->values();
            return [
                'id' => (string) $co->id, 'nom' => $co->schoolClass->name, 'niveau' => $co->schoolClass->level, 'filiere' => $co->schoolClass->track,
                'matiere' => $co->subject->name, 'couleur' => PortalData::COULEURS[$i % 3], 'etudiants' => $etudiants,
                'programme' => $co->chapters->map(fn ($ch) => ['id' => $ch->id, 'titre' => $ch->title, 'heures' => $ch->hours, 'statut' => $ch->status])->values(),
            ];
        });

        $emploi = Slot::whereIn('course_id', $courses->pluck('id'))->whereBetween('day', [1, 5])->orderBy('day')->orderBy('start')->get()
            ->map(fn ($s) => ['slotId' => $s->id, 'jour' => Horizon::JOURS[$s->day], 'creneau' => Horizon::creneau($s->start, $s->end), 'classeId' => (string) $s->course_id, 'salle' => $s->room]);

        return [
            'profile' => ['id' => $teacher->id, 'titre' => $teacher->title, 'prenom' => $teacher->user->first_name, 'nom' => $teacher->user->last_name,
                'email' => $teacher->user->email, 'telephone' => $teacher->user->phone ?? '', 'departement' => $teacher->specialty, 'matricule' => $teacher->matricule],
            'seuil' => (int) Horizon::attendanceSettings()['repeatedThreshold'],
            'classes' => $classes,
            'emploiDuTemps' => $emploi,
            'appels' => $sessions->map(fn ($se) => self::appel($se))->values(),
        ];
    }

    private static function appel(AttendanceSession $se): array
    {
        return ['id' => $se->id, 'date' => $se->date->toDateString(), 'classeId' => (string) $se->course_id, 'creneau' => Horizon::creneau($se->start, $se->end),
            'absents' => $se->records->where('status', 'absent')->pluck('student_id')->values(), 'retards' => $se->records->where('status', 'late')->pluck('student_id')->values()];
    }

    public function saveProgramme(Request $request, $courseId)
    {
        $course = $this->ownCourse($request, $courseId);
        $items = $request->input('programme', []);
        foreach ($items as $i => $ch) {
            if (!trim($ch['titre'] ?? '') || (int) ($ch['heures'] ?? 0) <= 0 || !in_array($ch['statut'] ?? '', ['termine', 'en_cours', 'a_venir'], true)) {
                Horizon::fail('Le programme contient un chapitre invalide.');
            }
        }
        DB::transaction(function () use ($course, $items) {
            $course->chapters()->delete();
            foreach (array_values($items) as $i => $ch) {
                Chapter::create(['course_id' => $course->id, 'title' => trim($ch['titre']), 'hours' => (int) $ch['heures'], 'status' => $ch['statut'], 'position' => $i]);
            }
        });
        return $course->chapters()->get()->map(fn ($ch) => ['id' => $ch->id, 'titre' => $ch->title, 'heures' => $ch->hours, 'statut' => $ch->status]);
    }

    /** Données de séance pour l'enseignant (jeton du QR code et codes manuels inclus). */
    private static function sessionPayload(AttendanceSession $se): array
    {
        $se->loadMissing(['course.subject', 'teacher.user']);
        return [
            'id' => $se->id, 'matiere' => $se->course->subject->name, 'salle' => $se->room, 'enseignant' => Horizon::teacherName($se->teacher),
            'creneau' => Horizon::creneau($se->start, $se->end), 'debut' => $se->opened_at->getTimestampMs(), 'finValidite' => $se->expires_at->getTimestampMs(),
            'token' => $se->qr_token, 'codes' => array_map(fn ($i) => Horizon::code($se, $i), range(0, Horizon::CODE_COUNT - 1)),
        ];
    }

    private function ownSession(Request $request, $id): AttendanceSession
    {
        $se = AttendanceSession::where('teacher_id', $this->teacher($request)->id)->find($id);
        abort_unless($se, 404, 'Séance introuvable.');
        return $se;
    }

    private static function arm(AttendanceSession $se): void
    {
        $se->forceFill(['qr_token' => 'horizon-presence:'.Str::random(40), 'code_secret' => Str::random(32), 'opened_at' => now(), 'expires_at' => now()->addSeconds(Horizon::QR_VALIDITY)])->save();
    }

    public function open(Request $request)
    {
        $teacher = $this->teacher($request);
        $slot = Slot::whereHas('course', fn ($q) => $q->where('teacher_id', $teacher->id))->find($request->input('slotId'));
        if (!$slot) Horizon::fail('Ce créneau ne fait pas partie de vos cours.', [], 404);
        $today = now()->toDateString();
        $done = AttendanceSession::where('slot_id', $slot->id)->where('date', $today)->where('status', 'validated')->exists();
        if ($done) Horizon::fail("L'appel de ce cours a déjà été clôturé aujourd'hui.");
        // Une seule séance ouverte à la fois par classe : la précédente est annulée.
        AttendanceSession::where('class_id', $slot->class_id)->where('status', 'open')->delete();
        $se = AttendanceSession::create(['date' => $today, 'class_id' => $slot->class_id, 'course_id' => $slot->course_id, 'teacher_id' => $teacher->id,
            'slot_id' => $slot->id, 'start' => $slot->start, 'end' => $slot->end, 'room' => $slot->room, 'status' => 'open']);
        self::arm($se);
        return self::sessionPayload($se);
    }

    public function regenerate(Request $request, $id)
    {
        $se = $this->ownSession($request, $id);
        if ($se->status !== 'open') Horizon::fail('Cette séance est déjà clôturée.');
        self::arm($se);
        return self::sessionPayload($se);
    }

    /** Présences déjà enregistrées par les élèves (scan ou code), pour l'affichage en direct. */
    public function show(Request $request, $id)
    {
        $se = $this->ownSession($request, $id);
        $scans = $se->records()->get()->mapWithKeys(fn ($r) => [$r->student_id => $r->status === 'late' ? 'retard' : $r->status]);
        return ['session' => self::sessionPayload($se), 'status' => $se->status, 'scans' => (object) $scans->all()];
    }

    public function cancel(Request $request, $id)
    {
        $se = $this->ownSession($request, $id);
        if ($se->status === 'open') $se->delete();
        return ['cancelled' => true];
    }

    public function close(Request $request, $id)
    {
        $se = $this->ownSession($request, $id);
        if ($se->status !== 'open') Horizon::fail('Cette séance est déjà clôturée.');
        $statuts = (array) $request->input('statuts', []);
        $map = ['present' => 'present', 'retard' => 'late', 'absent' => 'absent'];
        $students = Student::with('user')->where('class_id', $se->class_id)->where('status', 'active')->get();
        $se->load('course.subject');
        $matiere = $se->course->subject->name;
        $date = $se->date->format('d/m/Y');

        DB::transaction(function () use ($se, $students, $statuts, $map) {
            foreach ($students as $s) {
                $existing = AttendanceRecord::where('session_id', $se->id)->where('student_id', $s->id)->first();
                // Statut choisi par l'enseignant ; à défaut, celui enregistré par le scan de l'élève ; sinon absent.
                $status = $map[$statuts[$s->id] ?? $statuts[(string) $s->id] ?? ''] ?? ($existing->status ?? 'absent');
                if ($existing) $existing->update(['status' => $status] + ($existing->status !== $status ? ['mode' => 'manual', 'marked_at' => now()] : []));
                else AttendanceRecord::create(['session_id' => $se->id, 'student_id' => $s->id, 'status' => $status, 'mode' => 'manual', 'marked_at' => now()]);
            }
            $se->update(['status' => 'validated', 'validated_at' => now(), 'qr_token' => null, 'code_secret' => null]);
        });

        $records = $se->records()->get()->keyBy('student_id');
        $absents = [];
        foreach ($students as $s) {
            $st = $records[$s->id]->status ?? 'absent';
            if ($st === 'absent') {
                $absents[] = $s;
                Horizon::notify($s->user_id, 'absence', 'Absence enregistrée', "Tu as été marqué absent en $matiere le $date. Pense à la justifier.");
                Horizon::notify($s->parent_user_id, 'absence', 'Absence détectée', "{$s->user->first_name} était absent(e) au cours de $matiere du $date.", null, $s->id);
                Horizon::evaluateAlerts($s);
            } elseif ($st === 'late') {
                Horizon::notify($s->user_id, 'retard', 'Retard enregistré', "Un retard a été noté en $matiere le $date.");
            }
        }
        if ($absents) {
            Horizon::notifyAdmins('absence', count($absents).' absence(s) en '.$matiere, "Appel clôturé pour {$se->schoolClass->name} le $date : ".implode(', ', array_map(fn ($s) => Horizon::studentName($s), $absents)).'.', '/attendance');
        }
        Horizon::activity('attendance', 'L\'enseignant '.Horizon::teacherName($se->teacher).' a validé la feuille de présence de '.$se->schoolClass->name);
        return ['appel' => self::appel($se->load('records'))];
    }
}
