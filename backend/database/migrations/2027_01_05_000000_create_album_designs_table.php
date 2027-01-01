<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Admin album design. One row per album, separate from the albums table so
// existing album rows and their columns are not changed. An album without a
// row, or without published settings, renders exactly as before.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('album_designs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('album_id')->unique()->constrained('albums')->cascadeOnDelete();
            $table->json('draft')->nullable();
            $table->json('published')->nullable();
            $table->json('previous')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('album_designs');
    }
};
