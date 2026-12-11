<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SchoolClass extends Model
{
    protected $table = 'school_classes';

    protected $guarded = [];

    public function students() { return $this->hasMany(Student::class, "class_id"); }
    public function courses() { return $this->hasMany(Course::class, "class_id"); }
    public function mainTeacher() { return $this->belongsTo(Teacher::class, "main_teacher_id"); }
}
