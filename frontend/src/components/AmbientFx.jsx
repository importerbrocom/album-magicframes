import { useEffect } from 'react';

/**
 * Scroll-reveal activation for the album viewer. (The floating ambient
 * particles were removed; the admin options for them are gone too.)
 *
 * - Scroll-reveal: `.mf-reveal` elements fade/slide in. Because events/photos
 *   render after first paint, we re-observe via a MutationObserver and run a
 *   safety pass so async grids never stay stuck invisible.
 *
 * Respects prefers-reduced-motion (particles hidden via CSS).
 */
export default function AmbientFx() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const reveal = (el) => el.classList.add('mf-in');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
      }),
      { threshold: 0.08 },
    );
    const observeAll = () => document.querySelectorAll('.mf-reveal:not(.mf-in)').forEach((n) => io.observe(n));
    observeAll();
    const mo = new MutationObserver(() => observeAll());
    mo.observe(document.body, { childList: true, subtree: true });
    const safety = setTimeout(() => {
      document.querySelectorAll('.mf-reveal:not(.mf-in)').forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.2) reveal(el);
      });
    }, 1200);
    return () => { io.disconnect(); mo.disconnect(); clearTimeout(safety); };
  }, []);

  return null;
}
