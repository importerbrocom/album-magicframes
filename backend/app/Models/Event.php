<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'album_id',
        'name',
        'slug',
        'google_drive_folder_id',
        'film_drive_id',
        'film_url_override',
        'parent_id',
        'cover_image_url',
        'cover_override',
        'cover_upload_path',
        'cover_focus_x',
        'cover_focus_y',
        'photo_count',
        'sort_order',
        'is_available',
    ];

    /**
     * Effective cover for the public card: the admin override wins, else the
     * auto-detected cover from sync. A Google Drive image link can't load in
     * an <img>, so route it through the section-cover proxy.
     */
    public function effectiveCover(): ?string
    {
        // An uploaded cover is the most deliberate choice, so it wins.
        if ($this->cover_upload_path) {
            $slug = optional($this->album)->slug;
            if ($slug) {
                return route('public.events.uploadcover', [
                    'slug' => $slug,
                    'event' => $this->slug,
                    // Changes with every upload, so browsers never show a stale image.
                    'v' => substr(md5($this->cover_upload_path), 0, 10),
                ], false);
            }
        }

        if ($this->cover_override) {
            $slug = optional($this->album)->slug;
            if ($slug && str_contains($this->cover_override, 'drive.google.com')) {
                return route('public.events.cover', ['slug' => $slug, 'event' => $this->slug], false);
            }

            return $this->cover_override; // a normal image URL — used as-is
        }

        return $this->cover_image_url;
    }

    /** Focal point for cropping the cover, as CSS percentages (0-100). */
    public function coverFocus(): array
    {
        return [
            'x' => (int) ($this->cover_focus_x ?? 50),
            'y' => (int) ($this->cover_focus_y ?? 50),
        ];
    }

    /**
     * Effective playable film source for the public card:
     *  - a manual override URL (YouTube/Vimeo/Drive/mp4) wins; if it's a Drive
     *    link it is streamed through the per-section proxy route;
     *  - else an auto-detected Drive video in the folder (film_drive_id);
     *  - else null.
     */
    public function effectiveFilmSrc(): ?string
    {
        $slug = optional($this->album)->slug;
        if (! $slug) {
            return null;
        }

        if ($this->film_url_override) {
            $override = $this->film_url_override;
            if (str_contains($override, 'drive.google.com')) {
                return route('public.events.film', ['slug' => $slug, 'event' => $this->slug], false);
            }

            return $override; // YouTube / Vimeo / direct mp4 — played as-is
        }

        if ($this->film_drive_id) {
            return route('public.events.film', ['slug' => $slug, 'event' => $this->slug], false);
        }

        return null;
    }

    protected $casts = [
        'is_available' => 'boolean',
    ];

    public function album(): BelongsTo
    {
        return $this->belongsTo(Album::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(Event::class, 'parent_id');
    }

    public function folders(): HasMany
    {
        return $this->hasMany(Folder::class);
    }

    /** Top-level folders only (no parent). */
    public function rootFolders(): HasMany
    {
        return $this->hasMany(Folder::class)->whereNull('parent_id');
    }

    public function photos(): HasMany
    {
        return $this->hasMany(Photo::class);
    }
}
