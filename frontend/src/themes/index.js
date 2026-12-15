import { lazy } from 'react';
import { normalizeLayoutTheme } from './registry';

// Each alternative theme is its own lazily loaded chunk, so albums on Theme 1
// never download the other layouts.
const loaders = {
  theme2: () => import('./Theme2'),
  theme3: () => import('./Theme3'),
  theme4: () => import('./Theme4'),
  theme5: () => import('./Theme5'),
  theme6: () => import('./Theme6'),
  theme7: () => import('./Theme7'),
};

const cache = {};

/**
 * The themed page component for an album's viewing theme, or null for Theme 1
 * (callers then render the original page unchanged).
 *
 * @param {string} layoutTheme album.layout_theme
 * @param {'Login'|'Home'|'Event'|'Folder'|'Videos'} page
 */
export function themedPage(layoutTheme, page) {
  const id = normalizeLayoutTheme(layoutTheme);
  if (!loaders[id]) return null;
  const key = `${id}:${page}`;
  if (!cache[key]) {
    cache[key] = lazy(() => loaders[id]().then((m) => ({ default: m[page] })));
  }
  return cache[key];
}
