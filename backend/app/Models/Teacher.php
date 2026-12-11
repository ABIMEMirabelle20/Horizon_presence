<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Teacher extends Model
{
    protected $guarded = [];

    public function user() { return $this->belongsTo(User::class); }
    public function courses() { return $this->hasMany(Course::class); }

    public function getDisplayNameAttribute(): string
    {
        return trim("{$this->title} {$this->user->first_name} {$this->user->last_name}");
    }
}
