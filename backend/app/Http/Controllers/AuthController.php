<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Horizon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $email = mb_strtolower(trim((string) $request->input('email')));
        $user = User::where('email', $email)->first();
        if (!$user || !Hash::check((string) $request->input('password'), $user->password)) {
            Horizon::fail('Adresse e-mail ou mot de passe incorrect.', [], 401);
        }
        if (!$user->active) Horizon::fail('Ce compte est désactivé. Contactez l’administration.', [], 403);

        $user->forceFill(['last_login_at' => now()])->save();
        $token = $user->createToken('horizon', [$user->role])->plainTextToken;
        return ['token' => $token, 'user' => $user->toClient()];
    }

    public function me(Request $request)
    {
        return ['user' => $request->user()->toClient()];
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();
        return ['ok' => true];
    }

    public function forgotPassword(Request $request)
    {
        if (!filter_var($request->input('email'), FILTER_VALIDATE_EMAIL)) {
            Horizon::fail('Saisir une adresse e-mail valide.', ['email' => 'Adresse e-mail invalide.']);
        }
        // L'envoi d'e-mail n'est pas configuré : la réponse est identique que le compte existe ou non.
        return ['sent' => true];
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $v = $request->all();
        $errors = [];
        if (array_key_exists('firstName', $v) && !trim((string) $v['firstName'])) $errors['firstName'] = 'Le prénom est obligatoire.';
        if (array_key_exists('lastName', $v) && !trim((string) $v['lastName'])) $errors['lastName'] = 'Le nom est obligatoire.';
        if (array_key_exists('email', $v)) {
            $email = mb_strtolower(trim((string) $v['email']));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Adresse e-mail invalide.';
            elseif (User::where('email', $email)->where('id', '!=', $user->id)->exists()) $errors['email'] = 'Cette adresse est déjà utilisée.';
        }
        if (isset($v['avatar']) && strlen((string) $v['avatar']) > 3_000_000) $errors['avatar'] = 'La photo est trop lourde (2 Mo maximum).';
        Horizon::failIf($errors);

        $map = ['firstName' => 'first_name', 'lastName' => 'last_name', 'email' => 'email', 'phone' => 'phone', 'address' => 'address', 'avatar' => 'avatar'];
        foreach ($map as $in => $col) {
            if (array_key_exists($in, $v)) $user->{$col} = $col === 'email' ? mb_strtolower(trim($v[$in])) : (is_string($v[$in]) ? trim($v[$in]) : $v[$in]);
        }
        $user->save();
        return ['user' => $user->toClient()];
    }

    public function changePassword(Request $request)
    {
        $user = $request->user();
        if (!Hash::check((string) $request->input('current'), $user->password)) {
            Horizon::fail('Le mot de passe actuel est incorrect.', ['current' => 'Mot de passe actuel incorrect.']);
        }
        $next = (string) $request->input('next');
        if (strlen($next) < 8) Horizon::fail('Le nouveau mot de passe est trop court.', ['next' => '8 caractères minimum.']);
        $user->password = $next;
        $user->save();
        return ['changed' => true];
    }
}
