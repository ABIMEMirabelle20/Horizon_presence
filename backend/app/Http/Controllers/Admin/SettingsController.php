<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Horizon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

/** Paramètres de la plateforme et comptes du personnel. */
class SettingsController extends Controller
{
    public function show()
    {
        return ['school' => Horizon::setting('school', []), 'academicYear' => Horizon::setting('academicYear', []), 'settings' => Horizon::setting('settings', Horizon::DEFAULT_SETTINGS)];
    }

    public function saveSchool(Request $request)
    {
        $v = $request->only(['name', 'motto', 'address', 'phone', 'email', 'website']);
        Horizon::failIf([
            'name' => trim($v['name'] ?? '') ? null : "Le nom de l'établissement est obligatoire.",
            'email' => filter_var($v['email'] ?? '', FILTER_VALIDATE_EMAIL) ? null : 'Adresse e-mail invalide.',
        ]);
        $school = array_merge(Horizon::setting('school', []), $v);
        Horizon::putSetting('school', $school);
        return $school;
    }

    public function saveAcademicYear(Request $request)
    {
        $v = $request->only(['label', 'startDate', 'endDate', 'periods']);
        $e = [];
        if (!trim($v['label'] ?? '')) $e['label'] = "Indiquer le libellé de l'année.";
        if (empty($v['startDate'])) $e['startDate'] = 'Indiquer la date de début.';
        if (empty($v['endDate'])) $e['endDate'] = 'Indiquer la date de fin.';
        if (!empty($v['startDate']) && !empty($v['endDate']) && $v['endDate'] <= $v['startDate']) $e['endDate'] = 'La fin doit être postérieure au début.';
        Horizon::failIf($e);
        $year = array_merge(Horizon::setting('academicYear', []), $v);
        Horizon::putSetting('academicYear', $year);
        return $year;
    }

    public function saveSection(Request $request, string $section)
    {
        if (!in_array($section, ['attendance', 'notifications', 'security'], true)) Horizon::fail('Section inconnue.', [], 404);
        $s = Horizon::setting('settings', Horizon::DEFAULT_SETTINGS);
        $v = $request->all();
        if ($section === 'attendance') {
            $n = fn ($k) => (float) ($v[$k] ?? -1);
            $e = [];
            if (!($n('repeatedThreshold') >= 2 && $n('repeatedThreshold') <= 15)) $e['repeatedThreshold'] = 'Saisir un seuil entre 2 et 15.';
            if (!($n('repeatedPeriodDays') >= 7 && $n('repeatedPeriodDays') <= 180)) $e['repeatedPeriodDays'] = 'Saisir une période entre 7 et 180 jours.';
            if (!($n('lateToleranceMinutes') >= 0 && $n('lateToleranceMinutes') <= 60)) $e['lateToleranceMinutes'] = 'Saisir une tolérance entre 0 et 60 minutes.';
            if (!($n('correctionWindowHours') >= 1 && $n('correctionWindowHours') <= 168)) $e['correctionWindowHours'] = 'Saisir un délai entre 1 et 168 heures.';
            Horizon::failIf($e);
            foreach (['repeatedThreshold', 'repeatedPeriodDays', 'lateToleranceMinutes', 'correctionWindowHours'] as $k) $v[$k] = (int) $v[$k];
        }
        $s[$section] = array_merge($s[$section] ?? [], $v);
        Horizon::putSetting('settings', $s);
        return $s;
    }

    private static function staff(User $u): array
    {
        $name = $u->role === 'teacher' && $u->teacher ? Horizon::teacherName($u->teacher) : $u->full_name;
        return ['id' => (string) $u->id, 'name' => $name, 'email' => $u->email, 'role' => User::ROLE_LABELS[$u->role] ?? $u->role, 'active' => $u->active];
    }

    public function staffList()
    {
        return User::with('teacher')->whereIn('role', ['admin', 'staff', 'teacher'])->orderByRaw("case role when 'admin' then 0 when 'staff' then 1 else 2 end")->orderBy('id')->get()->map(fn ($u) => self::staff($u));
    }

    public function toggleStaff(Request $request, User $user)
    {
        if (!in_array($user->role, ['admin', 'staff', 'teacher'], true)) Horizon::fail('Compte introuvable.', [], 404);
        if ($user->id === $request->user()->id || $user->id === User::where('role', 'admin')->min('id')) {
            Horizon::fail("Le compte de l'administrateur principal ne peut pas être désactivé.");
        }
        $user->update(['active' => !$user->active]);
        if (!$user->active) $user->tokens()->delete();
        $user->teacher?->update(['status' => $user->active ? 'active' : 'inactive']);
        return self::staff($user->load('teacher'));
    }

    public function reset()
    {
        // Recrée le jeu de démonstration complet (base vidée puis réensemencée).
        Artisan::call('migrate:fresh', ['--seed' => true, '--force' => true]);
        return ['reset' => true];
    }
}
