/**
 * Teaser buttons from the reference design: an outlined "VIEW ALBUM" button and a
 * "WATCH THE FILM" button with a ring play icon. Colour follows the surrounding
 * text, so they read on both light and dark teaser panels.
 */
export default function TeaserActions({ onView, onWatch }) {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {onView && (
        <button
          type="button"
          onClick={onView}
          className="inline-flex items-center gap-4 border border-current px-7 py-3 text-xs uppercase tracking-[0.3em] transition hover:bg-current hover:[&>span]:text-black"
        >
          <span>View Album</span>
          <span aria-hidden="true">→</span>
        </button>
      )}
      {onWatch && (
        <button
          type="button"
          onClick={onWatch}
          className="group inline-flex items-center gap-4 text-xs uppercase tracking-[0.3em]"
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-current transition group-hover:bg-current group-hover:[&>svg]:text-black"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M3 1.5v9l7.5-4.5z" /></svg>
          </span>
          <span>Watch the Film</span>
        </button>
      )}
    </div>
  );
}
