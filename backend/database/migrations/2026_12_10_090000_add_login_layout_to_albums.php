<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Password (login) page style chosen per album:
 *  - 'default'  = the existing login page of the album's viewing theme
 *  - 'showcase' = photo slider on the left + event photo masonry on the right
 * Idempotent per the migrations rule in steering.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('albums', 'login_layout')) {
            return;
        }

        Schema::table('albums', function (Blueprint $table) {
            $table->string('login_layout', 20)->default('default')->after('theme');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('albums', 'login_layout')) {
            return;
        }

        Schema::table('albums', function (Blueprint $table) {
            $table->dropColumn('login_layout');
        });
    }
};
