<?php

namespace App\Http\Controllers\Admin;

use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Support\Horizon;

/** Mise en forme des entités pour le module d'administration (identifiants en chaînes, clés camelCase). */
class Present
{
    public static function id($v): ?string
    {
        return $v === null ? null : (string) $v;
    }

    public static function student(Student $s): array
    {
        $p = $s->parentUser;
        return [
            'id' => (string) $s->id,
            'matricule' => $s->matricule,
            'lastName' => $s->user->last_name,
            'firstName' => $s->user->first_name,
            'sex' => $s->sex,
            'birthDate' => $s->birth_date?->toDateString() ?? '',
            'email' => $s->user->email,
            'phone' => $s->user->phone ?? '',
            'address' => $s->user->address ?? '',
            'classId' => self::id($s->class_id),
            'className' => $s->schoolClass?->name ?? 'Non affecté',
            'status' => $s->status,
            'parent' => [
                'name' => $p?->full_name ?? '',
                'relation' => $s->parent_relation ?? 'Tuteur',
                'phone' => $p?->phone ?? '',
                'email' => $p?->email ?? '',
            ],
            'createdAt' => $s->created_at?->toDateString(),
        ];
    }

    public static function teacher(Teacher $t): array
    {
        return [
            'id' => (string) $t->id,
            'title' => $t->title,
            'firstName' => $t->user->first_name,
            'lastName' => $t->user->last_name,
            'specialty' => $t->specialty,
            'email' => $t->user->email,
            'phone' => $t->user->phone ?? '',
            'status' => $t->status,
        ];
    }

    public static function className(?int $id): string
    {
        return $id ? (SchoolClass::find($id)?->name ?? '-') : '-';
    }

    public static function teacherName(?Teacher $t): string
    {
        return Horizon::teacherName($t);
    }
}
