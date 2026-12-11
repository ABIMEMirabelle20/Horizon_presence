<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\Course;
use App\Models\SchoolClass;
use App\Models\Slot;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Support\Horizon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Classes, matières, cours et enseignants. */
class SchoolController extends Controller
{
    private static function req($v, string $label): ?string
    {
        return trim((string) ($v ?? '')) === '' ? "$label est obligatoire." : null;
    }

    /* ---------- Classes ---------- */

    private const SERIES = ['Série A', 'Série B', 'Série C', 'Série D'];

    public function classes()
    {
        $from = now()->subDays(30)->toDateString();
        $agg = AttendanceRecord::join('attendance_sessions as s', 's.id', '=', 'attendance_records.session_id')
            ->join('students as st', 'st.id', '=', 'attendance_records.student_id')
            ->where('s.date', '>=', $from)->whereColumn('st.class_id', 's.class_id')
            ->groupBy('s.class_id', 'attendance_records.status')
            ->select('s.class_id', 'attendance_records.status', DB::raw('count(*) as n'))->get()
            ->groupBy('class_id');
        return SchoolClass::with('mainTeacher.user')->withCount(['students', 'courses'])->orderBy('name')->get()->map(function ($c) use ($agg) {
            $counts = Horizon::blank();
            foreach ($agg[$c->id] ?? [] as $row) $counts[$row->status] = (int) $row->n;
            return [
                'id' => (string) $c->id, 'name' => $c->name, 'level' => $c->level, 'track' => $c->track,
                'mainTeacherId' => Present::id($c->main_teacher_id), 'room' => $c->room ?? '', 'academicYear' => $c->academic_year,
                'studentCount' => $c->students_count, 'courseCount' => $c->courses_count,
                'mainTeacherName' => Horizon::teacherName($c->mainTeacher), 'rate' => Horizon::rate($counts),
            ];
        });
    }

    public function saveClass(Request $request, ?SchoolClass $class = null)
    {
        $v = $request->all();
        $level = (string) ($v['level'] ?? '');
        $lycee = in_array($level, ['2nde', '1ère', 'Tle'], true);
        // Pas de série avant la Seconde.
        $track = $lycee ? (string) ($v['track'] ?? '') : 'Tronc commun';
        Horizon::failIf([
            'level' => self::req($level, 'Le niveau'),
            'track' => $lycee && !in_array($track, self::SERIES, true) ? 'Choisir la série.' : null,
        ]);
        // Nom automatique (« 6e », « Tle D ») s'il n'est pas saisi.
        $name = trim((string) ($v['name'] ?? '')) ?: ($lycee ? $level.' '.str_replace('Série ', '', $track) : $level);
        if (SchoolClass::whereRaw('lower(name) = ?', [mb_strtolower($name)])->where('id', '!=', $class?->id ?? 0)->exists()) {
            Horizon::failIf(['name' => 'Une classe porte déjà ce nom.']);
        }
        $data = ['name' => $name, 'level' => $level, 'track' => $track, 'room' => $v['room'] ?? null,
            'main_teacher_id' => ($v['mainTeacherId'] ?? null) ?: null];
        if ($class?->exists) {
            $class->update($data);
            Horizon::activity('timetable', "Modification de la classe $name");
        } else {
            $year = Horizon::setting('academicYear', ['label' => date('Y').'-'.(date('Y') + 1)])['label'];
            SchoolClass::create($data + ['academic_year' => $year]);
            Horizon::activity('timetable', "Création de la classe $name");
        }
        return ['saved' => true];
    }

    public function deleteClass(SchoolClass $class)
    {
        if ($class->students()->exists()) Horizon::fail("Impossible de supprimer une classe qui contient encore des élèves. Réaffecter les élèves d'abord.");
        $class->delete();
        return ['deleted' => true];
    }

    public function members(SchoolClass $class)
    {
        $all = Student::with(['user', 'parentUser', 'schoolClass'])->get();
        return [
            'members' => $all->where('class_id', $class->id)->map(fn ($s) => Present::student($s))->values(),
            'others' => $all->where('class_id', '!=', $class->id)->map(fn ($s) => Present::student($s))->values(),
        ];
    }

    public function assign(Request $request, SchoolClass $class)
    {
        $add = array_map('intval', $request->input('addIds', []));
        $remove = array_map('intval', $request->input('removeIds', []));
        if ($add) Student::whereIn('id', $add)->update(['class_id' => $class->id]);
        if ($remove) Student::whereIn('id', $remove)->where('class_id', $class->id)->update(['class_id' => null]);
        Horizon::activity('student', "Mise à jour des affectations de {$class->name}");
        return ['updated' => true];
    }

    /* ---------- Matières ---------- */

    public function subjects()
    {
        return Subject::withCount('courses')->orderBy('name')->get()->map(fn ($s) => [
            'id' => (string) $s->id, 'name' => $s->name, 'code' => $s->code, 'credits' => $s->credits,
            'department' => $s->department, 'courseCount' => $s->courses_count,
        ]);
    }

    public function saveSubject(Request $request, ?Subject $subject = null)
    {
        $v = $request->all();
        Horizon::failIf(['name' => self::req($v['name'] ?? '', 'Le nom de la matière'), 'code' => self::req($v['code'] ?? '', 'Le code'), 'department' => self::req($v['department'] ?? '', 'Le département')]);
        $credits = (int) ($v['credits'] ?? 0);
        if ($credits < 1 || $credits > 12) Horizon::failIf(['credits' => 'Saisir un coefficient entre 1 et 12.']);
        $code = trim($v['code']);
        if (Subject::where('code', $code)->where('id', '!=', $subject?->id ?? 0)->exists()) Horizon::failIf(['code' => 'Ce code est déjà utilisé.']);
        $data = ['name' => trim($v['name']), 'code' => $code, 'department' => $v['department'], 'credits' => $credits];
        $subject?->exists ? $subject->update($data) : Subject::create($data);
        return ['saved' => true];
    }

    public function deleteSubject(Subject $subject)
    {
        if ($subject->courses()->exists()) Horizon::fail('Cette matière est utilisée par des cours. Supprimer ces cours avant.');
        $subject->delete();
        return ['deleted' => true];
    }

    /* ---------- Cours ---------- */

    public function courses()
    {
        $sessions = AttendanceSession::select('course_id', DB::raw('count(*) as n'))->groupBy('course_id')->pluck('n', 'course_id');
        return Course::with(['subject', 'schoolClass', 'teacher.user', 'slots'])->get()->map(fn ($co) => [
            'id' => (string) $co->id, 'subjectId' => (string) $co->subject_id, 'classId' => (string) $co->class_id,
            'teacherId' => Present::id($co->teacher_id), 'hoursPerWeek' => $co->hours_per_week, 'description' => $co->description ?? '',
            'subjectName' => $co->subject?->name ?? '-', 'subjectCode' => $co->subject?->code ?? '',
            'className' => $co->schoolClass?->name ?? '-', 'level' => $co->schoolClass?->level ?? '',
            'teacherName' => Horizon::teacherName($co->teacher),
            'slots' => $co->slots->map(fn ($s) => TimetableController::raw($s))->values(),
            'sessionCount' => (int) ($sessions[$co->id] ?? 0),
        ]);
    }

    public function saveCourse(Request $request, ?Course $course = null)
    {
        $v = $request->all();
        Horizon::failIf(['subjectId' => self::req($v['subjectId'] ?? '', 'La matière'), 'classId' => self::req($v['classId'] ?? '', 'La classe'), 'teacherId' => self::req($v['teacherId'] ?? '', "L'enseignant")]);
        $hours = (int) ($v['hoursPerWeek'] ?? 0);
        if ($hours < 1 || $hours > 20) Horizon::failIf(['hoursPerWeek' => 'Saisir un volume horaire entre 1 et 20 heures.']);
        if (Course::where('subject_id', $v['subjectId'])->where('class_id', $v['classId'])->where('id', '!=', $course?->id ?? 0)->exists()) {
            Horizon::failIf(['subjectId' => 'Ce cours existe déjà pour cette classe.']);
        }
        $data = ['subject_id' => $v['subjectId'], 'class_id' => $v['classId'], 'teacher_id' => $v['teacherId'], 'hours_per_week' => $hours, 'description' => $v['description'] ?? ''];
        if ($course?->exists) {
            $course->update($data);
            Slot::where('course_id', $course->id)->update(['teacher_id' => $v['teacherId'], 'class_id' => $v['classId']]);
        } else {
            Course::create($data);
        }
        Horizon::activity('timetable', 'Mise à jour du catalogue des cours');
        return ['saved' => true];
    }

    public function deleteCourse(Course $course)
    {
        $course->delete();
        return ['deleted' => true];
    }

    /* ---------- Enseignants ---------- */

    public function teachers()
    {
        return Teacher::with('user')->withCount('courses')->get()->sortBy(fn ($t) => $t->user->last_name)->values()
            ->map(fn ($t) => Present::teacher($t) + ['courseCount' => $t->courses_count]);
    }

    public function saveTeacher(Request $request, ?Teacher $teacher = null)
    {
        $v = $request->all();
        Horizon::failIf(['lastName' => self::req($v['lastName'] ?? '', 'Le nom'), 'firstName' => self::req($v['firstName'] ?? '', 'Le prénom'), 'specialty' => self::req($v['specialty'] ?? '', 'La spécialité')]);
        $email = mb_strtolower(trim($v['email'] ?? ''));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) Horizon::failIf(['email' => 'Adresse e-mail invalide.']);
        if (User::where('email', $email)->where('id', '!=', $teacher?->user_id ?? 0)->exists()) Horizon::failIf(['email' => 'Cette adresse est déjà utilisée.']);
        $userData = ['first_name' => trim($v['firstName']), 'last_name' => trim($v['lastName']), 'email' => $email, 'phone' => trim($v['phone'] ?? '')];
        $teacherData = ['title' => ($v['title'] ?? '') ?: 'M.', 'specialty' => trim($v['specialty']), 'status' => ($v['status'] ?? '') ?: 'active'];
        DB::transaction(function () use ($teacher, $userData, $teacherData) {
            if ($teacher?->exists) {
                $teacher->user->update($userData + ['active' => $teacherData['status'] === 'active']);
                $teacher->update($teacherData);
            } else {
                $user = User::create($userData + ['password' => StudentController::DEFAULT_PASSWORD, 'role' => 'teacher', 'role_label' => 'Enseignant']);
                $n = (Teacher::max('id') ?? 0) + 1;
                Teacher::create($teacherData + ['user_id' => $user->id, 'matricule' => 'ENS-'.str_pad((string) $n, 4, '0', STR_PAD_LEFT)]);
            }
        });
        return ['saved' => true];
    }

    public function deleteTeacher(Teacher $teacher)
    {
        if ($teacher->courses()->exists()) Horizon::fail('Cet enseignant est assigné à des cours. Réassigner ces cours avant.');
        $teacher->user->delete();
        return ['deleted' => true];
    }
}
