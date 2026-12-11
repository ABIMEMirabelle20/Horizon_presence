<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AbsenceRequest;
use App\Models\Student;
use App\Support\Horizon;
use Illuminate\Http\Request;

/** Demandes de permission et plaintes. */
class RequestController extends Controller
{
    public static function decorate(AbsenceRequest $r): array
    {
        $s = $r->student;
        return [
            'id' => (string) $r->id, 'type' => $r->type, 'origin' => $r->origin, 'studentId' => (string) $r->student_id,
            'absenceDate' => $r->absence_date->toDateString(), 'endDate' => $r->end_date?->toDateString(),
            'reason' => $r->reason, 'documents' => $r->documents ?? [], 'status' => $r->status,
            'createdAt' => $r->created_at->toIso8601String(), 'courseId' => Present::id($r->course_id),
            'adminComment' => $r->admin_comment ?? '', 'decidedAt' => $r->decided_at?->toIso8601String(),
            'studentName' => Horizon::studentName($s), 'matricule' => $s?->matricule ?? '-', 'className' => $s?->schoolClass?->name ?? '-',
            'parent' => $s ? Present::student($s)['parent'] : null, 'courseName' => $r->course?->subject?->name,
        ];
    }

    private static function with()
    {
        return AbsenceRequest::with(['student.user', 'student.parentUser', 'student.schoolClass', 'course.subject']);
    }

    public function index()
    {
        // Les demandes d'élèves n'arrivent ici qu'après validation du parent.
        return self::with()->where('status', '!=', 'pending_parent')->orderByDesc('created_at')->orderByDesc('id')->get()->map(fn ($r) => self::decorate($r));
    }

    public function decide(Request $request, AbsenceRequest $absenceRequest)
    {
        $r = $absenceRequest->load(['student.user', 'student.parentUser', 'student.schoolClass', 'course.subject']);
        $status = $request->input('status');
        $comment = trim((string) $request->input('comment'));
        if (!in_array($status, ['approved', 'rejected', 'processed'], true)) Horizon::fail('Décision invalide.');
        if ($r->status !== 'pending') Horizon::fail('Cette demande a déjà été traitée.');
        if ($status === 'rejected' && mb_strlen($comment) < 8) Horizon::fail('Un motif de refus est obligatoire.', ['comment' => 'Saisir le motif du refus (8 caractères minimum).']);
        if ($r->type === 'complaint' && $status === 'processed' && mb_strlen($comment) < 8) Horizon::fail('Une réponse à la plainte est obligatoire.', ['comment' => 'Saisir la réponse apportée (8 caractères minimum).']);
        $r->update(['status' => $status, 'admin_comment' => $comment ?: ($status === 'approved' ? 'Demande approuvée.' : ''), 'decided_at' => now()]);

        $name = Horizon::studentName($r->student);
        $verb = ['approved' => 'approuvée', 'rejected' => 'rejetée', 'processed' => 'traitée'][$status];
        $label = $r->type === 'permission' ? 'Permission' : 'Plainte';
        $date = $r->absence_date->format('d/m/Y');
        Horizon::activity('request', "$label de $name $verb");
        Horizon::notifyAdmins('request', "$label $verb", "La demande de $name a été $verb. Le parent a été informé.", '/requests', $r->student_id);
        $accepted = $status !== 'rejected';
        Horizon::notify($r->student?->user_id, 'demande', $accepted ? 'Demande acceptée' : 'Demande refusée', "Ta demande du $date a été $verb.".($r->admin_comment ? " {$r->admin_comment}" : ''));
        Horizon::notify($r->student?->parent_user_id, $accepted ? 'success' : 'info', $accepted ? 'Justification acceptée' : 'Justification refusée',
            "La demande du $date concernant {$r->student?->user->first_name} a été $verb.", null, $r->student_id);
        return self::decorate($r->fresh(['student.user', 'student.parentUser', 'student.schoolClass', 'course.subject']));
    }
}
