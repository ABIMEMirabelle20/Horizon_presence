<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use App\Support\Horizon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StudentController extends Controller
{
    public const DEFAULT_PASSWORD = 'Horizon2026!';

    private function query()
    {
        return Student::with(['user', 'parentUser', 'schoolClass']);
    }

    public function index()
    {
        return $this->query()->orderByDesc('id')->get()->map(fn ($s) => Present::student($s));
    }

    public function show(Student $student)
    {
        $records = AttendanceRecord::with('session.course.subject')->where('student_id', $student->id)->get()
            ->sortByDesc(fn ($r) => $r->session->date->toDateString().$r->session->start)->values();
        $history = $records->map(fn ($r) => [
            'sessionId' => (string) $r->session_id,
            'date' => $r->session->date->toDateString(),
            'time' => str_replace(':', 'h', $r->session->start).' - '.str_replace(':', 'h', $r->session->end),
            'course' => $r->session->course?->subject?->name ?? 'Cours',
            'status' => $r->status,
        ]);
        $c = Horizon::blank();
        foreach ($records as $r) $c[$r->status]++;
        $summary = $c + ['total' => array_sum($c), 'rate' => Horizon::rate($c)];
        return Present::student($student->load(['user', 'parentUser', 'schoolClass'])) + ['summary' => $summary, 'history' => $history->take(10)->values()];
    }

    private function validateInput(array $v, ?Student $current = null): void
    {
        $e = [];
        if (!trim($v['lastName'] ?? '')) $e['lastName'] = 'Le nom est obligatoire.';
        if (!trim($v['firstName'] ?? '')) $e['firstName'] = 'Les prénoms sont obligatoires.';
        if (empty($v['classId'])) $e['classId'] = 'Choisir une classe.';
        elseif (!SchoolClass::find($v['classId'])) $e['classId'] = 'Classe introuvable.';
        if (empty($v['sex'])) $e['sex'] = 'Choisir le sexe.';
        $email = trim($v['email'] ?? '');
        if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) $e['email'] = 'Adresse e-mail invalide.';
        elseif ($email && User::where('email', mb_strtolower($email))->where('id', '!=', $current?->user_id ?? 0)->exists()) $e['email'] = 'Cette adresse est déjà utilisée.';
        $p = $v['parent'] ?? [];
        if (!trim($p['name'] ?? '')) $e['parent.name'] = 'Le nom du parent est obligatoire.';
        if (!trim($p['phone'] ?? '')) $e['parent.phone'] = 'Le téléphone du parent est obligatoire.';
        if (trim($p['email'] ?? '') && !filter_var(trim($p['email']), FILTER_VALIDATE_EMAIL)) $e['parent.email'] = 'Adresse e-mail invalide.';
        Horizon::failIf($e);
    }

    /** Retrouve le compte parent (par e-mail puis téléphone) ou le crée. */
    private function parentFor(array $p, string $matricule): User
    {
        $email = mb_strtolower(trim($p['email'] ?? ''));
        $phone = trim($p['phone'] ?? '');
        $parent = ($email ? User::where('email', $email)->where('role', 'parent')->first() : null)
            ?? User::where('phone', $phone)->where('role', 'parent')->first();
        $parts = preg_split('/\s+/', trim($p['name']), 2);
        $values = ['first_name' => $parts[0], 'last_name' => $parts[1] ?? '', 'phone' => $phone];
        if ($parent) {
            $parent->update($values + ($email && !User::where('email', $email)->where('id', '!=', $parent->id)->exists() ? ['email' => $email] : []));
            return $parent;
        }
        if (!$email || User::where('email', $email)->exists()) $email = 'parent.'.mb_strtolower($matricule).'@horizon-presence.local';
        return User::create($values + ['email' => $email, 'password' => self::DEFAULT_PASSWORD, 'role' => 'parent', 'role_label' => 'Parent']);
    }

    private function fill(Student $s, array $v): void
    {
        $s->user->update([
            'first_name' => trim($v['firstName']), 'last_name' => trim($v['lastName']),
            'email' => trim($v['email'] ?? '') ? mb_strtolower(trim($v['email'])) : $s->user->email,
            'phone' => trim($v['phone'] ?? ''), 'address' => trim($v['address'] ?? ''),
        ]);
        $parent = $this->parentFor($v['parent'], $s->matricule);
        $s->update([
            'sex' => $v['sex'], 'birth_date' => ($v['birthDate'] ?? '') ?: null, 'class_id' => $v['classId'],
            'status' => $v['status'] ?? $s->status ?? 'active',
            'parent_user_id' => $parent->id, 'parent_relation' => $v['parent']['relation'] ?? 'Tuteur',
        ]);
    }

    public function store(Request $request)
    {
        $v = $request->all();
        $this->validateInput($v);
        $student = DB::transaction(function () use ($v) {
            $n = (Student::max('id') ?? 0) + 1;
            do { $matricule = 'HP-26-'.str_pad((string) $n++, 4, '0', STR_PAD_LEFT); } while (Student::where('matricule', $matricule)->exists());
            $email = trim($v['email'] ?? '') ? mb_strtolower(trim($v['email'])) : mb_strtolower($matricule).'@etudiant.horizon-presence.fr';
            $user = User::create(['first_name' => trim($v['firstName']), 'last_name' => trim($v['lastName']), 'email' => $email,
                'password' => self::DEFAULT_PASSWORD, 'role' => 'student', 'role_label' => 'Élève']);
            $s = Student::create(['user_id' => $user->id, 'matricule' => $matricule, 'sex' => $v['sex'], 'class_id' => $v['classId'], 'status' => $v['status'] ?? 'active']);
            $s->setRelation('user', $user);
            $this->fill($s, $v);
            return $s;
        });
        $student = $this->query()->find($student->id);
        Horizon::activity('student', 'Inscription de '.Horizon::studentName($student).' en '.$student->schoolClass?->name);
        return Present::student($student);
    }

    public function update(Request $request, Student $student)
    {
        $v = $request->all();
        $this->validateInput($v, $student);
        DB::transaction(fn () => $this->fill($student->load('user'), $v));
        $student = $this->query()->find($student->id);
        Horizon::activity('student', 'Mise à jour du dossier de '.Horizon::studentName($student));
        return Present::student($student);
    }

    public function setStatus(Request $request, Student $student)
    {
        $status = $request->input('status') === 'active' ? 'active' : 'inactive';
        $student->update(['status' => $status]);
        $student->user->update(['active' => $status === 'active']);
        Horizon::activity('student', Horizon::studentName($student).' a été '.($status === 'active' ? 'réactivé(e)' : 'désactivé(e)'));
        return Present::student($this->query()->find($student->id));
    }

    public function destroy(Student $student)
    {
        $name = Horizon::studentName($student);
        $student->user->delete();
        Horizon::activity('student', "Suppression du dossier de $name");
        return ['deleted' => true];
    }
}
