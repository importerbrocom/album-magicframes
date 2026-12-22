<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Admin-uploaded album cover (stored JPEG on the private disk). The old Drive
// sync wrote gallery photo URLs into cover_image_url; those are cleared here so
// the album falls back to the live gallery photo instead of a stale copy.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('albums', function (Blueprint $table) {
            $table->string('cover_upload_path')->nullable()->after('cover_image_url');
        });

        DB::table('albums')
            ->where(function ($q) {
                $q->where('cover_image_url', 'like', '%/photos/%/preview%')
                  ->orWhere('cover_image_url', 'like', '%/photos/%/thumb%');
            })
            ->update(['cover_image_url' => null]);
    }

    public function down(): void
    {
        Schema::table('albums', function (Blueprint $table) {
            $table->dropColumn('cover_upload_path');
        });
    }
};
