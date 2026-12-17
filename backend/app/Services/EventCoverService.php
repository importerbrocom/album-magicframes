<?php

namespace App\Services;

use App\Models\Event;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Stores admin-uploaded event cover images. Each upload is decoded, rotated
 * to its EXIF orientation, scaled to at most MAX_EDGE pixels and re-encoded as
 * a JPEG. Re-encoding drops metadata and bounds the file size. The file lives
 * on the private disk and is served by the public cover route.
 */
class EventCoverService
{
    public const DISK = 'local';

    public const MAX_EDGE = 1800;

    /** Smallest accepted longest edge, in pixels. */
    public const MIN_EDGE = 1200;

    /** Automatic crop focus (percent): centre across, 30% down, so faces near the top stay in frame. */
    public const AUTO_FOCUS_X = 50;

    public const AUTO_FOCUS_Y = 30;

    public const JPEG_QUALITY = 85;

    public function store(Event $event, UploadedFile $file, int $focusX, int $focusY): void
    {
        if (! extension_loaded('gd')) {
            throw new RuntimeException('Image processing (GD) is not enabled on this server.');
        }

        $jpeg = $this->normalise($file->getRealPath());
        $path = 'event-covers/'.$event->album_id.'/'.$event->id.'-'.Str::lower(Str::random(10)).'.jpg';
        Storage::disk(self::DISK)->put($path, $jpeg);

        $old = $event->cover_upload_path;
        $event->forceFill([
            'cover_upload_path' => $path,
            'cover_focus_x' => $focusX,
            'cover_focus_y' => $focusY,
        ])->save();

        if ($old && $old !== $path) {
            Storage::disk(self::DISK)->delete($old);
        }
    }

    public function delete(Event $event): void
    {
        $old = $event->cover_upload_path;
        if ($old) {
            Storage::disk(self::DISK)->delete($old);
        }

        $event->forceFill([
            'cover_upload_path' => null,
            'cover_focus_x' => 50,
            'cover_focus_y' => 50,
        ])->save();
    }

    /** Decode, orient, scale and re-encode the image as JPEG bytes. */
    private function normalise(string $path): string
    {
        $raw = file_get_contents($path);
        $img = $raw === false ? false : @imagecreatefromstring($raw);
        if (! $img) {
            throw new RuntimeException('The file could not be read as an image.');
        }

        $img = $this->applyExifOrientation($img, $path);

        $w = imagesx($img);
        $h = imagesy($img);
        $scale = min(1, self::MAX_EDGE / max($w, $h));
        $nw = max(1, (int) round($w * $scale));
        $nh = max(1, (int) round($h * $scale));

        // Flatten onto white so transparent PNG/WebP areas don't turn black.
        $out = imagecreatetruecolor($nw, $nh);
        imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
        imagecopyresampled($out, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);

        ob_start();
        imagejpeg($out, null, self::JPEG_QUALITY);
        $bytes = (string) ob_get_clean();

        imagedestroy($img);
        imagedestroy($out);

        return $bytes;
    }

    /** Phone photos store rotation in EXIF; GD ignores it, so apply it here. */
    private function applyExifOrientation($img, string $path)
    {
        if (! function_exists('exif_read_data')) {
            return $img;
        }

        $exif = @exif_read_data($path);
        $orientation = (int) ($exif['Orientation'] ?? 1);
        $angle = match ($orientation) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $img;
        }

        $rotated = imagerotate($img, $angle, 0);
        if ($rotated === false) {
            return $img;
        }
        imagedestroy($img);

        return $rotated;
    }
}
