<?php

namespace App\Http\Controllers\Portal;

use App\Http\Controllers\Controller;
use App\Models\AbsenceRequest;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\Student;
use App\Support\Horizon;
use Illuminate\Http\Request;

/** Espace Élèves : emploi du temps, historique, demandes, scan de présence. */
class StudentController extends Controller
{
    private function student(Request $request): Student
    {
        $s = $request->user()->student;
        abort_unless($s, 403, "Aucun dossier élève n'est rattaché à ce compte.");
        return $s->load(['user', 'schoolClass', 'parentUser']);
    }

    public static function demande(AbsenceRequest $q): array
    {
        $statut = ['pending_parent' => 'attente_parent', 'pending' => 'en_attente', 'approved' => 'acceptee', 'processed' => 'acceptee', 'rejected' => 'refusee'][$q->status] ?? 'en_attente';
        $base = ['id' => $q->id, 'motif' => $q->reason, 'statut' => $statut, 'creeLe' => $q->created_at->toDateString(), 'commentaire' => $q->admin_comment ?? ''];
        if ($q->origin === 'justification' || ($q->record_id && $q->origin !== 'autorisation')) {
            return $base + ['type' => 'justification', 'absenceId' => $q->record_id, 'date' => $q->absence_date->toDateString()];
        }
        return $base + ['type' => 'autorisation', 'du' => $q->absence_date->toDateString(), 'au' => ($q->end_date ?? $q->absence_date)->toDateString()];
    }

    public function bootstrap(Request $request)
    {
        $s = $this->student($request);
        $requests = PortalData::requests($s);
        $historique = PortalData::records($s)->map(function ($r) use ($requests) {
            $row = ['id' => $r->id, 'date' => $r->session->date->toDateString(), 'matiere' => $r->session->course?->subject?->name ?? 'Cours',
                'creneau' => Horizon::creneau($r->session->start, $r->session->end), 'statut' => $r->status === 'late' ? 'retard' : $r->status];
            if ($r->status === 'absent') $row['justifie'] = PortalData::justified(PortalData::requestFor($r, $requests));
            if ($r->status === 'late' && $r->marked_at) {
                $debut = \Carbon\Carbon::parse($r->session->date->toDateString().' '.$r->session->start);
                if ($r->session->opened_at && $r->session->opened_at->gt($debut)) $debut = $r->session->opened_at;
                $row['minutes'] = max(1, (int) $debut->diffInMinutes(\Carbon\Carbon::parse($r->marked_at)));
            }
            return $row;
        });
        $subjects = [];
        $emploi = PortalData::slotsFor($s->class_id)->filter(fn ($sl) => $sl->day <= 5)->map(function ($sl) use (&$subjects) {
            $subjects[$sl->course->subject_id] ??= PortalData::COULEURS[count($subjects) % 3];
            return ['jour' => Horizon::JOURS[$sl->day], 'creneau' => Horizon::creneau($sl->start, $sl->end), 'matiere' => $sl->course->subject->name,
                'salle' => $sl->room, 'couleur' => $subjects[$sl->course->subject_id], 'enseignant' => Horizon::teacherName($sl->course->teacher)];
        })->values();
        $parent = $s->parentUser;
        return [
            'classInfo' => ['prenom' => $s->user->first_name, 'classe' => $s->schoolClass?->name ?? 'Non affecté'],
            'emploiDuTemps' => $emploi,
            'historique' => $historique,
            'demandes' => $requests->where('type', 'permission')->map(fn ($q) => self::demande($q))->values(),
            'notifications' => $request->user()->appNotifications()->latest()->get()->map(fn ($n) => PortalData::notification($n)),
            'profil' => [
                'matricule' => $s->matricule, 'nom' => $s->user->last_name, 'prenom' => $s->user->first_name,
                'niveau' => $s->schoolClass?->level ?? '-', 'filiere' => $s->schoolClass?->track ?? '-',
                'dateNaissance' => $s->birth_date?->toDateString(), 'email' => $s->user->email, 'telephone' => $s->user->phone ?? '',
                'parents' => $parent ? [['id' => $parent->id, 'nom' => $parent->full_name, 'lien' => $s->parent_relation ?? 'Tuteur', 'telephone' => $parent->phone ?? '']] : [],
            ],
        ];
    }

    /** Séance de présence actuellement ouverte pour la classe de l'élève (sans le jeton ni les codes). */
    public function activeSession(Request $request)
    {
        $s = $this->student($request);
        $se = AttendanceSession::with(['course.subject', 'teacher.user'])->where('class_id', $s->class_id)->where('status', 'open')->latest('opened_at')->first();
        if (!$se) return ['session' => null];
        return ['session' => [
            'id' => $se->id, 'matiere' => $se->course->subject->name, 'salle' => $se->room, 'enseignant' => Horizon::teacherName($se->teacher),
            'creneau' => Horizon::creneau($se->start, $se->end), 'debut' => $se->opened_at->getTimestampMs(), 'finValidite' => $se->expires_at->getTimestampMs(),
            'done' => AttendanceRecord::where('session_id', $se->id)->where('student_id', $s->id)->exists(),
        ]];
    }

    public function scan(Request $request)
    {
        $s = $this->student($request);
        $type = $request->input('type') === 'code' ? 'code' : 'qr';
        $value = trim((string) $request->input('value'));
        $se = AttendanceSession::where('class_id', $s->class_id)->where('status', 'open')->latest('opened_at')->first();
        if (!$se) Horizon::fail("Aucune séance de présence n'est ouverte pour ta classe.");
        if (AttendanceRecord::where('session_id', $se->id)->where('student_id', $s->id)->exists()) Horizon::fail('Ta présence est déjà enregistrée pour ce cours.');
        if (now()->greaterThan($se->expires_at)) Horizon::fail('Cette session de présence est expirée.');
        $good = $type === 'qr' ? hash_equals((string) $se->qr_token, $value) : in_array($value, Horizon::acceptedCodes($se), true);
        if (!$good) Horizon::fail($type === 'qr' ? 'QR code invalide pour ce cours.' : 'Code incorrect ou expiré.');

        $tolerance = (int) Horizon::attendanceSettings()['lateToleranceMinutes'];
        // Retard : arrivée après le début du cours (ou l'ouverture de l'appel si elle est plus tardive) + tolérance.
        $reference = $se->date->copy()->setTimeFromTimeString($se->start)->max($se->opened_at);
        $status = now()->greaterThan($reference->copy()->addMinutes($tolerance)) ? 'late' : 'present';
        AttendanceRecord::create(['session_id' => $se->id, 'student_id' => $s->id, 'status' => $status, 'mode' => $type, 'marked_at' => now()]);
        return ['ok' => true, 'status' => $status, 'message' => $status === 'late' ? 'Ta présence a bien été enregistrée (en retard).' : 'Ta présence a bien été enregistrée.'];
    }

    public function storeRequest(Request $request)
    {
        $s = $this->student($request);
        $type = $request->input('type') === 'autorisation' ? 'autorisation' : 'justification';
        $motif = trim((string) $request->input('motif'));
        $e = [];
        if (!$motif) $e['motif'] = 'Le motif est obligatoire.';
        $record = null;
        if ($type === 'justification') {
            $record = AttendanceRecord::with('session')->where('student_id', $s->id)->where('status', 'absent')->find($request->input('absenceId'));
            if (!$record) $e['absenceId'] = "Sélectionnez l'absence à justifier.";
            elseif (AbsenceRequest::where('record_id', $record->id)->whereIn('status', ['pending_parent', 'pending', 'approved', 'processed'])->exists()) $e['absenceId'] = 'Une demande existe déjà pour cette absence.';
        } else {
            $du = $request->input('du');
            $au = $request->input('au');
            if (!$du) $e['du'] = 'Indiquez la date de début.';
            if (!$au) $e['au'] = 'Indiquez la date de fin.';
            elseif ($du && $au < $du) $e['au'] = 'La date de fin doit être après la date de début.';
        }
        Horizon::failIf($e);
        $fichier = trim((string) $request->input('fichier'));
        $status = $s->parent_user_id ? 'pending_parent' : 'pending';
        $q = AbsenceRequest::create([
            'type' => 'permission', 'origin' => $type, 'student_id' => $s->id, 'record_id' => $record?->id, 'course_id' => $record?->session->course_id,
            'absence_date' => $record ? $record->session->date->toDateString() : $request->input('du'),
            'end_date' => $record ? null : $request->input('au'), 'reason' => $motif,
            'documents' => $fichier ? [['name' => $fichier, 'size' => '-']] : [], 'status' => $status, 'created_by' => $request->user()->id,
        ]);
        $name = Horizon::studentName($s);
        if ($s->parent_user_id) {
            Horizon::notify($s->parent_user_id, 'request', "Demande de permission de $name à valider", $motif, '/justifier-absence', $s->id);
        } else {
            Horizon::notifyAdmins('request', $type === 'justification' ? "Justification d'absence de $name" : "Demande d'autorisation de $name", $motif, '/requests', $s->id);
        }
        Horizon::activity('request', "$name a déposé une demande ".($type === 'justification' ? 'de justification' : "d'autorisation"));
        return self::demande($q);
    }
}
