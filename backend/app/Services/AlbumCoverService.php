<?php

namespace App\Services;

use App\Models\Album;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Album cover images. A cover comes from one of two places: a file uploaded in
 * the admin panel, or an image fetched from a direct https link or a Google
 * Drive file link. Either way the image is decoded, scaled and saved as JPEG on
 * the private disk, exactly like event covers, and served from our own domain.
 *
 * JPEG XL (.jxl) is not decoded on the server. The admin panel converts it to
 * JPEG in the browser before uploading. Links to .jxl files are rejected.
 */
class AlbumCoverService
{
    public const DISK = 'local';

    /** Largest accepted source file, in bytes (15 MB). */
    public const MAX_BYTES = 15 * 1024 * 1024;

    /** Smallest accepted longest edge, in pixels. */
    public const MIN_EDGE = 1200;

    public const URL_TIMEOUT_SECONDS = 20;

    public function __construct(
        private EventCoverService $images,
        private GoogleDriveService $drive,
    ) {}

    public function storeUpload(Album $album, UploadedFile $file): void
    {
        $this->save($album, $file->getRealPath());
    }

    /** Fetch an https image link or a Google Drive file link and store it as the cover. */
    public function importFromUrl(Album $album, string $input): void
    {
        $bytes = $this->fetch(trim($input));

        $tmp = tempnam(sys_get_temp_dir(), 'mf-cover-');
        file_put_contents($tmp, $bytes);

        try {
            $this->save($album, $tmp);
        } finally {
            @unlink($tmp);
        }
    }

    /** Remove the uploaded cover and the linked URL. The album then uses a gallery photo again. */
    public function remove(Album $album): void
    {
        $old = $album->cover_upload_path;

        if ($old) {
            Storage::disk(self::DISK)->delete($old);
        }

        $album->forceFill([
            'cover_upload_path' => null,
            'cover_image_url' => null,
        ])->save();
    }

    private function save(Album $album, string $path): void
    {
        if (! extension_loaded('gd')) {
            throw new RuntimeException('Image processing (GD) is not enabled on this server.');
        }

        if ($this->isJpegXl($path)) {
            throw new RuntimeException('JPEG XL images must be uploaded as a file. Links to .jxl images are not supported.');
        }

        $size = @getimagesize($path);

        if (! $size) {
            throw new RuntimeException('The file is not a supported image. Use JPEG, PNG or WebP.');
        }

        if (max($size[0], $size[1]) < self::MIN_EDGE) {
            throw new RuntimeException('The image is too small. Use an image at least '.self::MIN_EDGE.' px on its longest side.');
        }

        $jpeg = $this->images->normalise($path);
        $newPath = 'album-covers/'.$album->id.'/'.Str::lower(Str::random(12)).'.jpg';
        Storage::disk(self::DISK)->put($newPath, $jpeg);

        $old = $album->cover_upload_path;
        $album->forceFill(['cover_upload_path' => $newPath])->save();

        if ($old && $old !== $newPath) {
            Storage::disk(self::DISK)->delete($old);
        }
    }

    /** Returns the raw image bytes, never more than MAX_BYTES. */
    private function fetch(string $input): string
    {
        $driveFileId = $this->drive->extractFileId($input);

        if ($driveFileId !== null) {
            if (! $this->drive->isConfigured()) {
                throw new RuntimeException('Google Drive is not connected on the server, so Drive links cannot be imported. Upload the file instead.');
            }

            return $this->readCapped($this->drive->downloadStream($driveFileId));
        }

        if (! str_starts_with(strtolower($input), 'https://')) {
            throw new RuntimeException('Paste a Google Drive file link or a direct https:// image link.');
        }

        $response = Http::timeout(self::URL_TIMEOUT_SECONDS)
            ->withHeaders(['Accept' => 'image/*'])
            ->get($input);

        if (! $response->successful()) {
            throw new RuntimeException('The image link could not be downloaded (HTTP '.$response->status().').');
        }

        $body = $response->body();

        if (strlen($body) > self::MAX_BYTES) {
            throw new RuntimeException('The image is larger than 15 MB.');
        }

        return $body;
    }

    private function readCapped(\Psr\Http\Message\StreamInterface $stream): string
    {
        $bytes = '';

        while (! $stream->eof()) {
            $bytes .= $stream->read(1024 * 1024);

            if (strlen($bytes) > self::MAX_BYTES) {
                throw new RuntimeException('The image is larger than 15 MB.');
            }
        }

        return $bytes;
    }

    /** JPEG XL has a bare codestream (FF 0A) or an ISO BMFF container ("JXL " box). */
    private function isJpegXl(string $path): bool
    {
        $head = (string) file_get_contents($path, false, null, 0, 12);

        return str_starts_with($head, "\xFF\x0A") || substr($head, 4, 4) === 'JXL ';
    }
}
