<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Alert extends Model
{
    protected $guarded = [];

    protected $casts = ["last_contact_at" => "datetime"];

    public function student() { return $this->belongsTo(Student::class); }
}
