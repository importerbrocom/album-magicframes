import { useEffect, useState } from 'react';
import { albumService } from '../services/albumService';
import FilmModal from './FilmModal';

/** Highest-resolution YouTube thumbnail (1280x720), falling back to the API poster. */
function posterFor(v, fallbackPoster) {
  const m = typeof v.src === 'string' && v.src.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return `https://img.youtube.com/vi/${m[1]}/maxresdefault.jpg`;
  return v.poster || fallbackPoster || null;
}

/**
 * Theme 1 films grid: numbered cards with a gradient, title and play button.
 * Videos without a thumbnail show the album cover, so every tile is visible.
 */
export default function Theme1FilmsGrid({ slug, fallbackPoster }) {
  const [videos, setVideos] = useState(null);
  const [openSrc, setOpenSrc] = useState(null);

  useEffect(() => {
    albumService.videoGallery(slug).then(setVideos).catch(() => setVideos([]));
  }, [slug]);

  if (videos === null) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton aspect-video w-full rounded-xl" />)}
      </div>
    );
  }
  if (videos.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap justify-center gap-4">
        {videos.map((v, i) => {
          const poster = posterFor(v, fallbackPoster);
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setOpenSrc(v.src)}
              aria-label={`Play ${v.name}`}
              className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-[#14110d] text-left sm:w-[calc(33.333%-0.7rem)]"
            >
              {poster ? (
                <img
                  src={poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  onError={(e) => {
                    if (fallbackPoster && e.currentTarget.src !== fallbackPoster) e.currentTarget.src = fallbackPoster;
                  }}
                />
              ) : null}
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />
              <span className="pointer-events-none absolute left-5 top-4 text-xs tracking-[0.2em] text-white/80">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="pointer-events-none absolute bottom-4 left-5 right-16 truncate font-heading text-xl text-white sm:text-2xl">
                {v.name}
              </span>
              <span className="pointer-events-none absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-black/30 text-sm text-white backdrop-blur transition group-hover:bg-white group-hover:text-black">
                ▶
              </span>
            </button>
          );
        })}
      </div>
      {openSrc && <FilmModal url={openSrc} onClose={() => setOpenSrc(null)} />}
    </>
  );
}
