<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendanceSession extends Model
{
    protected $guarded = [];

    protected $casts = ["date" => "date:Y-m-d", "opened_at" => "datetime", "expires_at" => "datetime", "validated_at" => "datetime"];

    public function records() { return $this->hasMany(AttendanceRecord::class, "session_id"); }
    public function corrections() { return $this->hasMany(Correction::class, "session_id"); }
    public function course() { return $this->belongsTo(Course::class); }
    public function schoolClass() { return $this->belongsTo(SchoolClass::class, "class_id"); }
    public function teacher() { return $this->belongsTo(Teacher::class); }
}
