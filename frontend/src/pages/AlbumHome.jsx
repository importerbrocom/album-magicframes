import { useEffect, useState } from 'react';
import { useAlbum } from '../contexts/AlbumContext';
import { albumService } from '../services/albumService';
import AlbumHeader from '../components/AlbumHeader';
import EventCard from '../components/EventCard';
import { CardSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import CommentBox from '../components/CommentBox';
import EnquiryForm from '../components/EnquiryForm';
import GoogleReviewButton from '../components/GoogleReviewButton';
import Logo from '../components/Logo';
import HeroFilm from '../components/HeroFilm';
import { parseFilm } from '../components/parseFilm';
import { heroEyebrow, galleryHeading, formatEventDate } from '../components/albumCopy';
import Theme1FilmsGrid from '../components/Theme1FilmsGrid';
import ThemedPage from '../themes/ThemedPage';

/**
 * Album home: cinematic hero + gallery section cards. All copy is driven by the
 * album's own data (title, tagline, category, date). No event-type is assumed.
 */
function ClassicAlbumHome() {
  const { album, slug } = useAlbum();
  const [events, setEvents] = useState(null);
  const filmSrc = album.film_src || album.film_url;
  const hasFilm = !!parseFilm(filmSrc);
  const eventDate = formatEventDate(album.event_date);

  useEffect(() => {
    albumService.events(slug).then(setEvents).catch(() => setEvents([]));
  }, [slug]);

  const syncing = album.sync_status === 'syncing' || album.sync_status === 'pending';

  return (
    <div className="min-h-screen pb-16">
      <AlbumHeader slug={slug} album={album} />

      {/* Cinematic full-viewport hero. When the album has a teaser film it plays
          inline (muted, looping) as the hero background; otherwise the cover
          image is shown. The play button / scrubber open the full film with sound. */}
      <section className="hero-stage relative w-full overflow-hidden">
        {hasFilm ? (
          <HeroFilm url={filmSrc} poster={album.cover_image_url} />
        ) : (
          album.cover_image_url && (
            <img src={album.cover_image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )
        )}
        <div className="hero-shade absolute inset-0" />

        {/* Decorative script note (akhila theme only, generic) */}
        <span className="hero-note" aria-hidden="true">Love<br />Laugh<br />Forever ♡</span>

        {/* Centered title block — pointer-events off so the video + control bar
            underneath stay interactive (the title is just an overlay). */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-end px-6 pb-16 text-white sm:px-12 sm:pb-20 md:px-16">
          {heroEyebrow(album) && (
            <span className="mb-4 inline-flex w-fit items-center rounded-full border border-white/40 bg-black/20 px-4 py-1 text-xs tracking-wide text-white/90 backdrop-blur">
              {heroEyebrow(album)}
            </span>
          )}
          <h1 className="hero-title animate-fadeUp text-left text-5xl italic sm:text-6xl md:text-7xl">{album.client_name}</h1>
          <span className="hero-rule" aria-hidden="true" />
          {album.title && <p className="mt-3 text-sm tracking-[0.25em] opacity-90 sm:text-base">{album.title}</p>}
          {album.tagline && <p className="mt-3 max-w-md text-sm opacity-85">{album.tagline}</p>}
          {eventDate && <p className="mt-2 text-xs uppercase tracking-[0.3em] opacity-70">{eventDate}</p>}
          {album.has_video_gallery && (
            <div className="pointer-events-auto mt-8 flex items-center gap-3">
              <button
                type="button"
                onClick={() => document.getElementById('films')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex items-center gap-3 rounded-full bg-white/90 px-6 py-3 text-sm font-medium text-black transition hover:bg-white"
              >
                <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[0.6rem] text-white">▶</span>
                Watch Now
              </button>
            </div>
          )}
        </div>

      </section>

      <main className="w-full pt-10">
        <div className="mf-reveal mb-7 px-4 text-center">
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: 'var(--muted)' }}>
            Explore the collection
          </p>
          <h2 className="font-heading mt-1 text-4xl sm:text-5xl">{galleryHeading(album)}</h2>
          <span className="gallery-rings" aria-hidden="true"><i /><i /></span>
          {album.description && (
            <p className="mx-auto mt-3 max-w-2xl text-sm" style={{ color: 'var(--muted)' }}>
              {album.description}
            </p>
          )}
        </div>

        {syncing && (
          <div className="themed-surface mx-4 mb-6 p-5 text-center">
            <p className="font-heading text-lg">Your album is being prepared…</p>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{album.sync_message}</p>
          </div>
        )}

        {events === null ? (
          <CardSkeleton />
        ) : events.length === 0 ? (
          <EmptyState icon="📸" title="No photos available yet." message="Your album is being prepared. Please check back soon." />
        ) : (
          // Two cards per row on larger screens, all the same size. A lone last card is centred.
          <div className="mf-reveal gallery-grid flex flex-wrap justify-center gap-3">
            {events.map((ev, i) => (
              <div key={ev.id} className="w-full sm:w-[calc(50%-0.375rem)]">
                <EventCard slug={slug} event={ev} index={i} />
              </div>
            ))}
          </div>
        )}
        {/* The Films: separate from the gallery, opens the Films page. */}
        {album.has_video_gallery && (
          <section id="films" className="mt-16 w-full px-2 text-center sm:px-4" aria-labelledby="films-heading">
            <p className="lt-eyebrow">Watch</p>
            <h2 id="films-heading" className="font-heading mt-2 text-4xl sm:text-5xl">The Films</h2>
            <p className="mt-3 text-xs uppercase tracking-[0.3em]" style={{ color: 'var(--muted)' }}>Films · Clips · Moments</p>
            <div className="mt-8">
              <Theme1FilmsGrid slug={slug} />
            </div>
          </section>
        )}

        {/* ---- Engagement: comments, enquiry, Google review ----
            Default-on: show unless the album explicitly disables the feature
            (older album rows may return null/undefined for these flags). */}
        <div className="mt-12 space-y-6 px-4 sm:px-6">
          {album.allow_comments !== false && <CommentBox slug={slug} />}

          {album.allow_enquiries !== false && <EnquiryForm slug={slug} />}

          <GoogleReviewButton slug={slug} url={album.google_review_url} />
        </div>

        {/* Studio footer branding — invert the black wordmark so it reads on the dark page */}
        <footer className="mt-12 flex flex-col items-center gap-2 pb-4 text-center">
          <Logo className="h-20 w-auto opacity-90" transparent />
          <p className="text-xs" style={{ color: 'var(--muted)' }}>Captured with love</p>
        </footer>
      </main>

    </div>
  );
}

/** Theme 1 renders the original page above; Themes 2–6 render their own layout. */
export default function AlbumHome() {
  const { album, slug } = useAlbum();
  return <ThemedPage layoutTheme={album.layout_theme} page="Home" fallback={ClassicAlbumHome} album={album} slug={slug} />;
}
