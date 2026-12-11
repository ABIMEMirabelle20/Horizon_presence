<?php

namespace App\Support;

use App\Models\Activity;
use App\Models\Alert;
use App\Models\AppNotification;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\Setting;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;

/** Outils partagés par les contrôleurs (erreurs, paramètres, notifications, statistiques, codes de présence). */
class Horizon
{
    /** Durée de validité d'un QR code de séance et nombre de codes manuels successifs (contrat du frontend). */
    public const QR_VALIDITY = 120;
    public const CODE_COUNT = 3;

    public const DEFAULT_SETTINGS = [
        'attendance' => ['repeatedThreshold' => 3, 'repeatedPeriodDays' => 30, 'lateToleranceMinutes' => 10, 'correctionWindowHours' => 48, 'qrEnabled' => true, 'teacherCorrection' => true],
        'notifications' => ['parentEmail' => true, 'parentSms' => false, 'inApp' => true, 'dailyDigest' => true, 'alertAdmins' => true],
        'security' => ['twoFactor' => false, 'sessionTimeoutMin' => 60],
    ];

    /** Erreur de validation au format attendu par le frontend : { message, errors: { champ: message } }. */
    public static function fail(string $message, array $errors = [], int $status = 422): never
    {
        throw new HttpResponseException(response()->json(['message' => $message, 'errors' => (object) $errors], $status));
    }

    public static function failIf(array $errors, string $message = 'Le formulaire contient des erreurs.'): void
    {
        $errors = array_filter($errors);
        if ($errors) self::fail($message, $errors);
    }

    public static function setting(string $key, $default = null)
    {
        return Setting::find($key)?->value ?? $default;
    }

    public static function putSetting(string $key, $value): void
    {
        Setting::updateOrCreate(['key' => $key], ['value' => $value]);
    }

    public static function attendanceSettings(): array
    {
        $s = self::setting('settings', self::DEFAULT_SETTINGS);
        return array_merge(self::DEFAULT_SETTINGS['attendance'], $s['attendance'] ?? []);
    }

    public static function activity(string $kind, string $text): void
    {
        Activity::create(['kind' => $kind, 'text' => mb_substr($text, 0, 250)]);
    }

    public static function notify(?int $userId, string $type, string $title, string $message, ?string $link = null, ?int $studentId = null): void
    {
        if (!$userId) return;
        AppNotification::create(compact('type', 'title', 'message', 'link') + ['user_id' => $userId, 'student_id' => $studentId]);
    }

    public static function notifyAdmins(string $type, string $title, string $message, ?string $link = null, ?int $studentId = null): void
    {
        User::whereIn('role', ['admin', 'staff'])->where('active', true)->pluck('id')
            ->each(fn ($id) => self::notify($id, $type, $title, $message, $link, $studentId));
    }

    public static function studentName(?Student $s): string
    {
        return $s ? $s->user->first_name.' '.$s->user->last_name : 'Élève supprimé';
    }

    public static function teacherName(?Teacher $t): string
    {
        return $t ? $t->display_name : 'Non assigné';
    }

    public static function rate(array $c): float
    {
        $total = ($c['present'] ?? 0) + ($c['absent'] ?? 0) + ($c['late'] ?? 0);
        return $total ? round((($c['present'] ?? 0) + ($c['late'] ?? 0)) / $total * 100, 1) : 0;
    }

    public static function blank(): array
    {
        return ['present' => 0, 'absent' => 0, 'late' => 0];
    }

    public static function toMinutes(string $hhmm): int
    {
        [$h, $m] = array_map('intval', explode(':', $hhmm));
        return $h * 60 + $m;
    }

    /** « 08:00 » -> « 08h », « 08:30 » -> « 08h30 » (format des créneaux des espaces). */
    public static function hourLabel(string $hhmm): string
    {
        [$h, $m] = explode(':', $hhmm);
        return $m === '00' ? "{$h}h" : "{$h}h{$m}";
    }

    public static function creneau(string $start, string $end): string
    {
        return self::hourLabel($start).' – '.self::hourLabel($end);
    }

    public const JOURS = [1 => 'Lundi', 2 => 'Mardi', 3 => 'Mercredi', 4 => 'Jeudi', 5 => 'Vendredi', 6 => 'Samedi'];

    /** Nombre d'absences consécutives (séances les plus récentes d'abord). */
    public static function consecutiveAbsences(int $studentId): int
    {
        $statuses = AttendanceRecord::join('attendance_sessions', 'attendance_sessions.id', '=', 'attendance_records.session_id')
            ->where('attendance_records.student_id', $studentId)
            ->where('attendance_sessions.status', 'validated')
            ->orderByDesc('attendance_sessions.date')->orderByDesc('attendance_sessions.start')
            ->limit(30)->pluck('attendance_records.status');
        $n = 0;
        foreach ($statuses as $st) {
            if ($st !== 'absent') break;
            $n++;
        }
        return $n;
    }

    /**
     * Après une séance : déclenche une alerte d'absences répétées si le seuil est atteint sur la période,
     * et prévient l'administration et le parent.
     */
    public static function evaluateAlerts(Student $student): void
    {
        $cfg = self::attendanceSettings();
        $from = now()->subDays((int) $cfg['repeatedPeriodDays'])->toDateString();
        $count = AttendanceRecord::join('attendance_sessions', 'attendance_sessions.id', '=', 'attendance_records.session_id')
            ->where('attendance_records.student_id', $student->id)->where('attendance_records.status', 'absent')
            ->where('attendance_sessions.date', '>=', $from)->count();
        if ($count < (int) $cfg['repeatedThreshold']) return;

        $open = Alert::where('student_id', $student->id)->where('kind', 'repeated')->where('status', 'open')->first();
        if ($open) {
            $open->update(['count' => $count]);
            return;
        }
        Alert::create(['kind' => 'repeated', 'student_id' => $student->id, 'class_id' => $student->class_id, 'count' => $count, 'period_days' => (int) $cfg['repeatedPeriodDays'], 'status' => 'open']);
        $name = self::studentName($student);
        self::notifyAdmins('absence', 'Absences répétées détectées', "$name a atteint le seuil de {$cfg['repeatedThreshold']} absences sur les {$cfg['repeatedPeriodDays']} derniers jours.", '/notifications', $student->id);
        self::notify($student->parent_user_id, 'alert', 'Alerte d’absences répétées', "{$student->user->first_name} a atteint $count absences sur les {$cfg['repeatedPeriodDays']} derniers jours.", null, $student->id);
        self::activity('alert', "Alerte absences répétées déclenchée pour $name");
    }

    /* ---------- Codes de présence ---------- */

    public static function codeSlot(AttendanceSession $s, ?int $ts = null): int
    {
        $elapsed = ($ts ?? time()) - $s->opened_at->getTimestamp();
        $interval = self::QR_VALIDITY / self::CODE_COUNT;
        return max(0, min(self::CODE_COUNT - 1, intdiv(max(0, $elapsed), (int) $interval)));
    }

    public static function code(AttendanceSession $s, int $slot): string
    {
        return str_pad((string) (hexdec(substr(hash_hmac('sha256', "{$s->id}-$slot", $s->code_secret), 0, 8)) % 1000000), 6, '0', STR_PAD_LEFT);
    }

    /** Codes acceptés à l'instant : le code courant et le précédent (saisie en cours au moment du changement). */
    public static function acceptedCodes(AttendanceSession $s): array
    {
        $slot = self::codeSlot($s);
        return $slot > 0 ? [self::code($s, $slot), self::code($s, $slot - 1)] : [self::code($s, $slot)];
    }
}
