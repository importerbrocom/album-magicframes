<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CreateAlbumRequest;
use App\Http\Requests\UpdateAlbumRequest;
use App\Http\Resources\AdminAlbumResource;
use App\Jobs\SyncAlbumFromGoogleDrive;
use App\Models\Album;
use App\Services\AlbumService;
use App\Services\AnalyticsService;
use App\Services\GoogleDriveException;
use App\Services\GoogleDriveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;

class AlbumController extends Controller
{
    public function __construct(
        private AlbumService $albums,
        private GoogleDriveService $drive,
        private AnalyticsService $analytics,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Album::class);

        $albums = Album::query()
            ->when($request->filled('q'), function ($q) use ($request) {
                $term = '%' . $request->string('q') . '%';
                $q->where('client_name', 'like', $term)->orWhere('title', 'like', $term);
            })
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('category'), fn ($q) => $q->where('category', $request->string('category')))
            ->orderByDesc('created_at')
            ->paginate(15);

        return AdminAlbumResource::collection($albums)->response();
    }

    /** Distinct, non-empty album categories for admin filters (alphabetical). */
    public function categories(): JsonResponse
    {
        $this->authorize('viewAny', Album::class);

        $categories = Album::query()
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->values();

        return response()->json(['data' => $categories]);
    }

    public function store(CreateAlbumRequest $request): JsonResponse
    {
        $this->authorize('create', Album::class);

        $data = $request->validated();

        // Validate + extract the Drive folder id (unless running in demo mode).
        $authMode = $this->albums->resolveAuthMode();
        $folderId = null;

        try {
            $folderId = $this->drive->extractFolderId($data['google_drive_url']);

            if ($authMode !== 'demo') {
                // Verify the folder is actually reachable before creating.
                $this->drive->validateFolder($folderId);
            }
        } catch (GoogleDriveException $e) {
            if ($authMode !== 'demo') {
                return response()->json(['message' => $e->userMessage], 422);
            }
            // In demo mode an unreachable/placeholder link is acceptable.
        }

        $plainPassword = $data['password'];

        $album = Album::create([
            'user_id' => $request->user()->id,
            'client_name' => $data['client_name'],
            'title' => $data['title'],
            'category' => $data['category'] ?? null,
            'event_date' => $data['event_date'] ?? null,
            'slug' => $this->albums->generateSlug($data['client_name']),
            'password_hash' => Hash::make($plainPassword),
            'google_drive_url' => $data['google_drive_url'],
            'google_drive_folder_id' => $folderId,
            'drive_auth_mode' => $authMode,
            'description' => $data['description'] ?? null,
            'tagline' => $data['tagline'] ?? null,
            'cover_image_url' => $this->sanitizeCover($data['cover_image_url'] ?? null),
            'film_url' => $data['film_url'] ?? null,
            'video_gallery_url' => $data['video_gallery_url'] ?? null,
            'video_links' => $data['video_links'] ?? null,
            'theme' => 'akhila', // single fixed theme for all albums
            'ambient_effect' => $data['ambient_effect'] ?? null,
            'ambient_speed' => $data['ambient_speed'] ?? null,
            'ambient_count' => $data['ambient_count'] ?? null,
            'status' => $data['status'] ?? 'active',
            'allow_download' => $data['allow_download'] ?? true,
            'allow_share' => $data['allow_share'] ?? true,
            'allow_comments' => $data['allow_comments'] ?? true,
            'allow_enquiries' => $data['allow_enquiries'] ?? true,
            'google_review_url' => $data['google_review_url'] ?? null,
            // Default to 1 year from now when the admin didn't set an expiry.
            'expires_at' => $data['expires_at'] ?? now()->addYear()->toDateString(),
            'sync_status' => 'pending',
        ]);

        // Album viewing theme (layout); only once its migration has run.
        if (Album::hasLayoutThemeColumn()) {
            $album->layout_theme = $data['layout_theme'] ?? 'theme1';
        }

        // Keep an encrypted, admin-viewable copy of the password.
        $album->setPlainPassword($plainPassword);
        $album->save();

        // Kick off background synchronization.
        SyncAlbumFromGoogleDrive::dispatch($album->id);

        return response()->json([
            'album' => new AdminAlbumResource($album),
            'share' => $this->albums->sharePayload($album, $plainPassword),
        ], 201);
    }

    /**
     * A Google Drive "/file/d/.../view" or "open?id=" link is a web page, not
     * an image, and can't render in an <img>. Reject those so the sync picks a
     * real photo as the cover instead. A plain image URL is kept as-is.
     */
    private function sanitizeCover(?string $url): ?string
    {
        if (! $url) {
            return null;
        }
        if (str_contains($url, 'drive.google.com/file/')
            || str_contains($url, 'drive.google.com/open')
            || str_ends_with($url, '/view')) {
            return null;
        }

        return $url;
    }

    public function show(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        $resource = new AdminAlbumResource($album);
        $resource->withViewablePassword = true; // only on the single-album view

        return $resource->response();
    }

    public function update(UpdateAlbumRequest $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $data = $request->validated();

        if (! empty($data['password'])) {
            $album->setPlainPassword($data['password']);
        }
        unset($data['password']);

        // If the Drive URL changed, re-extract the folder id.
        if (isset($data['google_drive_url']) && $data['google_drive_url'] !== $album->google_drive_url) {
            try {
                $album->google_drive_folder_id = $this->drive->extractFolderId($data['google_drive_url']);
            } catch (GoogleDriveException $e) {
                if ($album->drive_auth_mode !== 'demo') {
                    return response()->json(['message' => $e->userMessage], 422);
                }
            }
        }

        if (array_key_exists('cover_image_url', $data)) {
            $data['cover_image_url'] = $this->sanitizeCover($data['cover_image_url']);
        }

        // Skip the viewing theme until its migration has run (avoids an unknown-column error).
        if (! Album::hasLayoutThemeColumn()) {
            unset($data['layout_theme']);
        }

        $album->fill($data)->save();

        Cache::forget("album.public.{$album->slug}");

        return (new AdminAlbumResource($album))->response();
    }

    public function destroy(Album $album): JsonResponse
    {
        $this->authorize('delete', $album);
        $slug = $album->slug;
        $album->delete();
        Cache::forget("album.public.{$slug}");

        return response()->json(['message' => 'Album deleted.']);
    }

    /** Trigger a re-sync and invalidate cached listings. */
    public function sync(Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $album->forceFill([
            'sync_status' => 'pending',
            'sync_progress' => 0,
            'sync_message' => 'Queued for synchronization...',
        ])->save();

        Cache::forget("album.public.{$album->slug}");
        SyncAlbumFromGoogleDrive::dispatch($album->id);

        return response()->json(['message' => 'Synchronization started.', 'sync_status' => 'pending']);
    }

    /** Lightweight polling endpoint for sync progress. */
    public function syncStatus(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        return response()->json([
            'sync_status' => $album->sync_status,
            'sync_progress' => $album->sync_progress,
            'sync_message' => $album->sync_message,
            'photo_count' => $album->photo_count,
            'event_count' => $album->event_count,
            'last_synced_at' => $album->last_synced_at,
        ]);
    }

    public function analytics(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        return response()->json($this->analytics->summary($album));
    }

    public function share(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        return response()->json($this->albums->sharePayload($album));
    }

    /** Enquiries submitted from this album (admin view). */
    public function enquiries(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        return response()->json(
            $album->enquiries()->orderByDesc('created_at')->paginate(25)
        );
    }

    /**
     * Delete one enquiry from this album. Only removes the album's own copy;
     * a lead already forwarded to the CRN (magic.nokkoo.in) is not touched.
     */
    public function destroyEnquiry(Album $album, \App\Models\Enquiry $enquiry): JsonResponse
    {
        $this->authorize('update', $album);
        abort_if($enquiry->album_id !== $album->id, 404);

        $enquiry->delete();

        return response()->json(['message' => 'Enquiry deleted.']);
    }

    /** Comments left on this album (admin view). */
    public function comments(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        return response()->json(
            $album->comments()->orderByDesc('created_at')->paginate(25)
        );
    }

    /** Admin: list the album's video-gallery videos + their poster overrides. */
    public function galleryVideos(Album $album, GoogleDriveService $drive): JsonResponse
    {
        $this->authorize('view', $album);

        if (! $album->video_gallery_url) {
            return response()->json(['data' => []]);
        }

        if ($album->drive_auth_mode === 'demo') {
            $posters = $album->video_posters ?: [];
            $videos = \App\Services\DemoDriveData::videos();
            $data = array_map(fn ($v) => [
                'id' => $v['id'],
                'name' => $v['name'],
                'poster' => $posters[$v['id']] ?? '',
            ], $album->applyVideoOrder($videos));

            return response()->json(['data' => $data]);
        }

        $folderId = null;
        if (preg_match('#/folders/([A-Za-z0-9_-]+)#', $album->video_gallery_url, $m)) {
            $folderId = $m[1];
        } else {
            $folderId = $drive->extractFolderId($album->video_gallery_url);
        }

        try {
            $videos = $drive->listVideoFiles($folderId);
        } catch (\Throwable $e) {
            return response()->json(['data' => [], 'error' => 'Could not list the video folder.']);
        }

        $videos = $album->applyVideoOrder($videos);
        $posters = $album->video_posters ?: [];
        $data = array_map(fn ($v) => [
            'id' => $v['id'],
            'name' => $v['name'] ?? 'Video',
            'poster' => $posters[$v['id']] ?? '',
        ], $videos);

        return response()->json(['data' => $data]);
    }

    /** Admin: save the per-video poster map for the video gallery. */
    public function updateGalleryPosters(Request $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $data = $request->validate([
            'posters' => ['array'],
            'posters.*' => ['nullable', 'string', 'max:1000'],
        ]);

        // Keep only non-empty entries.
        $posters = array_filter($data['posters'] ?? [], fn ($v) => is_string($v) && trim($v) !== '');
        $album->video_posters = $posters ?: null;
        $album->save();

        Cache::forget("album.public.{$album->slug}");

        return response()->json(['data' => $album->video_posters ?: []]);
    }

    /** Admin: save the display order (array of Drive file ids) for the gallery. */
    public function updateGalleryOrder(Request $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $data = $request->validate([
            'order' => ['array'],
            'order.*' => ['string', 'max:200'],
        ]);

        $order = array_values(array_filter($data['order'] ?? [], fn ($v) => is_string($v) && $v !== ''));
        $album->video_order = $order ?: null;
        $album->save();

        Cache::forget("album.public.{$album->slug}");

        return response()->json(['data' => $album->video_order ?: []]);
    }

    /** Sections (root events) of an album, with their manual overrides. */
    public function sections(Album $album): JsonResponse
    {
        $this->authorize('view', $album);

        $events = $album->rootEvents()->orderBy('sort_order')->get()->map(fn ($e) => $this->sectionPayload($album, $e) + [
            'name' => $e->name,
            'slug' => $e->slug,
            'photo_count' => $e->photo_count,
            'cover_image_url' => $e->cover_image_url,          // auto-detected
            'cover_override' => $e->cover_override,            // manual
            'film_drive_id' => $e->film_drive_id ? true : false, // auto video present?
            'film_url_override' => $e->film_url_override,      // manual
        ]);

        return response()->json(['data' => $events]);
    }

    /** Save the display order of sections (root events) by id. */
    public function updateSectionsOrder(Request $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $data = $request->validate([
            'order' => ['array'],
            'order.*' => ['integer'],
        ]);

        // Assign sort_order by the given id sequence (only ids that belong to
        // this album's root events).
        $validIds = $album->rootEvents()->pluck('id')->all();
        $i = 0;
        foreach ($data['order'] ?? [] as $eventId) {
            if (in_array((int) $eventId, $validIds, true)) {
                \App\Models\Event::where('id', $eventId)
                    ->where('album_id', $album->id)
                    ->update(['sort_order' => $i++]);
            }
        }

        Cache::forget("album.public.{$album->slug}");

        return response()->json(['ok' => true]);
    }

    /** Update a single section's manual cover/film overrides. */
    public function updateSection(Request $request, Album $album, \App\Models\Event $event): JsonResponse
    {
        $this->authorize('update', $album);
        abort_if($event->album_id !== $album->id, 404);

        $data = $request->validate([
            'cover_override' => ['nullable', 'string', 'max:1000'],
            'film_url_override' => ['nullable', 'string', 'max:1000'],
            'cover_focus_x' => ['nullable', 'integer', 'between:0,100'],
            'cover_focus_y' => ['nullable', 'integer', 'between:0,100'],
        ]);

        $event->fill([
            'cover_override' => $data['cover_override'] ?: null,
            'film_url_override' => $data['film_url_override'] ?: null,
        ]);
        if (array_key_exists('cover_focus_x', $data) && $data['cover_focus_x'] !== null) {
            $event->cover_focus_x = $data['cover_focus_x'];
        }
        if (array_key_exists('cover_focus_y', $data) && $data['cover_focus_y'] !== null) {
            $event->cover_focus_y = $data['cover_focus_y'];
        }
        $event->save();

        Cache::forget("album.public.{$album->slug}");

        return response()->json(['data' => $this->sectionPayload($album, $event)]);
    }

    /** Upload (or replace) a section's cover image and its focal point. */
    public function uploadSectionCover(Request $request, Album $album, \App\Models\Event $event, \App\Services\EventCoverService $covers): JsonResponse
    {
        $this->authorize('update', $album);
        abort_if($event->album_id !== $album->id, 404);

        $request->validate([
            'cover' => ['required', 'file', 'mimes:jpeg,jpg,png,webp', 'max:10240'],
        ], [
            'cover.mimes' => 'Upload a JPG, PNG or WebP image.',
            'cover.max' => 'The image must be 10 MB or smaller.',
        ]);

        $file = $request->file('cover');
        $size = @getimagesize($file->getRealPath());
        if (! $size || max($size[0], $size[1]) < \App\Services\EventCoverService::MIN_EDGE) {
            return response()->json([
                'message' => 'The image is too small. Use an image at least '.\App\Services\EventCoverService::MIN_EDGE.' px on its longest side.',
            ], 422);
        }

        try {
            // Covers are cropped automatically; the focus sits near the top third, where faces usually are.
            $covers->store(
                $event,
                $file,
                \App\Services\EventCoverService::AUTO_FOCUS_X,
                \App\Services\EventCoverService::AUTO_FOCUS_Y,
            );
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        Cache::forget("album.public.{$album->slug}");

        return response()->json(['data' => $this->sectionPayload($album, $event->fresh())]);
    }

    /** Remove a section's uploaded cover. The auto or URL cover is used again. */
    public function deleteSectionCover(Album $album, \App\Models\Event $event, \App\Services\EventCoverService $covers): JsonResponse
    {
        $this->authorize('update', $album);
        abort_if($event->album_id !== $album->id, 404);

        $covers->delete($event);
        Cache::forget("album.public.{$album->slug}");

        return response()->json(['data' => $this->sectionPayload($album, $event->fresh())]);
    }

    /** Cover fields shared by the sections list and the section update responses. */
    private function sectionPayload(Album $album, \App\Models\Event $event): array
    {
        return [
            'id' => $event->id,
            'cover_override' => $event->cover_override,
            'film_url_override' => $event->film_url_override,
            'cover_upload_url' => $event->cover_upload_path
                ? route('public.events.uploadcover', [
                    'slug' => $album->slug,
                    'event' => $event->slug,
                    'v' => substr(md5($event->cover_upload_path), 0, 10),
                ], false)
                : null,
            'cover_focus' => $event->coverFocus(),
        ];
    }
}
