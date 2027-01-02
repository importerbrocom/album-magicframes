<?php

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

/**
 * Serves profile photos from the "public" disk. Streaming them through the app
 * works even when the public folder has no storage symlink (the MilesWeb setup,
 * where the site is served from a separate docroot).
 */
class AvatarController extends Controller
{
    public function show(string $file): Response
    {
        // Only plain file names are accepted. Paths are rebuilt under avatars/.
        abort_unless(preg_match('/^[A-Za-z0-9._-]+$/', $file), 404);

        $path = 'avatars/'.$file;
        abort_unless(Storage::disk('public')->exists($path), 404);

        $body = Storage::disk('public')->get($path);
        $mime = Storage::disk('public')->mimeType($path) ?: 'image/jpeg';

        return response($body, 200, [
            'Content-Type' => $mime,
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }
}
