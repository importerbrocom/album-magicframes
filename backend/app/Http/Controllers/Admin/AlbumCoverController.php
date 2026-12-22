<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminAlbumResource;
use App\Models\Album;
use App\Services\AlbumCoverService;
use App\Services\GoogleDriveException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Album cover management: upload a file, import from a link, or remove it.
 */
class AlbumCoverController extends Controller
{
    public function upload(Request $request, Album $album, AlbumCoverService $covers): JsonResponse
    {
        $this->authorize('update', $album);

        $request->validate([
            'cover' => ['required', 'file', 'mimes:jpeg,jpg,png,webp', 'max:15360'],
        ], [
            'cover.mimes' => 'Upload a JPEG, PNG or WebP image. JPEG XL files are converted in the browser before upload.',
            'cover.max' => 'The image must be 15 MB or smaller.',
        ]);

        return $this->run(fn () => $covers->storeUpload($album, $request->file('cover')), $album);
    }

    public function import(Request $request, Album $album, AlbumCoverService $covers): JsonResponse
    {
        $this->authorize('update', $album);

        $data = $request->validate([
            'url' => ['required', 'string', 'max:2000'],
        ]);

        return $this->run(fn () => $covers->importFromUrl($album, $data['url']), $album);
    }

    public function remove(Album $album, AlbumCoverService $covers): JsonResponse
    {
        $this->authorize('update', $album);

        $covers->remove($album);

        return response()->json(['data' => (new AdminAlbumResource($album->fresh()))->resolve()]);
    }

    private function run(callable $action, Album $album): JsonResponse
    {
        try {
            $action();
        } catch (GoogleDriveException $e) {
            return response()->json(['message' => $e->userMessage], 422);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json(['data' => (new AdminAlbumResource($album->fresh()))->resolve()]);
    }
}
