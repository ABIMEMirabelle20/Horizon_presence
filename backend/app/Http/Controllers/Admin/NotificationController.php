<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AbsenceRequest;
use App\Models\Alert;
use App\Models\AppNotification;
use App\Support\Horizon;
use Illuminate\Http\Request;

/** Notifications de l'administrateur connecté, alertes d'absences et pastilles de comptage. */
class NotificationController extends Controller
{
    public static function present(AppNotification $n): array
    {
        return ['id' => (string) $n->id, 'type' => $n->type, 'title' => $n->title, 'message' => $n->message, 'link' => $n->link,
            'studentId' => Present::id($n->student_id), 'read' => $n->read, 'createdAt' => $n->created_at->toIso8601String()];
    }

    public function index(Request $request)
    {
        return $request->user()->appNotifications()->latest()->orderByDesc('id')->get()->map(fn ($n) => self::present($n));
    }

    public function setRead(Request $request, AppNotification $notification)
    {
        abort_unless($notification->user_id === $request->user()->id, 404);
        $notification->update(['read' => (bool) $request->input('read', true)]);
        return ['id' => (string) $notification->id, 'read' => $notification->read];
    }

    public function readAll(Request $request)
    {
        $request->user()->appNotifications()->update(['read' => true]);
        return ['ok' => true];
    }

    public function destroy(Request $request, AppNotification $notification)
    {
        abort_unless($notification->user_id === $request->user()->id, 404);
        $notification->delete();
        return ['deleted' => true];
    }

    public function badges(Request $request)
    {
        $latest = $request->user()->appNotifications()->latest()->orderByDesc('id')->limit(4)->get()->map(fn ($n) => self::present($n));
        return [
            'unread' => $request->user()->appNotifications()->where('read', false)->count(),
            'pendingRequests' => AbsenceRequest::where('status', 'pending')->count(),
            'openAlerts' => Alert::where('status', 'open')->count(),
            'latest' => $latest,
        ];
    }

    public static function decorateAlert(Alert $a): array
    {
        $s = $a->student;
        return [
            'id' => (string) $a->id, 'kind' => $a->kind, 'studentId' => (string) $a->student_id, 'classId' => Present::id($a->class_id),
            'count' => $a->count, 'periodDays' => $a->period_days, 'status' => $a->status, 'note' => $a->note ?? '',
            'createdAt' => $a->created_at->toIso8601String(), 'lastContactAt' => $a->last_contact_at?->toIso8601String(),
            'studentName' => Horizon::studentName($s), 'matricule' => $s?->matricule ?? '-', 'className' => $s?->schoolClass?->name ?? '-',
            'parent' => $s ? Present::student($s)['parent'] : null, 'threshold' => (int) Horizon::attendanceSettings()['repeatedThreshold'],
        ];
    }

    public function alerts()
    {
        return Alert::with(['student.user', 'student.parentUser', 'student.schoolClass'])->latest()->orderByDesc('id')->get()->map(fn ($a) => self::decorateAlert($a));
    }

    public function updateAlert(Request $request, Alert $alert)
    {
        $status = $request->input('status') === 'handled' ? 'handled' : 'open';
        $note = trim((string) $request->input('note'));
        if ($status === 'handled' && mb_strlen($note) < 5) Horizon::fail('Une note de suivi est obligatoire.', ['note' => 'Saisir une note de suivi (5 caractères minimum).']);
        $alert->update(['status' => $status, 'note' => $note]);
        $alert->load(['student.user', 'student.parentUser', 'student.schoolClass']);
        Horizon::activity('alert', 'Alerte de '.Horizon::studentName($alert->student).' '.($status === 'handled' ? 'marquée comme traitée' : 'rouverte'));
        return self::decorateAlert($alert);
    }

    public function contactParent(Alert $alert)
    {
        $s = $alert->student?->load(['user', 'parentUser']);
        if (!$s) Horizon::fail('Élève introuvable.', [], 404);
        if (!$s->parentUser) Horizon::fail("Aucun parent n'est rattaché à cet élève.");
        $name = Horizon::studentName($s);
        Horizon::notify($s->parent_user_id, 'alert', 'Message de l’administration',
            "L'administration souhaite échanger avec vous au sujet des absences de {$s->user->first_name} ({$alert->count} absence(s)). Merci de prendre contact avec l'établissement.", null, $s->id);
        Horizon::notifyAdmins('absence', "Parent de $name contacté", "Un message a été envoyé à {$s->parentUser->full_name} ({$s->parentUser->email}) dans son espace parent.");
        $alert->update(['last_contact_at' => now()]);
        Horizon::activity('alert', "Message envoyé au parent de $name");
        return ['sent' => true, 'to' => $s->parentUser->email];
    }
}
