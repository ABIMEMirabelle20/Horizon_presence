<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Course extends Model
{
    protected $guarded = [];

    public function subject() { return $this->belongsTo(Subject::class); }
    public function schoolClass() { return $this->belongsTo(SchoolClass::class, "class_id"); }
    public function teacher() { return $this->belongsTo(Teacher::class); }
    public function slots() { return $this->hasMany(Slot::class); }
    public function chapters() { return $this->hasMany(Chapter::class)->orderBy("position"); }
    public function sessions() { return $this->hasMany(AttendanceSession::class); }
}
