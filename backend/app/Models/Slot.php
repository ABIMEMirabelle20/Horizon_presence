<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Slot extends Model
{
    protected $guarded = [];

    public function course() { return $this->belongsTo(Course::class); }
    public function schoolClass() { return $this->belongsTo(SchoolClass::class, "class_id"); }
    public function teacher() { return $this->belongsTo(Teacher::class); }
}
