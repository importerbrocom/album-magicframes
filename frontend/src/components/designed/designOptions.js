// Options shared by the admin Album Designer and the guest designed page.
// Ids must match backend/app/Support/DesignSettings.php.

export const TEMPLATES = [
  { id: 'default', name: 'Current theme', group: 'Default', blurb: 'Keeps the album on its existing theme.' },
  { id: 'classic', name: 'Classic', group: 'Classic', blurb: 'Serif type and a fine gold rule.' },
  { id: 'art', name: 'Art', group: 'Art', blurb: 'Side-by-side cover with a softer feel.' },
  { id: 'modern', name: 'Modern', group: 'Modern', blurb: 'Centred cover with clean uppercase labels.' },
];

export const PALETTES = {
  'noir-gold': { name: 'Noir & Gold', colors: { background: '#0d0d0d', text: '#f5f0e6', accent: '#c9a14a', names: '#f5f0e6' } },
  'ivory-rose': { name: 'Ivory & Rose', colors: { background: '#faf6f1', text: '#3a2f2f', accent: '#c97b84', names: '#5b3a3f' } },
  sage: { name: 'Sage', colors: { background: '#f3f5ef', text: '#2f3b2c', accent: '#7c9a6d', names: '#2f3b2c' } },
  ocean: { name: 'Ocean', colors: { background: '#0f1b2a', text: '#e8eef5', accent: '#6fa8c9', names: '#ffffff' } },
  plum: { name: 'Plum', colors: { background: '#1e1424', text: '#f1e9f4', accent: '#c59bd6', names: '#f1e9f4' } },
  blush: { name: 'Blush', colors: { background: '#fdf1f2', text: '#4a3236', accent: '#d98c97', names: '#4a3236' } },
};

export const FONTS = [
  { name: 'Great Vibes', use: 'Wedding script' },
  { name: 'Playfair Display', use: 'Classic serif' },
  { name: 'Cormorant Garamond', use: 'Elegant serif' },
  { name: 'Montserrat', use: 'Modern sans' },
  { name: 'Noto Sans Malayalam', use: 'Malayalam' },
  { name: 'Noto Sans Tamil', use: 'Tamil' },
  { name: 'Noto Sans Devanagari', use: 'Hindi / Devanagari' },
];

export const COVER_LAYOUTS = [
  { id: 'full', name: 'Full photo' },
  { id: 'side', name: 'Side by side' },
  { id: 'centered', name: 'Centred' },
];

export const GRID_MODES = [
  { id: 'masonry', name: 'Masonry', blurb: 'Photos keep their own proportions.' },
  { id: 'clean', name: 'Clean', blurb: 'Uniform square tiles.' },
  { id: 'large', name: 'Large', blurb: 'Bigger tiles, fewer per row.' },
  { id: 'custom', name: 'Customise', blurb: 'Set spacing and corner radius yourself.' },
];

export const FRAME_STYLES = [
  { id: 'none', name: 'No frame', blurb: 'Photos sit directly on the page.' },
  { id: 'classic', name: 'Classic', blurb: 'A solid border in your frame colour.' },
  { id: 'elegant', name: 'Elegant', blurb: 'A fine border with a gap and an inner line.' },
  { id: 'minimal', name: 'Minimal', blurb: 'A thin line set just outside the photo.' },
  { id: 'decorative', name: 'Decorative', blurb: 'A dashed line with a soft shadow.' },
];

export const WATERMARK_POSITIONS = [
  { id: 'bottom-right', name: 'Bottom right' },
  { id: 'bottom-left', name: 'Bottom left' },
  { id: 'center', name: 'Centre' },
];

export const LOVE_INTROS = [
  { id: 'first-meeting', name: 'The first meeting', text: 'We met by chance, and somehow it became our whole story.' },
  { id: 'journey', name: 'The journey', text: 'Every road we walked together led us to this day.' },
  { id: 'forever', name: 'Forever', text: 'Two hearts, one story, and a lifetime of moments still to come.' },
  { id: 'custom', name: 'Write my own', text: '' },
];

export const MAX_HIGHLIGHTS = 12;

const loaded = { id: null };

/** Loads only the Google Fonts the design uses, once per font set. */
export function loadDesignFonts(design) {
  const names = [...new Set([design?.typography?.names_font, design?.typography?.body_font].filter(Boolean))];
  const key = names.join('|');
  if (!key || loaded.id === key) return;
  loaded.id = key;

  let link = document.getElementById('mf-designed-fonts');
  if (!link) {
    link = document.createElement('link');
    link.id = 'mf-designed-fonts';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  const families = names.map((n) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}`).join('&');
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/** CSS custom properties for a design. Scoped to the .mf-designed wrapper. */
export function designVars(design) {
  const c = design.colors;
  const t = design.typography;
  const g = design.grid;
  return {
    '--dz-bg': c.background,
    '--dz-text': c.text,
    '--dz-accent': c.accent,
    '--dz-names': c.names,
    '--dz-names-font': `'${t.names_font}', serif`,
    '--dz-body-font': `'${t.body_font}', serif`,
    '--dz-names-size': `${t.names_size}px`,
    '--dz-body-size': `${t.body_size}px`,
    '--dz-align': t.align,
    '--dz-gap': `${g.gap}px`,
    '--dz-radius': `${g.radius}px`,
    '--dz-cols-d': g.columns_desktop,
    '--dz-cols-m': g.columns_mobile,
    // Large mode shows at most two tiles per row.
    '--dz-large-d': Math.min(g.columns_desktop, 2),
    '--dz-large-m': Math.min(g.columns_mobile, 2),
    '--dz-frame': design.frames.color,
    '--dz-love-color': design.love_story.color,
  };
}
