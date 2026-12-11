<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    protected $guarded = [];

    protected $casts = ["birth_date" => "date:Y-m-d"];

    public function user() { return $this->belongsTo(User::class); }
    public function parentUser() { return $this->belongsTo(User::class, "parent_user_id"); }
    public function schoolClass() { return $this->belongsTo(SchoolClass::class, "class_id"); }
    public function records() { return $this->hasMany(AttendanceRecord::class); }

    public function getNameAttribute(): string { return trim("{$this->user->first_name} {$this->user->last_name}"); }
}
