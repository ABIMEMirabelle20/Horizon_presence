<?php

namespace App\Http\Controllers\Portal;

use App\Http\Controllers\Controller;
use App\Models\AbsenceRequest;
use App\Models\AttendanceRecord;
use App\Models\Student;
use App\Support\Horizon;
use Illuminate\Http\Request;

/** Espace Parents : enfants, assiduité, emploi du temps, justifications. */
class ParentController extends Controller
{
    private function children(Request $request)
    {
        return Student::with(['user', 'schoolClass'])->where('parent_user_id', $request->user()->id)->orderBy('id')->get();
    }

    private static function justification(AbsenceRequest $q): array
    {
        return ['id' => $q->id, 'childId' => $q->student_id, 'date' => $q->absence_date->toDateString(),
            'course' => $q->course?->subject?->name ?? ($q->record?->session?->course?->subject?->name ?? ($q->end_date && $q->end_date->ne($q->absence_date) ? 'Plusieurs jours' : 'Journée')),
            'reason' => $q->reason, 'status' => ['pending_parent' => 'to_validate', 'approved' => 'accepted', 'processed' => 'accepted', 'rejected' => 'rejected'][$q->status] ?? 'pending',
            'comment' => $q->admin_comment ?? ''];
    }

    public function bootstrap(Request $request)
    {
        $user = $request->user();
        $children = $this->children($request);
        $records = [];
        $schedule = [];
        $justifications = collect();
        foreach ($children as $c) {
            $requests = PortalData::requests($c)->load(['course.subject', 'record.session.course.subject']);
            $justifications = $justifications->merge($requests->where('type', 'permission'));
            foreach (PortalData::records($c)->sortBy(fn ($r) => $r->session->date->toDateString().' '.$r->session->start) as $r) {
                $q = $r->status === 'absent' ? PortalData::requestFor($r, $requests) : null;
                $status = $r->status === 'absent' ? (PortalData::justified($q) ? 'excused' : 'absent') : 'present';
                $reason = $r->status !== 'absent' ? '' : ($q ? ($q->status === 'pending_parent' ? 'À valider par vous' : ($q->status === 'pending' ? 'Demande en cours' : ($q->status === 'rejected' ? 'Justification refusée' : $q->reason))) : 'Motif non renseigné');
                $records[] = ['id' => $r->id, 'childId' => $c->id, 'date' => $r->session->date->toDateString(), 'course' => $r->session->course?->subject?->name ?? 'Cours',
                    'time' => $r->session->start, 'status' => $status, 'late' => $r->status === 'late', 'reason' => $reason];
            }
            $subjects = [];
            $schedule[$c->id] = PortalData::slotsFor($c->class_id)->map(function ($sl) use (&$subjects) {
                $subjects[$sl->course->subject_id] ??= PortalData::TONES[count($subjects) % 3];
                return ['day' => $sl->day, 'time' => "{$sl->start}–{$sl->end}", 'course' => $sl->course->subject->name, 'room' => $sl->room, 'tone' => $subjects[$sl->course->subject_id]];
            })->values();
        }
        return [
            'profile' => ['memberSince' => $user->created_at?->format('d/m/Y'), 'lastLogin' => $user->last_login_at?->format('d/m/Y · H:i') ?? '-',
                'phone' => $user->phone ?? '', 'address' => $user->address ?? ''],
            'children' => $children->map(fn ($c) => ['id' => $c->id, 'name' => $c->name, 'className' => $c->schoolClass?->name ?? 'Non affecté'])->values(),
            'attendanceRecords' => $records,
            'scheduleSlots' => (object) $schedule,
            'justifications' => $justifications->sortByDesc('created_at')->values()->map(fn ($q) => self::justification($q)),
            'notifications' => $user->appNotifications()->latest()->get()->map(fn ($n) => PortalData::notification($n)),
        ];
    }

    public function justify(Request $request)
    {
        $child = $this->children($request)->firstWhere('id', (int) $request->input('childId'));
        $date = (string) $request->input('date');
        $reason = trim((string) $request->input('reason'));
        $e = [];
        if (!$child) $e['child'] = 'Choisissez un enfant.';
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) $e['date'] = 'Choisissez une date sur le calendrier.';
        if (mb_strlen($reason) < 5) $e['reason'] = 'Le motif doit contenir au moins 5 caractères.';
        Horizon::failIf($e);
        $record = AttendanceRecord::with('session')->where('student_id', $child->id)->where('status', 'absent')
            ->whereHas('session', fn ($q) => $q->where('date', $date))->first();
        if (AbsenceRequest::where('student_id', $child->id)->whereIn('status', ['pending', 'pending_parent'])->whereDate('absence_date', $date)->exists()) {
            Horizon::fail('Une demande est déjà en attente pour cette date.', ['date' => 'Une demande est déjà en attente pour cette date.']);
        }
        $file = trim((string) $request->input('fichier'));
        $q = AbsenceRequest::create([
            'type' => 'permission', 'origin' => 'parent', 'student_id' => $child->id, 'record_id' => $record?->id, 'course_id' => $record?->session->course_id,
            'absence_date' => $date, 'reason' => $reason, 'documents' => $file ? [['name' => $file, 'size' => '-']] : [], 'status' => 'pending', 'created_by' => $request->user()->id,
        ]);
        Horizon::notifyAdmins('request', 'Justification déposée par un parent', "{$request->user()->full_name} justifie l'absence de {$child->name} du ".date('d/m/Y', strtotime($date)).' : '.$reason, '/requests', $child->id);
        Horizon::activity('request', "Le parent de {$child->name} a déposé une justification");
        return self::justification($q->load(['course.subject', 'record.session.course.subject']));
    }

    public function validateChildRequest(Request $request, AbsenceRequest $absenceRequest)
    {
        $childIds = $this->children($request)->pluck('id')->all();
        if (!in_array($absenceRequest->student_id, $childIds, true)) {
            abort(403, 'Accès refusé.');
        }
        if ($absenceRequest->status !== 'pending_parent') {
            Horizon::fail("Cette demande n'attend plus votre validation.");
        }
        $decision = $request->input('decision');
        if (!in_array($decision, ['approve', 'reject'], true)) {
            Horizon::fail('Décision invalide.');
        }
        $newStatus = $decision === 'approve' ? 'pending' : 'rejected';
        $absenceRequest->update($newStatus === 'rejected'
            ? ['status' => $newStatus, 'admin_comment' => 'Refusée par le parent.', 'decided_at' => now()]
            : ['status' => $newStatus]);

        $name = Horizon::studentName($absenceRequest->student);
        if ($newStatus === 'pending') {
            Horizon::notifyAdmins('request', "Permission validée par le parent ($name)", $absenceRequest->reason, '/requests', $absenceRequest->student_id);
        }
        Horizon::notify($absenceRequest->student->user_id, 'demande', $newStatus === 'pending' ? 'Demande validée par ton parent' : 'Demande refusée par ton parent',
            $newStatus === 'pending' ? "Elle a été transmise à l'administration." : "Elle n'a pas été transmise à l'administration.");
        return self::justification($absenceRequest->fresh(['course.subject', 'record.session.course.subject']));
    }
}
