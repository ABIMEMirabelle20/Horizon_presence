<?php

namespace App\Http\Controllers\Portal;

use App\Models\AbsenceRequest;
use App\Models\AttendanceRecord;
use App\Models\Student;
use App\Support\Horizon;
use Illuminate\Support\Collection;

/** Calculs partagés par les espaces Élèves et Parents. */
class PortalData
{
    public const COULEURS = ['blue', 'teal', 'sky'];
    public const TONES = ['royal', 'steel', 'fresh'];

    /** Présences validées d'un élève, de la plus récente à la plus ancienne. */
    public static function records(Student $s): Collection
    {
        return AttendanceRecord::with('session.course.subject')->where('student_id', $s->id)
            ->whereHas('session', fn ($q) => $q->where('status', 'validated'))->get()
            ->sortByDesc(fn ($r) => $r->session->date->toDateString().' '.$r->session->start)->values();
    }

    public static function requests(Student $s): Collection
    {
        return AbsenceRequest::where('student_id', $s->id)->orderByDesc('created_at')->orderByDesc('id')->get();
    }

    /** Demande (la plus favorable) qui couvre une présence : rattachée à la séance, ou couvrant sa date. */
    public static function requestFor(AttendanceRecord $r, Collection $requests): ?AbsenceRequest
    {
        $date = $r->session->date->toDateString();
        $match = $requests->filter(fn ($q) => $q->type === 'permission' && ($q->record_id === $r->id
            || (!$q->record_id && $q->absence_date->toDateString() <= $date && ($q->end_date ?? $q->absence_date)->toDateString() >= $date)));
        return $match->first(fn ($q) => in_array($q->status, ['approved', 'processed'], true))
            ?? $match->first(fn ($q) => in_array($q->status, ['pending', 'pending_parent'], true)) ?? $match->first();
    }

    public static function justified(?AbsenceRequest $q): bool
    {
        return $q && in_array($q->status, ['approved', 'processed'], true);
    }

    public static function notification($n): array
    {
        return ['id' => (string) $n->id, 'type' => $n->type, 'title' => $n->title, 'message' => $n->message, 'date' => $n->created_at->format('Y-m-d\TH:i:s'), 'read' => $n->read];
    }

    public static function slotsFor(?int $classId): Collection
    {
        return $classId ? \App\Models\Slot::with(['course.subject', 'course.teacher.user'])->where('class_id', $classId)->orderBy('day')->orderBy('start')->get() : collect();
    }
}
