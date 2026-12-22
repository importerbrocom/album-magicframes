<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\DatabaseBackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;

/**
 * Admin-only SQL export of the application database. The dump is written to a
 * temporary file, sent once, and then deleted.
 */
class DatabaseBackupController extends Controller
{
    public function download(DatabaseBackupService $backup): Response|JsonResponse
    {
        // A full dump can take longer than the default PHP time limit.
        @set_time_limit(0);

        $path = tempnam(sys_get_temp_dir(), 'mf-backup-');

        try {
            $backup->dumpTo($path);
        } catch (\RuntimeException $e) {
            @unlink($path);

            return response()->json(['message' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            @unlink($path);
            Log::error('Database backup failed', ['error' => $e->getMessage()]);

            return response()->json(['message' => 'Backup failed. Check the server log.'], 500);
        }

        $filename = 'magicframes-backup-'.now()->format('Y-m-d-His').'.sql';

        return response()->download($path, $filename, [
            'Content-Type' => 'application/sql',
        ])->deleteFileAfterSend(true);
    }
}
