<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Album extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'client_name',
        'title',
        'category',
        'event_date',
        'slug',
        'password_hash',
        'google_drive_folder_id',
        'google_drive_url',
        'drive_auth_mode',
        'cover_photo_id',
        'cover_image_url',
        'film_url',
        'video_gallery_url',
        'video_posters',
        'video_order',
        'video_links',
        'description',
        'tagline',
        'status',
        'theme',
        'layout_theme',
        'ambient_effect',
        'ambient_speed',
        'ambient_count',
        'allow_download',
        'allow_share',
        'google_review_url',
        'allow_comments',
        'allow_enquiries',
        'sync_status',
        'sync_progress',
        'sync_message',
        'photo_count',
        'event_count',
        'last_synced_at',
        'expires_at',
    ];

    protected $hidden = [
        'password_hash',
        'password_encrypted',
    ];

    /**
     * Set the album password: hash for visitor verification, plus an
     * encrypted copy so admins can view it later. The copy is skipped if the
     * migration that adds the column hasn't been run yet.
     */
    public function setPlainPassword(string $plain): void
    {
        $this->password_hash = \Illuminate\Support\Facades\Hash::make($plain);

        if (static::hasEncryptedPasswordColumn()) {
            $this->password_encrypted = \Illuminate\Support\Facades\Crypt::encryptString($plain);
        }
    }

    /** Decrypted album password for admins, or null if not stored/undecryptable. */
    public function viewablePassword(): ?string
    {
        $value = $this->getAttributes()['password_encrypted'] ?? null;
        if (! $value) {
            return null;
        }

        try {
            return \Illuminate\Support\Facades\Crypt::decryptString($value);
        } catch (\Throwable) {
            return null; // e.g. APP_KEY changed
        }
    }

    /** Album viewing themes (layouts). theme1 is the original design. */
    public const LAYOUT_THEMES = ['theme1', 'theme1w', 'theme2', 'theme4', 'theme5', 'theme7'];

    /** The album's viewing theme, falling back to theme1 for unknown/missing values. */
    public function layoutTheme(): string
    {
        $value = $this->getAttributes()['layout_theme'] ?? null;

        return in_array($value, self::LAYOUT_THEMES, true) ? $value : 'theme1';
    }

    /** True once the layout_theme migration has run (deploy-order safe). */
    public static function hasLayoutThemeColumn(): bool
    {
        static $has = null;

        return $has ??= \Illuminate\Support\Facades\Schema::hasColumn('albums', 'layout_theme');
    }

    public static function hasEncryptedPasswordColumn(): bool
    {
        static $has = null;

        return $has ??= \Illuminate\Support\Facades\Schema::hasColumn('albums', 'password_encrypted');
    }

    protected $casts = [
        'allow_download' => 'boolean',
        'allow_share' => 'boolean',
        'allow_comments' => 'boolean',
        'allow_enquiries' => 'boolean',
        'event_date' => 'date',
        'video_posters' => 'array',
        'video_order' => 'array',
        'video_links' => 'array',
        'last_synced_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    /**
     * Social links shown on the public album. These are studio-wide (set once
     * in admin Settings) and identical across every album.
     */
    public function socialLinks(): array
    {
        return \App\Models\Setting::socialLinks();
    }

    /** True when the album has either a Drive video folder or YouTube links. */
    public function hasVideoGallery(): bool
    {
        return ! empty($this->video_gallery_url) || ! empty($this->video_links);
    }

    /**
     * Admin-added YouTube videos as public gallery items, shaped like the Drive
     * videos ({id, name, src, poster}) so the frontend renders them uniformly.
     * A YouTube thumbnail is derived for the tile poster.
     */
    public function youtubeGalleryItems(): array
    {
        $out = [];
        foreach ($this->video_links ?? [] as $i => $link) {
            $url = $link['youtube_url'] ?? null;
            if (! $url) {
                continue;
            }
            $out[] = [
                'id' => 'yt_'.$i,
                'name' => $link['title'] ?? 'Video',
                'src' => $url,
                'poster' => $this->youtubeThumb($url),
                'kind' => 'youtube',
            ];
        }

        return $out;
    }

    /** Best-effort YouTube thumbnail URL from a watch/short/embed link. */
    private function youtubeThumb(string $url): ?string
    {
        if (preg_match('#(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|v/)|youtu\.be/)([\w-]{11})#', $url, $m)) {
            return 'https://img.youtube.com/vi/'.$m[1].'/hqdefault.jpg';
        }

        return null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }

    /** Top-level events only (no parent). */
    public function rootEvents(): HasMany
    {
        return $this->hasMany(Event::class)->whereNull('parent_id');
    }

    public function folders(): HasMany
    {
        return $this->hasMany(Folder::class);
    }

    public function photos(): HasMany
    {
        return $this->hasMany(Photo::class);
    }

    public function analyticsEvents(): HasMany
    {
        return $this->hasMany(AnalyticsEvent::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function enquiries(): HasMany
    {
        return $this->hasMany(Enquiry::class);
    }

    /**
     * Resolve the playable film source for the public UI:
     *  - a Google Drive file link  -> our streaming proxy route
     *  - any other URL (YouTube/Vimeo/direct mp4) -> passed through as-is
     *  - demo albums                -> the raw link (proxy just redirects)
     * Returns null when the album has no film.
     */
    public function filmSrc(): ?string
    {
        if (! $this->film_url) {
            return null;
        }

        /** @var \App\Services\GoogleDriveService $drive */
        $drive = app(\App\Services\GoogleDriveService::class);

        // Route through our streaming proxy for ANY Google Drive link — a
        // direct file, a /file/d/ share link, OR a folder link (the proxy
        // auto-picks the first video in the folder).
        $isDriveLink = $drive->extractFileId($this->film_url)
            || str_contains($this->film_url, 'drive.google.com');

        if ($this->drive_auth_mode !== 'demo' && $isDriveLink) {
            return route('public.albums.film', ['slug' => $this->slug], false);
        }

        return $this->film_url;
    }

    /**
     * Order a list of Drive video items (each with an 'id') by the album's
     * saved video_order. Ids not in the order keep their original relative
     * position at the end. Pure/stable — safe for both public + admin.
     *
     * @param  array<int,array<string,mixed>>  $videos
     * @return array<int,array<string,mixed>>
     */
    public function applyVideoOrder(array $videos): array
    {
        $order = $this->video_order ?: [];
        if (empty($order)) {
            return $videos;
        }

        $pos = array_flip($order); // id => index
        $big = count($order) + 1;
        usort($videos, function ($a, $b) use ($pos, $big) {
            $pa = $pos[$a['id']] ?? $big;
            $pb = $pos[$b['id']] ?? $big;
            return $pa <=> $pb;
        });

        return $videos;
    }

    /**
     * A cover image for the "Videos" gallery card. Prefers the first poster in
     * the video_posters map, else falls back to the album cover image.
     */
    public function videoGalleryCover(): ?string
    {
        $posters = $this->video_posters ?: [];
        foreach ($posters as $url) {
            if (is_string($url) && $url !== '' && ! str_contains($url, 'drive.google.com')) {
                return $url; // a directly-renderable poster
            }
        }

        return $this->cover_image_url;
    }

    public function design(): HasOne
    {
        return $this->hasOne(AlbumDesign::class);
    }

    /**
     * Published design for guests, or null. Null means the album keeps its
     * current theme: no design row, nothing published, or the "default" template.
     * Photo ids in the design are resolved to image URLs here.
     *
     * @return array<string, mixed>|null
     */
    public function publishedDesign(): ?array
    {
        $published = $this->design?->published;

        if (! is_array($published) || ($published['template'] ?? 'default') === 'default') {
            return null;
        }

        // Designs published before a section existed lack its keys. Fill them from the defaults.
        $published = array_replace_recursive(\App\Support\DesignSettings::defaults(), $published);

        $highlightIds = array_map('intval', $published['highlights']['photo_ids'] ?? []);
        $loveId = $published['love_story']['photo_id'] ?? null;
        $ids = array_values(array_unique(array_filter([...$highlightIds, $loveId !== null ? (int) $loveId : null])));

        $photos = $ids === []
            ? collect()
            : $this->photos()->where('is_available', true)->whereIn('id', $ids)->get()->keyBy('id');

        $published['highlights'] = [
            'items' => collect($highlightIds)
                ->map(fn ($id) => $photos->get($id))
                ->filter()
                ->map(fn (Photo $p) => [
                    'id' => $p->id,
                    'thumb' => $this->photoUrl($p, 'thumb'),
                    'preview' => $this->photoUrl($p, 'preview'),
                ])
                ->values()
                ->all(),
        ];

        $lovePhoto = $loveId !== null ? $photos->get((int) $loveId) : null;
        $published['love_story']['photo_url'] = $lovePhoto ? $this->photoUrl($lovePhoto, 'preview') : null;

        return $published;
    }

    /** Image URL for a photo: stored public URLs for demo albums, the image proxy otherwise. */
    public function photoUrl(Photo $photo, string $kind): string
    {
        if ($this->drive_auth_mode === 'demo') {
            return (string) ($kind === 'thumb' ? $photo->thumbnail_url : $photo->preview_url);
        }

        return route("public.photos.{$kind}", ['slug' => $this->slug, 'id' => $photo->id], false);
    }

    /**
     * The cover image shown for this album, in this order:
     *   1. an uploaded (or imported) cover file,
     *   2. a linked image URL,
     *   3. the first available gallery photo, so an album never has an empty tile.
     *
     * @return array{url: ?string, source: ?string} source is upload | link | gallery | null
     */
    public function coverImage(): array
    {
        if ($this->cover_upload_path) {
            return [
                'url' => route('public.albums.cover', ['slug' => $this->slug, 'v' => $this->updated_at?->timestamp], false),
                'source' => 'upload',
            ];
        }

        if ($this->cover_image_url) {
            return ['url' => $this->cover_image_url, 'source' => 'link'];
        }

        $photoId = $this->photos()->where('is_available', true)->orderBy('id')->value('id');

        if ($photoId) {
            return [
                'url' => route('public.photos.preview', ['slug' => $this->slug, 'id' => $photoId], false),
                'source' => 'gallery',
            ];
        }

        return ['url' => null, 'source' => null];
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function isAccessible(): bool
    {
        return $this->status === 'active' && ! $this->isExpired();
    }
}
