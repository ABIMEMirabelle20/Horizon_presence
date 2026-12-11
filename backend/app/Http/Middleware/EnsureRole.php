<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Restreint une route à un ou plusieurs rôles : ->middleware('role:admin,staff'). */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        $user = $request->user();
        if (!$user || !$user->active) return response()->json(['message' => 'Compte désactivé.'], 401);
        if (!in_array($user->role, $roles, true)) return response()->json(['message' => 'Accès non autorisé.'], 403);
        return $next($request);
    }
}
