<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $guarded = [];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['password' => 'hashed', 'active' => 'boolean', 'last_login_at' => 'datetime'];
    }

    public const ROLE_LABELS = [
        'admin' => 'Administrateur', 'staff' => 'Gestionnaire pédagogique', 'teacher' => 'Enseignant',
        'student' => 'Élève', 'parent' => 'Parent',
    ];

    public function teacher(): HasOne { return $this->hasOne(Teacher::class); }
    public function student(): HasOne { return $this->hasOne(Student::class); }
    public function children(): HasMany { return $this->hasMany(Student::class, 'parent_user_id'); }
    public function appNotifications(): HasMany { return $this->hasMany(AppNotification::class); }

    public function getFullNameAttribute(): string { return trim("{$this->first_name} {$this->last_name}"); }

    /** Forme attendue par le frontend (AuthContext, module d'administration, espaces). */
    public function toClient(): array
    {
        return [
            'id' => (string) $this->id,
            'firstName' => $this->first_name,
            'lastName' => $this->last_name,
            'email' => $this->email,
            'phone' => $this->phone ?? '',
            'address' => $this->address ?? '',
            'avatar' => $this->avatar,
            'role' => $this->role === 'staff' ? 'admin' : $this->role,
            'roleLabel' => $this->role_label ?: (self::ROLE_LABELS[$this->role] ?? $this->role),
            'createdAt' => $this->created_at?->toDateString(),
            'lastLogin' => $this->last_login_at?->toIso8601String(),
        ];
    }
}
