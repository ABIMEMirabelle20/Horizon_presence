<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AbsenceRequest extends Model
{
    protected $guarded = [];

    protected $casts = ["documents" => "array", "absence_date" => "date:Y-m-d", "end_date" => "date:Y-m-d", "decided_at" => "datetime"];

    public function student() { return $this->belongsTo(Student::class); }
    public function course() { return $this->belongsTo(Course::class); }
    public function record() { return $this->belongsTo(AttendanceRecord::class, "record_id"); }
}
