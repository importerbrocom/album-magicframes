<?php

namespace App\Support;

use App\Models\Album;
use App\Models\Photo;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Allow-listed values for album designs. Every value a design can store is
 * checked here, so guests only ever receive known template, font, frame and
 * layout ids, plain hex colours and photos that belong to the album. Nothing is
 * stored as HTML or CSS.
 */
class DesignSettings
{
    public const TEMPLATES = ['default', 'classic', 'art', 'modern'];

    public const COVER_LAYOUTS = ['full', 'side', 'centered'];

    public const GRID_MODES = ['masonry', 'clean', 'large', 'custom'];

    public const FRAME_STYLES = ['none', 'classic', 'elegant', 'minimal', 'decorative'];

    public const WATERMARK_POSITIONS = ['bottom-right', 'bottom-left', 'center'];

    public const MAX_HIGHLIGHTS = 12;

    /** Ready-made Love Story introductions, keyed by id. Text is shown when the intro is chosen. */
    public const LOVE_INTROS = [
        'first-meeting' => 'We met by chance, and somehow it became our whole story.',
        'journey' => 'Every road we walked together led us to this day.',
        'forever' => 'Two hearts, one story, and a lifetime of moments still to come.',
    ];

    public const FONTS = [
        'Great Vibes',
        'Playfair Display',
        'Cormorant Garamond',
        'Montserrat',
        'Noto Sans Malayalam',
        'Noto Sans Tamil',
        'Noto Sans Devanagari',
    ];

    public const PALETTES = ['noir-gold', 'ivory-rose', 'sage', 'ocean', 'plum', 'blush', 'custom'];

    private const HEX = '/^#[0-9a-fA-F]{6}$/';

    /** @return array<string, mixed> */
    public static function defaults(): array
    {
        return [
            'template' => 'default',
            'palette' => 'noir-gold',
            'colors' => [
                'background' => '#0d0d0d',
                'text' => '#f5f0e6',
                'accent' => '#c9a14a',
                'names' => '#f5f0e6',
            ],
            'cover' => [
                'layout' => 'full',
                'focus_x' => 50,
                'focus_y' => 30,
            ],
            'typography' => [
                'names_font' => 'Great Vibes',
                'body_font' => 'Cormorant Garamond',
                'names_size' => 64,
                'body_size' => 18,
                'align' => 'center',
            ],
            'grid' => [
                'mode' => 'masonry',
                'gap' => 8,
                'radius' => 4,
                'columns_desktop' => 3,
                'columns_mobile' => 2,
            ],
            'highlights' => [
                'photo_ids' => [],
            ],
            'frames' => [
                'style' => 'none',
                'color' => '#c9a14a',
            ],
            'watermark' => [
                'enabled' => false,
                'text' => '',
                'position' => 'bottom-right',
                'opacity' => 35,
            ],
            'love_story' => [
                'enabled' => false,
                'intro' => 'forever',
                'title' => 'Our Love Story',
                'text' => '',
                'photo_id' => null,
                'align' => 'center',
                'color' => '#f5f0e6',
            ],
        ];
    }

    /**
     * Validate a full draft. Missing sections fall back to defaults. Highlight
     * and Love Story photos must belong to this album and be available.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     *
     * @throws ValidationException
     */
    public static function validate(array $input, Album $album): array
    {
        $validated = Validator::make($input, [
            'template' => ['required', Rule::in(self::TEMPLATES)],
            'palette' => ['required', Rule::in(self::PALETTES)],
            'colors.background' => ['required', 'regex:'.self::HEX],
            'colors.text' => ['required', 'regex:'.self::HEX],
            'colors.accent' => ['required', 'regex:'.self::HEX],
            'colors.names' => ['required', 'regex:'.self::HEX],
            'cover.layout' => ['required', Rule::in(self::COVER_LAYOUTS)],
            'cover.focus_x' => ['required', 'integer', 'between:0,100'],
            'cover.focus_y' => ['required', 'integer', 'between:0,100'],
            'typography.names_font' => ['required', Rule::in(self::FONTS)],
            'typography.body_font' => ['required', Rule::in(self::FONTS)],
            'typography.names_size' => ['required', 'integer', 'between:24,120'],
            'typography.body_size' => ['required', 'integer', 'between:12,28'],
            'typography.align' => ['required', Rule::in(['left', 'center', 'right'])],
            'grid.mode' => ['required', Rule::in(self::GRID_MODES)],
            'grid.gap' => ['required', 'integer', 'between:0,32'],
            'grid.radius' => ['required', 'integer', 'between:0,32'],
            'grid.columns_desktop' => ['required', 'integer', 'between:1,4'],
            'grid.columns_mobile' => ['required', 'integer', 'between:1,2'],
            'highlights.photo_ids' => ['present', 'array', 'max:'.self::MAX_HIGHLIGHTS],
            'highlights.photo_ids.*' => ['integer', 'distinct'],
            'frames.style' => ['required', Rule::in(self::FRAME_STYLES)],
            'frames.color' => ['required', 'regex:'.self::HEX],
            'watermark.enabled' => ['required', 'boolean'],
            'watermark.text' => ['nullable', 'string', 'max:40'],
            'watermark.position' => ['required', Rule::in(self::WATERMARK_POSITIONS)],
            'watermark.opacity' => ['required', 'integer', 'between:10,60'],
            'love_story.enabled' => ['required', 'boolean'],
            'love_story.intro' => ['required', Rule::in([...array_keys(self::LOVE_INTROS), 'custom'])],
            'love_story.title' => ['nullable', 'string', 'max:80'],
            'love_story.text' => ['nullable', 'string', 'max:1200'],
            'love_story.photo_id' => ['nullable', 'integer'],
            'love_story.align' => ['required', Rule::in(['left', 'center', 'right'])],
            'love_story.color' => ['required', 'regex:'.self::HEX],
        ])->validate();

        self::assertOwnPhotos($album, $validated);

        return array_replace_recursive(self::defaults(), $validated);
    }

    /**
     * @param  array<string, mixed>  $validated
     *
     * @throws ValidationException
     */
    private static function assertOwnPhotos(Album $album, array $validated): void
    {
        $highlightIds = array_map('intval', $validated['highlights']['photo_ids'] ?? []);
        $loveId = $validated['love_story']['photo_id'] ?? null;
        $ids = array_values(array_unique(array_filter([...$highlightIds, $loveId !== null ? (int) $loveId : null])));

        if ($ids === []) {
            return;
        }

        $owned = Photo::where('album_id', $album->id)
            ->where('is_available', true)
            ->whereIn('id', $ids)
            ->count();

        if ($owned !== count($ids)) {
            throw ValidationException::withMessages([
                'highlights.photo_ids' => ['Some selected photos are not available in this album.'],
            ]);
        }
    }
}
