/**
 * Album viewing themes (layouts) the admin can pick per album.
 *
 * theme1 is the original album design and keeps using the existing pages
 * untouched. themes 3, 4, 5 and 7 are alternative layouts implemented in this folder.
 * This file is metadata only (no page code) so the admin bundle stays small.
 */
export const LAYOUT_THEMES = [
  { id: 'theme1', name: 'Theme 1', style: 'Classic Cinematic', blurb: 'The current album design: cinematic hero and banner cards.' },
  { id: 'theme3', name: 'Theme 3', style: 'Creative Masonry', blurb: 'Fanned photo stack hero and mosaic photo pages.' },
  { id: 'theme4', name: 'Theme 4', style: 'Storybook', blurb: 'Warm paper album with polaroids and book spreads.' },
  { id: 'theme5', name: 'Theme 5', style: 'Luxe Parallax', blurb: 'Full-bleed parallax hero and a tall-photo carousel.' },
  { id: 'theme7', name: 'Theme 7', style: 'Photo Showcase', blurb: 'Sliding photo panel beside a staggered event photo gallery.' },
];

export const DEFAULT_LAYOUT_THEME = 'theme1';

/** Returns a known theme id, falling back to theme1 for missing/unknown values. */
export function normalizeLayoutTheme(value) {
  return LAYOUT_THEMES.some((t) => t.id === value) ? value : DEFAULT_LAYOUT_THEME;
}

