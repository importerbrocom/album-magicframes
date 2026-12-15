<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Album viewing theme (layout) chosen by the admin per album:
 * theme1 = the existing design (default for every album), theme2..theme6 =
 * alternative layouts. Separate from `theme`, which holds the colour/typography
 * tokens and stays 'akhila'. Idempotent per the migrations rule in steering.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('albums', 'layout_theme')) {
            return;
        }

        Schema::table('albums', function (Blueprint $table) {
            $table->string('layout_theme', 20)->default('theme1')->after('theme');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('albums', 'layout_theme')) {
            return;
        }

        Schema::table('albums', function (Blueprint $table) {
            $table->dropColumn('layout_theme');
        });
    }
};
