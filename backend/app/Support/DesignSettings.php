<?php

namespace App\Support;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Allow-listed values for album designs. Every value a design can store is
 * checked here, so guests only ever receive known template, font and layout ids
 * and plain hex colours. Nothing is stored as HTML or CSS.
 */
class DesignSettings
{
    public const TEMPLATES = ['default', 'classic', 'art', 'modern'];

    public const COVER_LAYOUTS = ['full', 'side', 'centered'];

    public const GRID_MODES = ['masonry', 'clean', 'large', 'custom'];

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
        ];
    }

    /**
     * Validate a full draft. Missing sections fall back to defaults.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public static function validate(array $input): array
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
        ])->validate();

        return array_replace_recursive(self::defaults(), $validated);
    }
}
