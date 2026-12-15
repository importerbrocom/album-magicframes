/**
 * Album viewing themes (layouts) the admin can pick per album.
 *
 * theme1 is the original album design and keeps using the existing pages
 * untouched. theme2..theme6 are alternative layouts implemented in this folder.
 * This file is metadata only (no page code) so the admin bundle stays small.
 */
export const LAYOUT_THEMES = [
  { id: 'theme1', name: 'Theme 1', style: 'Classic Cinematic', blurb: 'The current album design: cinematic hero and banner cards.' },
  { id: 'theme2', name: 'Theme 2', style: 'Modern Minimal', blurb: 'Split monochrome hero, clean cards, feature-photo pages.' },
  { id: 'theme3', name: 'Theme 3', style: 'Creative Masonry', blurb: 'Fanned photo stack hero and mosaic photo pages.' },
  { id: 'theme4', name: 'Theme 4', style: 'Storybook', blurb: 'Warm paper album with polaroids and book spreads.' },
  { id: 'theme5', name: 'Theme 5', style: 'Luxe Parallax', blurb: 'Full-bleed parallax hero and a tall-photo carousel.' },
  { id: 'theme6', name: 'Theme 6', style: 'Elegant Magazine', blurb: 'Editorial cover typography and magazine photo grids.' },
];

export const DEFAULT_LAYOUT_THEME = 'theme1';

/** Returns a known theme id, falling back to theme1 for missing/unknown values. */
export function normalizeLayoutTheme(value) {
  return LAYOUT_THEMES.some((t) => t.id === value) ? value : DEFAULT_LAYOUT_THEME;
}

/** Password page styles the admin can pick per album. */
export const LOGIN_LAYOUTS = [
  { id: 'default', label: 'Standard (the viewing theme’s own page)' },
  { id: 'showcase', label: 'Photo Showcase (photo slider + event gallery)' },
];
