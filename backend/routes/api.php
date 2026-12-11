<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Portal;
use Illuminate\Support\Facades\Route;

/*
| API de Horizon Présence (préfixe /api). Authentification par jeton Sanctum (en-tête Authorization: Bearer).
*/

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/me', [AuthController::class, 'updateProfile']);
    Route::put('/me/password', [AuthController::class, 'changePassword']);

    // Notifications de l'utilisateur connecté (tous les espaces)
    Route::get('/notifications', [Admin\NotificationController::class, 'index']);
    Route::patch('/notifications/{notification}', [Admin\NotificationController::class, 'setRead']);
    Route::post('/notifications/read-all', [Admin\NotificationController::class, 'readAll']);
    Route::delete('/notifications/{notification}', [Admin\NotificationController::class, 'destroy']);

    Route::prefix('admin')->middleware('role:admin,staff')->group(function () {
        Route::get('/dashboard', [Admin\ReportController::class, 'dashboard']);
        Route::get('/reports', [Admin\ReportController::class, 'report']);
        Route::get('/badges', [Admin\NotificationController::class, 'badges']);

        Route::get('/students', [Admin\StudentController::class, 'index']);
        Route::post('/students', [Admin\StudentController::class, 'store']);
        Route::get('/students/{student}', [Admin\StudentController::class, 'show']);
        Route::put('/students/{student}', [Admin\StudentController::class, 'update']);
        Route::patch('/students/{student}/status', [Admin\StudentController::class, 'setStatus']);
        Route::delete('/students/{student}', [Admin\StudentController::class, 'destroy']);

        Route::get('/classes', [Admin\SchoolController::class, 'classes']);
        Route::post('/classes', [Admin\SchoolController::class, 'saveClass']);
        Route::put('/classes/{class}', [Admin\SchoolController::class, 'saveClass']);
        Route::delete('/classes/{class}', [Admin\SchoolController::class, 'deleteClass']);
        Route::get('/classes/{class}/members', [Admin\SchoolController::class, 'members']);
        Route::post('/classes/{class}/members', [Admin\SchoolController::class, 'assign']);

        Route::get('/subjects', [Admin\SchoolController::class, 'subjects']);
        Route::post('/subjects', [Admin\SchoolController::class, 'saveSubject']);
        Route::put('/subjects/{subject}', [Admin\SchoolController::class, 'saveSubject']);
        Route::delete('/subjects/{subject}', [Admin\SchoolController::class, 'deleteSubject']);

        Route::get('/courses', [Admin\SchoolController::class, 'courses']);
        Route::post('/courses', [Admin\SchoolController::class, 'saveCourse']);
        Route::put('/courses/{course}', [Admin\SchoolController::class, 'saveCourse']);
        Route::delete('/courses/{course}', [Admin\SchoolController::class, 'deleteCourse']);

        Route::get('/teachers', [Admin\SchoolController::class, 'teachers']);
        Route::post('/teachers', [Admin\SchoolController::class, 'saveTeacher']);
        Route::put('/teachers/{teacher}', [Admin\SchoolController::class, 'saveTeacher']);
        Route::delete('/teachers/{teacher}', [Admin\SchoolController::class, 'deleteTeacher']);

        Route::get('/slots', [Admin\TimetableController::class, 'index']);
        Route::post('/slots/conflicts', [Admin\TimetableController::class, 'preview']);
        Route::post('/slots', [Admin\TimetableController::class, 'save']);
        Route::put('/slots/{slot}', [Admin\TimetableController::class, 'save']);
        Route::delete('/slots/{slot}', [Admin\TimetableController::class, 'destroy']);

        Route::get('/sessions', [Admin\AttendanceController::class, 'index']);
        Route::get('/sessions/options', [Admin\AttendanceController::class, 'options']);
        Route::get('/sessions/{session}', [Admin\AttendanceController::class, 'show']);
        Route::post('/sessions/{session}/corrections', [Admin\AttendanceController::class, 'correct']);

        Route::get('/requests', [Admin\RequestController::class, 'index']);
        Route::post('/requests/{absenceRequest}/decision', [Admin\RequestController::class, 'decide']);

        Route::get('/alerts', [Admin\NotificationController::class, 'alerts']);
        Route::patch('/alerts/{alert}', [Admin\NotificationController::class, 'updateAlert']);
        Route::post('/alerts/{alert}/contact', [Admin\NotificationController::class, 'contactParent']);

        Route::get('/settings', [Admin\SettingsController::class, 'show']);
        Route::put('/settings/school', [Admin\SettingsController::class, 'saveSchool']);
        Route::put('/settings/academic-year', [Admin\SettingsController::class, 'saveAcademicYear']);
        Route::put('/settings/sections/{section}', [Admin\SettingsController::class, 'saveSection']);
        Route::get('/staff', [Admin\SettingsController::class, 'staffList']);
        Route::post('/staff/{user}/toggle', [Admin\SettingsController::class, 'toggleStaff']);
        Route::post('/reset-demo', [Admin\SettingsController::class, 'reset'])->middleware('role:admin');
    });

    Route::prefix('teacher')->middleware('role:teacher')->group(function () {
        Route::get('/bootstrap', [Portal\TeacherController::class, 'bootstrap']);
        Route::put('/courses/{course}/programme', [Portal\TeacherController::class, 'saveProgramme']);
        Route::post('/sessions', [Portal\TeacherController::class, 'open']);
        Route::get('/sessions/{session}', [Portal\TeacherController::class, 'show']);
        Route::post('/sessions/{session}/regenerate', [Portal\TeacherController::class, 'regenerate']);
        Route::post('/sessions/{session}/close', [Portal\TeacherController::class, 'close']);
        Route::delete('/sessions/{session}', [Portal\TeacherController::class, 'cancel']);
    });

    Route::prefix('student')->middleware('role:student')->group(function () {
        Route::get('/bootstrap', [Portal\StudentController::class, 'bootstrap']);
        Route::get('/active-session', [Portal\StudentController::class, 'activeSession']);
        Route::post('/scan', [Portal\StudentController::class, 'scan'])->middleware('throttle:20,1');
        Route::post('/requests', [Portal\StudentController::class, 'storeRequest']);
    });

    Route::prefix('parent')->middleware('role:parent')->group(function () {
        Route::get('/bootstrap', [Portal\ParentController::class, 'bootstrap']);
        Route::post('/justifications', [Portal\ParentController::class, 'justify']);
        Route::post('/justifications/{absenceRequest}/validate', [Portal\ParentController::class, 'validateChildRequest']);
    });
});
