<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Slot;
use App\Models\Teacher;
use App\Support\Horizon;
use Illuminate\Http\Request;

/** Emploi du temps avec détection des conflits de classe, d'enseignant et de salle. */
class TimetableController extends Controller
{
    public static function raw(Slot $s): array
    {
        return ['id' => (string) $s->id, 'classId' => (string) $s->class_id, 'courseId' => (string) $s->course_id,
            'teacherId' => Present::id($s->teacher_id), 'day' => $s->day, 'start' => $s->start, 'end' => $s->end, 'room' => $s->room];
    }

    public static function conflicts(array $slot, $ignoreId = null): array
    {
        $teacherId = Course::find($slot['courseId'] ?? 0)?->teacher_id;
        $day = (int) ($slot['day'] ?? 0);
        if (empty($slot['start']) || empty($slot['end'])) return [];
        $start = Horizon::toMinutes($slot['start']);
        $end = Horizon::toMinutes($slot['end']);
        $room = mb_strtolower(trim($slot['room'] ?? ''));
        $out = [];
        foreach (Slot::where('day', $day)->where('id', '!=', $ignoreId ?: 0)->get() as $s) {
            if (!($start < Horizon::toMinutes($s->end) && Horizon::toMinutes($s->start) < $end)) continue;
            $when = 'de '.str_replace(':', 'h', $s->start).' à '.str_replace(':', 'h', $s->end);
            if ((string) $s->class_id === (string) ($slot['classId'] ?? '')) $out[] = "La classe a déjà un cours $when.";
            if ($teacherId && $s->teacher_id === $teacherId) $out[] = Horizon::teacherName(Teacher::with('user')->find($teacherId))." enseigne déjà $when.";
            if ($room && mb_strtolower($s->room) === $room) $out[] = 'La salle '.trim($slot['room'])." est occupée $when.";
        }
        return array_values(array_unique($out));
    }

    public function index(Request $request)
    {
        $q = Slot::with(['course.subject', 'schoolClass', 'teacher.user']);
        if ($request->filled('classId')) $q->where('class_id', $request->input('classId'));
        if ($request->filled('teacherId')) $q->where('teacher_id', $request->input('teacherId'));
        return $q->get()->map(fn ($s) => self::raw($s) + [
            'subjectId' => Present::id($s->course?->subject_id), 'subjectName' => $s->course?->subject?->name ?? 'Cours',
            'subjectCode' => $s->course?->subject?->code ?? '', 'className' => $s->schoolClass?->name ?? '-',
            'teacherName' => Horizon::teacherName($s->teacher),
        ]);
    }

    public function preview(Request $request)
    {
        return self::conflicts($request->all(), $request->input('ignoreId'));
    }

    public function save(Request $request, ?Slot $slot = null)
    {
        $v = $request->all();
        $e = [];
        if (empty($v['classId'])) $e['classId'] = 'Choisir une classe.';
        if (empty($v['courseId'])) $e['courseId'] = 'Choisir un cours.';
        if (!trim($v['room'] ?? '')) $e['room'] = 'Indiquer la salle.';
        if (empty($v['start'])) $e['start'] = "Indiquer l'heure de début.";
        if (empty($v['end'])) $e['end'] = "Indiquer l'heure de fin.";
        if (!empty($v['start']) && !empty($v['end']) && Horizon::toMinutes($v['end']) <= Horizon::toMinutes($v['start'])) $e['end'] = "L'heure de fin doit suivre l'heure de début.";
        if (!empty($v['start']) && Horizon::toMinutes($v['start']) < 7 * 60) $e['start'] = 'Les cours commencent à partir de 07h00.';
        if (!empty($v['end']) && Horizon::toMinutes($v['end']) > 20 * 60) $e['end'] = 'Les cours se terminent avant 20h00.';
        Horizon::failIf($e);
        $course = Course::with('schoolClass')->find($v['courseId']);
        if (!$course) Horizon::fail('Cours introuvable.', ['courseId' => 'Cours introuvable.']);
        if ((string) $course->class_id !== (string) $v['classId']) Horizon::fail('Ce cours ne fait pas partie de la classe choisie.', ['courseId' => 'Ce cours appartient à une autre classe.']);
        $conflicts = self::conflicts($v, $slot?->id);
        if ($conflicts) Horizon::fail(implode(' ', $conflicts), ['conflicts' => $conflicts]);
        $data = ['class_id' => $v['classId'], 'course_id' => $course->id, 'teacher_id' => $course->teacher_id, 'day' => (int) $v['day'],
            'start' => $v['start'], 'end' => $v['end'], 'room' => trim($v['room'])];
        $slot?->exists ? $slot->update($data) : Slot::create($data);
        Horizon::activity('timetable', "Modification de l'emploi du temps de {$course->schoolClass->name}");
        return ['saved' => true];
    }

    public function destroy(Slot $slot)
    {
        $slot->delete();
        return ['deleted' => true];
    }
}
