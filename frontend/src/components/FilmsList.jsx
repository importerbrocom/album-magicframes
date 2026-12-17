import { useEffect, useState } from 'react';
import { albumService } from '../services/albumService';
import FilmModal from './FilmModal';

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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton aspect-video w-full" />)}
      </div>
    );
  }
  if (videos.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setOpenSrc(v.src)}
            className="video-tile group relative block aspect-video w-full overflow-hidden text-left"
            aria-label={`Play ${v.name}`}
          >
            {v.poster ? (
              <img src={v.poster} alt={v.name} loading="lazy" className="h-full w-full object-cover" />
            ) : (
              <video src={`${v.src}#t=0.5`} className="h-full w-full object-cover" muted playsInline preload="metadata" />
            )}
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 to-black/10" />
            <span className="video-tile-play pointer-events-none">▶</span>
            <span className="pointer-events-none absolute bottom-0 left-0 right-0 p-3 text-sm text-white">{v.name}</span>
          </button>
        ))}
      </div>
      {openSrc && <FilmModal url={openSrc} onClose={() => setOpenSrc(null)} />}
    </>
  );
}
