<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * "Continue with Google" sign-in for the shared admin/staff login.
 *
 * Flow: the SPA opens /admin/auth/google/redirect, Google returns to
 * /admin/auth/google/callback, and the callback redirects back to the SPA
 * login page with a Sanctum token in the URL fragment (fragments are not sent
 * to the server). Only existing, active users whose Google email is verified
 * can sign in.
 */
class GoogleAuthController extends Controller
{
    private const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';
    private const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
    private const STATE_TTL_MINUTES = 10;

    public function redirect(): RedirectResponse|JsonResponse
    {
        $clientId = config('services.google_login.client_id');

        if (! $clientId || ! config('services.google_login.redirect_uri')) {
            return response()->json(['message' => 'Google sign-in is not configured.'], 503);
        }

        // One-time state value to block forged callbacks (CSRF).
        $state = Str::random(40);
        Cache::put($this->stateKey($state), true, now()->addMinutes(self::STATE_TTL_MINUTES));

        $query = http_build_query([
            'client_id' => $clientId,
            'redirect_uri' => config('services.google_login.redirect_uri'),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'prompt' => 'select_account',
        ]);

        return redirect(self::AUTH_URL.'?'.$query);
    }

    public function callback(Request $request): RedirectResponse
    {
        $state = (string) $request->query('state', '');

        // Pull removes the state so each sign-in attempt can be used only once.
        if ($state === '' || ! Cache::pull($this->stateKey($state))) {
            return $this->failed('invalid_state');
        }

        if ($request->query('error')) {
            return $this->failed('cancelled');
        }

        $code = (string) $request->query('code', '');
        if ($code === '') {
            return $this->failed('cancelled');
        }

        $tokenResponse = Http::asForm()->timeout(15)->post(self::TOKEN_URL, [
            'code' => $code,
            'client_id' => config('services.google_login.client_id'),
            'client_secret' => config('services.google_login.client_secret'),
            'redirect_uri' => config('services.google_login.redirect_uri'),
            'grant_type' => 'authorization_code',
        ]);

        if (! $tokenResponse->successful()) {
            Log::warning('Google login: token exchange failed', ['status' => $tokenResponse->status()]);

            return $this->failed('google_error');
        }

        $profile = Http::withToken($tokenResponse->json('access_token'))
            ->timeout(15)
            ->get(self::USERINFO_URL);

        if (! $profile->successful()) {
            Log::warning('Google login: userinfo failed', ['status' => $profile->status()]);

            return $this->failed('google_error');
        }

        $email = strtolower((string) $profile->json('email', ''));

        if ($email === '' || $profile->json('email_verified') !== true) {
            return $this->failed('unverified');
        }

        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user) {
            return $this->failed('not_authorized');
        }

        if (! $user->isActive()) {
            return $this->failed('suspended');
        }

        $token = $user->createToken('admin-spa-google')->plainTextToken;

        return redirect($this->loginUrl().'#token='.urlencode($token));
    }

    private function failed(string $reason): RedirectResponse
    {
        return redirect($this->loginUrl().'?google_error='.$reason);
    }

    private function loginUrl(): string
    {
        return rtrim((string) config('app.url'), '/').'/admin/login';
    }

    private function stateKey(string $state): string
    {
        return 'google_login_state:'.$state;
    }
}
