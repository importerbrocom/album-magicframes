<?php

namespace App\Http\Controllers\PublicAlbum;

use App\Http\Controllers\Controller;
use App\Http\Resources\EventResource;
use App\Http\Resources\PublicAlbumResource;
use App\Models\Album;
use App\Services\AlbumTokenService;
use App\Services\AnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;

/**
 * Public (unauthenticated) album endpoints. Access is gated by an album
 * password; a successful verification mints a short-lived, album-scoped token.
 */
class AlbumAccessController extends Controller
{
    public function __construct(
        private AlbumTokenService $tokens,
        private AnalyticsService $analytics,
    ) {
    }

    /** Resolve an accessible album by slug or fail with a safe 404. */
    private function resolveAlbum(string $slug): Album
    {
        $album = Album::where('slug', $slug)->first();

        abort_if(! $album || ! $album->isAccessible(), 404, 'Album not found.');

        return $album;
    }

    /** Public landing metadata (no photos): couple name, title, cover, theme. */
    public function landing(string $slug): JsonResponse
    {
        $album = $this->resolveAlbum($slug);

        return response()->json([
            'slug' => $album->slug,
            'client_name' => $album->client_name,
            'title' => $album->title,
            'category' => $album->category,
            'event_date' => $album->event_date?->toDateString(),
            'tagline' => $album->tagline,
            'description' => $album->description,
            'cover_image_url' => $album->cover_image_url,
            'film_url' => $album->film_url,
            'film_src' => $album->filmSrc(),
            'theme' => $album->theme,
            'layout_theme' => $album->layoutTheme(),
            'login_layout' => $album->loginLayout(),
            // Only the admin-enabled showcase page exposes a photo sample before the password.
            'showcase' => $album->loginLayout() === 'showcase' ? $this->showcase($album) : null,
            'ambient_effect' => $album->ambient_effect,
            'ambient_speed' => $album->ambient_speed,
            'ambient_count' => $album->ambient_count,
            'allow_share' => $album->allow_share,
            'allow_comments' => $album->allow_comments,
            'allow_enquiries' => $album->allow_enquiries,
            'google_review_url' => $album->google_review_url ?: config('services.album.google_review_url'),
            'social_links' => $album->socialLinks(),
            'requires_password' => true,
        ]);
    }

    /**
     * Photo sample for the 'showcase' password page: a few photos for the
     * left slider and an assortment spread across every event for the right
     * masonry. Image URLs go through the existing image proxy. Cached until
     * the album changes or is re-synced.
     */
    private function showcase(Album $album): array
    {
        $version = optional($album->last_synced_at)->timestamp . '-' . optional($album->updated_at)->timestamp;

        return Cache::remember("album.showcase.{$album->id}.{$version}", now()->addHour(), function () use ($album) {
            $isDemo = $album->drive_auth_mode === 'demo';
            $photos = $album->photos()
                ->where('is_available', true)
                ->orderBy('sort_order')->orderBy('id')
                ->get(['id', 'event_id', 'width', 'height', 'thumbnail_url', 'preview_url']);

            $present = function ($p) use ($album, $isDemo) {
                return [
                    'id' => $p->id,
                    'width' => $p->width,
                    'height' => $p->height,
                    'thumbnail_url' => $isDemo ? $p->thumbnail_url : route('public.photos.thumb', ['slug' => $album->slug, 'id' => $p->id], false),
                    'preview_url' => $isDemo ? $p->preview_url : route('public.photos.preview', ['slug' => $album->slug, 'id' => $p->id], false),
                ];
            };

            // Evenly spaced picks so the sample covers the whole collection.
            $spread = function ($list, int $count) {
                $list = $list->values();
                $n = $list->count();
                if ($n <= $count) {
                    return $list;
                }
                $step = $n / $count;

                return collect(range(0, $count - 1))->map(fn ($i) => $list[(int) floor($i * $step)]);
            };

            $slides = $spread($photos, 8);
            $used = $slides->pluck('id')->flip();

            // Up to 16 gallery photos, shared out across the events in sort order.
            $eventOrder = $album->events()->orderBy('sort_order')->orderBy('id')->pluck('id');
            $byEvent = $photos->reject(fn ($p) => $used->has($p->id))->groupBy('event_id');
            $groups = $eventOrder->map(fn ($id) => $byEvent->get($id))->filter()->values();
            $perEvent = $groups->count() ? max(1, (int) ceil(16 / $groups->count())) : 0;

            $gallery = collect();
            foreach ($groups as $group) {
                $gallery = $gallery->merge($spread($group, $perEvent));
            }
            if ($gallery->isEmpty()) {
                $gallery = $spread($photos->reject(fn ($p) => $used->has($p->id)), 16);
            }

            return [
                'slides' => $slides->map($present)->values()->all(),
                'gallery' => $gallery->take(16)->map($present)->values()->all(),
            ];
        });
    }

    /** Verify the album password; issues a 24h access token on success. */
    public function verify(Request $request, string $slug): JsonResponse
    {
        $request->validate(['password' => ['required', 'string']]);

        $album = $this->resolveAlbum($slug);

        if (! Hash::check($request->string('password'), $album->password_hash)) {
            return response()->json(['message' => 'Incorrect password. Please try again.'], 401);
        }

        $this->analytics->record($album, 'album_view', [], $request);

        return response()->json([
            'access' => $this->tokens->issue($album),
            'album' => new PublicAlbumResource($album),
        ]);
    }

    /** Full album payload (requires a valid album token via middleware). */
    public function show(string $slug): JsonResponse
    {
        /** @var Album $album */
        $album = request()->attributes->get('album');
        $album->load(['rootEvents' => fn ($q) => $q->where('is_available', true)->orderBy('sort_order')]);

        return (new PublicAlbumResource($album))->response();
    }

    /** List events (home page cards). */
    public function events(): JsonResponse
    {
        /** @var Album $album */
        $album = request()->attributes->get('album');

        $events = $album->rootEvents()
            ->where('is_available', true)
            ->orderBy('sort_order')
            ->with('album:id,slug')
            ->get();

        return EventResource::collection($events)->response();
    }

    /** A single event with its folders (event page). */
    public function event(Request $request, string $slug, string $event): JsonResponse
    {
        /** @var Album $album */
        $album = request()->attributes->get('album');

        $eventSlug = $event;
        $event = $album->events()->where('slug', $eventSlug)->firstOrFail();
        $event->load(['rootFolders' => fn ($q) => $q->where('is_available', true)->orderBy('sort_order')]);

        $this->analytics->record($album, 'event_view', ['event_id' => $event->id], $request);

        $folderCount = $event->folders()->where('is_available', true)->count();

        return response()->json([
            'event' => new EventResource($event),
            'folder_count' => $folderCount,
            // Photos that live directly on the event (not in a sub-folder).
            'has_direct_photos' => $event->photos()->whereNull('folder_id')->where('is_available', true)->exists(),
        ]);
    }
}
