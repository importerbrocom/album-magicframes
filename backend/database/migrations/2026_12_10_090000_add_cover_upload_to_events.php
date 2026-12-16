<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Admin-uploaded event cover image plus its focal point (0-100 %, default
// centre). Sync never writes these columns, so uploads survive re-syncs.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->string('cover_upload_path')->nullable()->after('cover_override');
            $table->unsignedTinyInteger('cover_focus_x')->default(50)->after('cover_upload_path');
            $table->unsignedTinyInteger('cover_focus_y')->default(50)->after('cover_focus_x');
        });
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->dropColumn(['cover_upload_path', 'cover_focus_x', 'cover_focus_y']);
        });
    }
};
