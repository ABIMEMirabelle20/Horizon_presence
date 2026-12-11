<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Schéma de Horizon Présence : établissement, emploi du temps, séances de présence, demandes, alertes, notifications.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('teachers', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title')->default('M.');
            $t->string('specialty');
            $t->string('matricule')->unique();
            $t->string('status')->default('active');
            $t->timestamps();
        });

        Schema::create('subjects', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('code')->unique();
            $t->unsignedTinyInteger('credits')->default(1);
            $t->string('department');
            $t->timestamps();
        });

        Schema::create('school_classes', function (Blueprint $t) {
            $t->id();
            $t->string('name')->unique();
            $t->string('level');
            $t->string('track');
            $t->foreignId('main_teacher_id')->nullable()->constrained('teachers')->nullOnDelete();
            $t->string('room')->nullable();
            $t->string('academic_year');
            $t->timestamps();
        });

        Schema::create('students', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('matricule')->unique();
            $t->string('sex', 1);
            $t->date('birth_date')->nullable();
            $t->foreignId('class_id')->nullable()->constrained('school_classes')->nullOnDelete();
            $t->string('status')->default('active');
            $t->foreignId('parent_user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('parent_relation')->nullable();
            $t->timestamps();
        });

        Schema::create('courses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('subject_id')->constrained()->restrictOnDelete();
            $t->foreignId('class_id')->constrained('school_classes')->cascadeOnDelete();
            $t->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $t->unsignedTinyInteger('hours_per_week')->default(2);
            $t->text('description')->nullable();
            $t->timestamps();
            $t->unique(['subject_id', 'class_id']);
        });

        Schema::create('chapters', function (Blueprint $t) {
            $t->id();
            $t->foreignId('course_id')->constrained()->cascadeOnDelete();
            $t->string('title');
            $t->unsignedSmallInteger('hours');
            $t->string('status')->default('a_venir'); // termine | en_cours | a_venir
            $t->unsignedSmallInteger('position')->default(0);
            $t->timestamps();
        });

        Schema::create('slots', function (Blueprint $t) {
            $t->id();
            $t->foreignId('class_id')->constrained('school_classes')->cascadeOnDelete();
            $t->foreignId('course_id')->constrained()->cascadeOnDelete();
            $t->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $t->unsignedTinyInteger('day'); // 1 = lundi ... 6 = samedi
            $t->string('start', 5);
            $t->string('end', 5);
            $t->string('room');
            $t->timestamps();
        });

        Schema::create('attendance_sessions', function (Blueprint $t) {
            $t->id();
            $t->date('date')->index();
            $t->foreignId('class_id')->constrained('school_classes')->cascadeOnDelete();
            $t->foreignId('course_id')->constrained()->cascadeOnDelete();
            $t->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('slot_id')->nullable()->constrained()->nullOnDelete();
            $t->string('start', 5);
            $t->string('end', 5);
            $t->string('room')->nullable();
            $t->string('status')->default('validated'); // open | validated
            $t->string('qr_token')->nullable()->unique();
            $t->string('code_secret')->nullable();
            $t->timestamp('opened_at')->nullable();
            $t->timestamp('expires_at')->nullable();
            $t->timestamp('validated_at')->nullable();
            $t->timestamps();
        });

        Schema::create('attendance_records', function (Blueprint $t) {
            $t->id();
            $t->foreignId('session_id')->constrained('attendance_sessions')->cascadeOnDelete();
            $t->foreignId('student_id')->constrained()->cascadeOnDelete();
            $t->string('status'); // present | absent | late
            $t->string('mode')->nullable(); // qr | code | manual
            $t->timestamp('marked_at')->nullable();
            $t->timestamps();
            $t->unique(['session_id', 'student_id']);
        });

        Schema::create('corrections', function (Blueprint $t) {
            $t->id();
            $t->foreignId('session_id')->constrained('attendance_sessions')->cascadeOnDelete();
            $t->foreignId('student_id')->constrained()->cascadeOnDelete();
            $t->string('from');
            $t->string('to');
            $t->text('reason');
            $t->string('by');
            $t->timestamps();
        });

        Schema::create('absence_requests', function (Blueprint $t) {
            $t->id();
            $t->string('type'); // permission | complaint
            $t->string('origin')->default('admin'); // admin | justification | autorisation | parent
            $t->foreignId('student_id')->constrained()->cascadeOnDelete();
            $t->foreignId('course_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('record_id')->nullable()->constrained('attendance_records')->nullOnDelete();
            $t->date('absence_date');
            $t->date('end_date')->nullable();
            $t->text('reason');
            $t->json('documents')->nullable();
            $t->string('status')->default('pending'); // pending_parent | pending | approved | rejected | processed
            $t->text('admin_comment')->nullable();
            $t->timestamp('decided_at')->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('alerts', function (Blueprint $t) {
            $t->id();
            $t->string('kind'); // repeated | absence
            $t->foreignId('student_id')->constrained()->cascadeOnDelete();
            $t->foreignId('class_id')->nullable()->constrained('school_classes')->nullOnDelete();
            $t->unsignedSmallInteger('count');
            $t->unsignedSmallInteger('period_days');
            $t->string('status')->default('open'); // open | handled
            $t->text('note')->nullable();
            $t->timestamp('last_contact_at')->nullable();
            $t->timestamps();
        });

        Schema::create('app_notifications', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('type');
            $t->string('title');
            $t->text('message');
            $t->string('link')->nullable();
            $t->foreignId('student_id')->nullable()->constrained()->nullOnDelete();
            $t->boolean('read')->default(false);
            $t->timestamps();
            $t->index(['user_id', 'read']);
        });

        Schema::create('activities', function (Blueprint $t) {
            $t->id();
            $t->string('kind');
            $t->string('text');
            $t->timestamps();
        });

        Schema::create('settings', function (Blueprint $t) {
            $t->string('key')->primary();
            $t->json('value');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['settings', 'activities', 'app_notifications', 'alerts', 'absence_requests', 'corrections', 'attendance_records',
            'attendance_sessions', 'slots', 'chapters', 'courses', 'students', 'school_classes', 'subjects', 'teachers'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
