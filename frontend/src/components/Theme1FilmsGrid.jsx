import { useEffect, useState } from 'react';
import { albumService } from '../services/albumService';
import FilmModal from './FilmModal';

/** Highest-resolution YouTube thumbnail (1280x720), falling back to the API poster. */
function hdPoster(v) {
  const m = typeof v.src === 'string' && v.src.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/maxresdefault.jpg` : v.poster;
}

/**
 * Theme 1 films grid: numbered cards with a gradient, title and play button,
 * in the episode-card style. Used only on the Theme 1 album home.
 */
export default function Theme1FilmsGrid({ slug }) {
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
        {videos.map((v, i) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setOpenSrc(v.src)}
            aria-label={`Play ${v.name}`}
            className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-black text-left sm:w-[calc(33.333%-0.7rem)]"
          >
            {hdPoster(v) ? (
              <img
                src={hdPoster(v)}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                onError={(e) => { if (v.poster && e.currentTarget.src !== v.poster) e.currentTarget.src = v.poster; }}
              />
            ) : (
              <video src={`${v.src}#t=0.5`} className="h-full w-full object-cover" muted playsInline preload="metadata" />
            )}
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
        ))}
      </div>
      {openSrc && <FilmModal url={openSrc} onClose={() => setOpenSrc(null)} />}
    </>
  );
}
