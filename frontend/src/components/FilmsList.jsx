import { useEffect, useState } from 'react';
import { albumService } from '../services/albumService';
import FilmModal from './FilmModal';

/** YouTube logo mark (red rounded rectangle with a white play triangle). */
function YouTubeIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 17" className={className} aria-hidden="true" focusable="false">
      <rect width="24" height="17" rx="4" fill="#FF0000" />
      <path d="M9.5 4.5v8l6.5-4z" fill="#FFFFFF" />
    </svg>
  );
}

const isYouTube = (v) => v.kind === 'youtube' || (typeof v.src === 'string' && /youtube\.com|youtu\.be/.test(v.src));

/** Highest-resolution YouTube thumbnail (1280x720); the API only supplies the 480x360 one. */
function hdPoster(v) {
  const m = typeof v.src === 'string' && v.src.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/maxresdefault.jpg` : v.poster;
}

/**
 * All of the album's films (uploaded Drive videos and YouTube links), shown in
 * place on the album home page. Tapping a tile opens the player.
 */
export default function FilmsList({ slug }) {
  const [videos, setVideos] = useState(null);
  const [openSrc, setOpenSrc] = useState(null);

  useEffect(() => {
    albumService.videoGallery(slug).then(setVideos).catch(() => setVideos([]));
  }, [slug]);

  if (videos === null) {
    return (
      <div className="flex flex-wrap justify-center gap-3">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton aspect-video w-full sm:w-[calc(33.333%-0.5rem)]" />)}
      </div>
    );
  }
  if (videos.length === 0) return null;

  return (
    <>
      {/* Three per row on larger screens; a short last row is centred. */}
      <div className="flex flex-wrap justify-center gap-3">
        {videos.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setOpenSrc(v.src)}
            className="video-tile group relative block aspect-video w-full overflow-hidden text-left sm:w-[calc(33.333%-0.5rem)]"
            aria-label={`Play ${v.name}`}
          >
            {hdPoster(v) ? (
              <img src={hdPoster(v)} alt={v.name} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={(e) => { if (v.poster && e.currentTarget.src !== v.poster) e.currentTarget.src = v.poster; }} />
            ) : (
              <video src={`${v.src}#t=0.5`} className="h-full w-full object-cover" muted playsInline preload="metadata" />
            )}
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 to-black/10" />
            {isYouTube(v) ? (
              <span className="video-tile-play pointer-events-none flex items-center justify-center">
                <YouTubeIcon className="h-5 w-auto" />
              </span>
            ) : (
              <span className="video-tile-play pointer-events-none">▶</span>
            )}
            <span className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-center gap-2 p-3 text-left text-sm text-white">
              {isYouTube(v) && <YouTubeIcon className="h-3.5 w-auto shrink-0" />}
              <span className="truncate">{v.name}</span>
            </span>
          </button>
        ))}
      </div>
      {openSrc && <FilmModal url={openSrc} onClose={() => setOpenSrc(null)} />}
    </>
  );
}
