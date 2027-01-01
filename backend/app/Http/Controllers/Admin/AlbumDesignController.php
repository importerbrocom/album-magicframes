<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Album;
use App\Models\AlbumDesign;
use App\Support\DesignSettings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin-only album design: save a draft, publish it, or restore the previous
 * published design. Guests read only the published settings (see
 * PublicAlbumResource). Routes sit behind the admin.only middleware.
 */
class AlbumDesignController extends Controller
{
    public function show(Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        return response()->json(['data' => $this->payload($album)]);
    }

    public function saveDraft(Request $request, Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $settings = DesignSettings::validate($request->all(), $album);

        $row = AlbumDesign::firstOrNew(['album_id' => $album->id]);
        $row->draft = $settings;
        $row->save();

        return response()->json(['data' => $this->payload($album)]);
    }

    public function publish(Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $row = AlbumDesign::firstOrNew(['album_id' => $album->id]);

        // No draft yet means the defaults, which use the current theme for guests.
        $row->previous = $row->published;
        $row->published = $row->draft ?? DesignSettings::defaults();
        $row->published_at = now();
        $row->save();

        return response()->json(['data' => $this->payload($album)]);
    }

    public function restore(Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $row = AlbumDesign::where('album_id', $album->id)->first();

        if (! $row || empty($row->previous)) {
            return response()->json(['message' => 'There is no previous design to restore.'], 422);
        }

        // Swap, so a second restore returns to the design that was live before.
        [$row->published, $row->previous] = [$row->previous, $row->published];
        $row->published_at = now();
        $row->save();

        return response()->json(['data' => $this->payload($album)]);
    }

    /** Photos available for highlights and the Love Story picker (up to 300). */
    public function photos(Album $album): JsonResponse
    {
        $this->authorize('update', $album);

        $photos = $album->photos()
            ->where('is_available', true)
            ->orderBy('id')
            ->limit(300)
            ->get(['id', 'thumbnail_url', 'preview_url'])
            ->map(fn ($p) => [
                'id' => $p->id,
                'thumb' => $album->photoUrl($p, 'thumb'),
            ]);

        return response()->json(['data' => $photos->values()]);
    }

    /** @return array<string, mixed> */
    private function payload(Album $album): array
    {
        $row = AlbumDesign::where('album_id', $album->id)->first();

        return [
            // Drafts saved before a section existed get that section's defaults.
            'draft' => array_replace_recursive(DesignSettings::defaults(), $row?->draft ?? []),
            'published' => $row?->published,
            'has_previous' => ! empty($row?->previous),
            'published_at' => $row?->published_at?->toIso8601String(),
        ];
    }
}
