<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AbsenceRequest;
use App\Models\Activity;
use App\Models\Alert;
use App\Models\AttendanceSession;
use App\Models\SchoolClass;
use App\Models\Slot;
use App\Models\Student;
use App\Models\Teacher;
use App\Support\Horizon;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/** Tableau de bord et rapports de présence. */
class ReportController extends Controller
{
    private const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    private const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    private const WEEK = [1 => 'Lun', 2 => 'Mar', 3 => 'Mer', 4 => 'Jeu', 5 => 'Ven'];

    private static function sessions(?string $from = null, ?string $to = null, $classId = null): Collection
    {
        $q = AttendanceSession::with('records:id,session_id,status,student_id')->where('status', 'validated');
        if ($from) $q->where('date', '>=', $from);
        if ($to) $q->where('date', '<=', $to);
        if ($classId) $q->where('class_id', $classId);
        return $q->get();
    }

    private static function agg(Collection $sessions): array
    {
        $a = Horizon::blank();
        foreach ($sessions as $se) foreach ($se->records as $r) $a[$r->status]++;
        return $a;
    }

    private static function dailyTrend(Collection $sessions, string $from, string $to): array
    {
        $map = [];
        foreach ($sessions as $se) {
            $d = $se->date->toDateString();
            $map[$d] ??= Horizon::blank();
            foreach ($se->records as $r) $map[$d][$r->status]++;
        }
        $out = [];
        for ($d = Carbon::parse($from); $d->toDateString() <= $to; $d->addDay()) {
            $iso = $d->toDateString();
            if (!isset($map[$iso])) continue;
            $out[] = ['date' => $iso, 'label' => $d->format('d/m'), 'rate' => Horizon::rate($map[$iso])] + $map[$iso];
        }
        return $out;
    }

    public function report(Request $request)
    {
        $from = $request->input('from');
        $to = $request->input('to');
        if (!$from || !$to) Horizon::fail('Indiquer la période du rapport.');
        $classId = $request->input('classId') ?: null;
        $sessions = self::sessions($from, $to, $classId);
        $students = Student::with(['user', 'schoolClass'])->get()->keyBy('id');
        $total = Horizon::blank();
        $byClass = $byStudent = $weekday = $week = $month = [];
        foreach ($sessions as $se) {
            $d = $se->date;
            $byClass[$se->class_id] ??= Horizon::blank() + ['sessions' => 0];
            $byClass[$se->class_id]['sessions']++;
            $wd = $d->dayOfWeek;
            $weekday[$wd] ??= Horizon::blank();
            $wk = $d->copy()->startOfWeek(Carbon::MONDAY)->toDateString();
            $week[$wk] ??= Horizon::blank() + ['sessions' => 0];
            $week[$wk]['sessions']++;
            $mo = $d->format('Y-m');
            $month[$mo] ??= Horizon::blank() + ['sessions' => 0];
            $month[$mo]['sessions']++;
            foreach ($se->records as $r) {
                if (!$students->has($r->student_id)) continue;
                $st = $r->status;
                $total[$st]++; $byClass[$se->class_id][$st]++; $weekday[$wd][$st]++; $week[$wk][$st]++; $month[$mo][$st]++;
                $byStudent[$r->student_id] ??= Horizon::blank();
                $byStudent[$r->student_id][$st]++;
            }
        }
        $classes = SchoolClass::orderBy('name')->get();
        $classRows = $classes->filter(fn ($c) => isset($byClass[$c->id]))->map(fn ($c) => ['id' => (string) $c->id, 'name' => $c->name] + $byClass[$c->id] + ['rate' => Horizon::rate($byClass[$c->id])])->values();
        $studentRows = collect($byStudent)->map(function ($a, $sid) use ($students) {
            $s = $students[$sid];
            return ['id' => (string) $sid, 'name' => "{$s->user->last_name} {$s->user->first_name}", 'matricule' => $s->matricule,
                'className' => $s->schoolClass?->name ?? '-'] + $a + ['total' => array_sum($a), 'rate' => Horizon::rate($a)];
        })->sort(fn ($a, $b) => $b['absent'] <=> $a['absent'] ?: strcmp($a['name'], $b['name']))->values();
        ksort($week);
        ksort($month);
        $weekly = collect($week)->map(function ($a, $k) {
            $d = Carbon::parse($k);
            return ['key' => $k, 'label' => 'Sem. du '.$d->day.' '.self::MONTHS_SHORT[$d->month - 1]] + $a + ['rate' => Horizon::rate($a)];
        })->values();
        $monthly = collect($month)->map(function ($a, $k) {
            [$y, $m] = explode('-', $k);
            return ['key' => $k, 'label' => ucfirst(self::MONTHS[(int) $m - 1]).' '.$y] + $a + ['rate' => Horizon::rate($a)];
        })->values();
        return [
            'range' => ['from' => $from, 'to' => $to],
            'classLabel' => $classId ? ($classes->firstWhere('id', $classId)?->name ?? '-') : 'Toutes les classes',
            'kpis' => $total + ['total' => array_sum($total), 'rate' => Horizon::rate($total), 'sessions' => $sessions->count()],
            'byClass' => $classRows, 'byStudent' => $studentRows,
            'weekdays' => collect(self::WEEK)->map(fn ($label, $v) => ['label' => $label, 'absent' => $weekday[$v]['absent'] ?? 0, 'late' => $weekday[$v]['late'] ?? 0])->values(),
            'weekly' => $weekly, 'monthly' => $monthly, 'trend' => self::dailyTrend($sessions, $from, $to),
            'school' => Horizon::setting('school', []), 'academicYear' => Horizon::setting('academicYear', ['label' => ''])['label'],
        ];
    }

    public function dashboard()
    {
        $today = Carbon::today();
        $t = $today->toDateString();
        $all = self::sessions($today->copy()->subDays(30)->toDateString(), $t);
        $refDate = $all->map(fn ($s) => $s->date->toDateString())->max() ?? $t;
        $day = self::agg($all->filter(fn ($s) => $s->date->toDateString() === $refDate));
        $d7 = $today->copy()->subDays(7)->toDateString();
        $d14 = $today->copy()->subDays(14)->toDateString();
        $last7 = $all->filter(fn ($s) => $s->date->toDateString() > $d7);
        $prev7 = $all->filter(fn ($s) => $s->date->toDateString() <= $d7 && $s->date->toDateString() > $d14);
        $last30 = $all;
        $a30 = self::agg($last30);
        $byClass = SchoolClass::orderBy('name')->get()->map(fn ($c) => ['name' => $c->name, 'rate' => Horizon::rate(self::agg($last30->where('class_id', $c->id)))])
            ->filter(fn ($c) => $c['rate'] > 0)->values();

        $nowMin = (int) now()->format('G') * 60 + (int) now()->format('i');
        $slots = Slot::with(['course.subject', 'schoolClass', 'teacher.user'])->get();
        $upcoming = [];
        for ($off = 0; $off < 8 && count($upcoming) < 5; $off++) {
            $d = $today->copy()->addDays($off);
            $list = $slots->filter(fn ($s) => $s->day === $d->dayOfWeek && ($off > 0 || Horizon::toMinutes($s->start) > $nowMin))->sortBy(fn ($s) => Horizon::toMinutes($s->start));
            foreach ($list as $s) {
                if (count($upcoming) >= 5) break;
                $upcoming[] = ['id' => "{$s->id}-$off", 'date' => $d->toDateString(), 'offset' => $off, 'start' => $s->start, 'end' => $s->end, 'room' => $s->room,
                    'subjectName' => $s->course?->subject?->name, 'className' => $s->schoolClass?->name, 'teacherName' => Horizon::teacherName($s->teacher)];
            }
        }
        $alerts = Alert::with(['student.user', 'student.schoolClass'])->where('status', 'open')->latest()->limit(4)->get()->map(fn ($a) => [
            'id' => (string) $a->id, 'kind' => $a->kind, 'studentId' => (string) $a->student_id, 'count' => $a->count, 'periodDays' => $a->period_days,
            'status' => $a->status, 'createdAt' => $a->created_at->toIso8601String(), 'studentName' => Horizon::studentName($a->student), 'className' => $a->student?->schoolClass?->name,
        ]);
        return [
            'totals' => ['students' => Student::where('status', 'active')->count(), 'teachers' => Teacher::count(), 'classes' => SchoolClass::count()],
            'refDate' => $refDate, 'isToday' => $refDate === $t,
            'day' => $day + ['rate' => Horizon::rate($day), 'total' => array_sum($day)],
            'rate30' => Horizon::rate($a30), 'delta' => round(Horizon::rate(self::agg($last7)) - Horizon::rate(self::agg($prev7)), 1),
            'trend7' => self::dailyTrend($last7, $today->copy()->subDays(6)->toDateString(), $t),
            'trend30' => self::dailyTrend($last30, $today->copy()->subDays(29)->toDateString(), $t),
            'byClass' => $byClass, 'distribution' => $a30, 'upcoming' => $upcoming, 'alerts' => $alerts,
            'openAlertCount' => Alert::where('status', 'open')->count(),
            'pendingRequests' => AbsenceRequest::where('status', 'pending')->count(),
            'activities' => Activity::latest()->orderByDesc('id')->limit(6)->get()->map(fn ($a) => ['id' => (string) $a->id, 'kind' => $a->kind, 'text' => $a->text, 'at' => $a->created_at->toIso8601String()]),
        ];
    }
}
