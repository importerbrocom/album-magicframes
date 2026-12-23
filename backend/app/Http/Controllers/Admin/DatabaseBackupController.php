<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\DatabaseBackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

    /**
     * Replace the database contents with an uploaded SQL backup. The caller must
     * type RESTORE to confirm. Tables not in the file are left unchanged.
     */
    public function restore(Request $request, DatabaseBackupService $backup): JsonResponse
    {
        $request->validate([
            'backup' => ['required', 'file', 'max:204800'],
            'confirm' => ['required', 'in:RESTORE'],
        ], [
            'backup.max' => 'The backup file must be 200 MB or smaller.',
            'confirm.in' => 'Type RESTORE to confirm.',
        ]);

        @set_time_limit(0);

        try {
            $backup->restoreFrom($request->file('backup')->getRealPath());
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            Log::error('Database restore failed', ['error' => $e->getMessage()]);

            return response()->json(['message' => 'Restore failed. Check the server log. Nothing was saved to the backup.'], 500);
        }

        return response()->json(['message' => 'Backup imported. Sign in again if your account changed.']);
    }
}
