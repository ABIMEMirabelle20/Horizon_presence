<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\Correction;
use App\Models\Course;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Support\Horizon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/** Supervision des présences. */
class AttendanceController extends Controller
{
    public const STATUSES = ['present', 'absent', 'late'];

    public static function summarize(AttendanceSession $se): array
    {
        $c = Horizon::blank();
        foreach ($se->records as $r) $c[$r->status]++;
        return [
            'id' => (string) $se->id, 'date' => $se->date->toDateString(), 'start' => $se->start, 'end' => $se->end, 'room' => $se->room ?? '',
            'status' => $se->status, 'classId' => (string) $se->class_id, 'courseId' => (string) $se->course_id, 'teacherId' => Present::id($se->teacher_id),
            'className' => $se->schoolClass?->name ?? '-', 'subjectName' => $se->course?->subject?->name ?? 'Cours',
            'teacherName' => Horizon::teacherName($se->teacher), 'corrected' => ($se->corrections_count ?? $se->corrections()->count()) > 0,
        ] + $c + ['total' => array_sum($c), 'rate' => Horizon::rate($c)];
    }

    public function index(Request $request)
    {
        $q = AttendanceSession::with(['records:id,session_id,status,student_id', 'schoolClass', 'course.subject', 'teacher.user'])->withCount('corrections')
            ->orderByDesc('date')->orderByDesc('start');
        foreach (['classId' => 'class_id', 'teacherId' => 'teacher_id', 'courseId' => 'course_id'] as $in => $col) {
            if ($request->filled($in)) $q->where($col, $request->input($in));
        }
        if ($request->filled('from')) $q->where('date', '>=', $request->input('from'));
        if ($request->filled('to')) $q->where('date', '<=', $request->input('to'));
        if ($request->filled('studentId')) $q->whereHas('records', fn ($r) => $r->where('student_id', $request->input('studentId')));
        $needle = Str::lower(Str::ascii((string) $request->input('q', '')));
        return $q->get()->map(fn ($se) => self::summarize($se))->filter(function ($s) use ($request, $needle) {
            if ($request->input('flag') === 'corrected' && !$s['corrected']) return false;
            if ($request->input('flag') === 'low' && $s['rate'] >= 80) return false;
            if ($needle && !str_contains(Str::lower(Str::ascii("{$s['subjectName']} {$s['className']} {$s['teacherName']} {$s['room']}")), $needle)) return false;
            return true;
        })->values();
    }

    public function show(AttendanceSession $session)
    {
        $session->load(['records.student.user', 'records.student.parentUser', 'records.student.schoolClass', 'corrections.student.user', 'schoolClass', 'course.subject', 'teacher.user']);
        $rows = $session->records->filter(fn ($r) => $r->student)->sortBy(fn ($r) => $r->student->user->last_name)->values()
            ->map(fn ($r) => ['student' => Present::student($r->student), 'status' => $r->status]);
        $corrections = $session->corrections->sortByDesc('id')->values()->map(fn ($c) => [
            'id' => (string) $c->id, 'studentId' => (string) $c->student_id, 'from' => $c->from, 'to' => $c->to, 'reason' => $c->reason,
            'by' => $c->by, 'at' => $c->created_at->toIso8601String(), 'studentName' => Horizon::studentName($c->student),
        ]);
        return self::summarize($session) + ['rows' => $rows, 'corrections' => $corrections];
    }

    public function correct(Request $request, AttendanceSession $session)
    {
        $reason = trim((string) $request->input('reason'));
        $status = $request->input('status');
        if (mb_strlen($reason) < 8) Horizon::fail('Le motif de correction est obligatoire (8 caractères minimum).', ['reason' => 'Saisir un motif détaillé (8 caractères minimum).']);
        if (!in_array($status, self::STATUSES, true)) Horizon::fail('Statut invalide.', ['status' => 'Choisir un statut.']);
        $record = AttendanceRecord::where('session_id', $session->id)->where('student_id', $request->input('studentId'))->first();
        if (!$record) Horizon::fail('Enregistrement introuvable.', [], 404);
        if ($record->status === $status) Horizon::fail('Le statut choisi est identique au statut actuel.', ['status' => 'Choisir un statut différent.']);
        $from = $record->status;
        $record->update(['status' => $status, 'mode' => 'manual', 'marked_at' => now()]);
        Correction::create(['session_id' => $session->id, 'student_id' => $record->student_id, 'from' => $from, 'to' => $status, 'reason' => $reason, 'by' => $request->user()->full_name]);
        $student = Student::with('user')->find($record->student_id);
        Horizon::activity('attendance', 'Correction de présence de '.Horizon::studentName($student)." ($from vers $status)");
        return ['corrected' => true];
    }

    public function options()
    {
        return [
            'classes' => SchoolClass::orderBy('name')->get()->map(fn ($c) => ['value' => (string) $c->id, 'label' => $c->name]),
            'teachers' => Teacher::with('user')->get()->map(fn ($t) => ['value' => (string) $t->id, 'label' => Horizon::teacherName($t)]),
            'courses' => Course::with(['subject', 'schoolClass'])->get()->map(fn ($co) => ['value' => (string) $co->id, 'label' => "{$co->subject?->name} ({$co->schoolClass?->name})"]),
            'students' => Student::with('user')->get()->map(fn ($s) => ['value' => (string) $s->id, 'label' => "{$s->user->last_name} {$s->user->first_name}"])
                ->sortBy('label', SORT_NATURAL | SORT_FLAG_CASE)->values(),
        ];
    }
}
