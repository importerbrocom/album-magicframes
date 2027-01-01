<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AlbumDesign extends Model
{
    protected $table = 'album_designs';

    protected $fillable = ['album_id', 'draft', 'published', 'previous', 'published_at'];

    protected $casts = [
        'draft' => 'array',
        'published' => 'array',
        'previous' => 'array',
        'published_at' => 'datetime',
    ];

    public function album(): BelongsTo
    {
        return $this->belongsTo(Album::class);
    }
}
