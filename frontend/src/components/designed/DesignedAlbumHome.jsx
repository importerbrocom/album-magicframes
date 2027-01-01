import { useEffect, useState } from 'react';
import { albumService } from '../../services/albumService';
import { titleCase } from '../categoryIcon';
import AlbumHeader from '../AlbumHeader';
import TeaserActions from '../TeaserActions';
import ShareButton from '../ShareButton';
import FilmModal from '../FilmModal';
import { parseFilm } from '../parseFilm';
import Theme1FilmsGrid from '../Theme1FilmsGrid';
import CommentBox from '../CommentBox';
import EnquiryForm from '../EnquiryForm';
import GoogleReviewButton from '../GoogleReviewButton';
import EmptyState from '../EmptyState';
import Logo from '../Logo';
import { CardSkeleton } from '../LoadingSkeleton';
import { designVars, loadDesignFonts } from './designOptions';
import DesignedCover from './DesignedCover';
import DesignedGrid from './DesignedGrid';
import DesignedLoveStory from './DesignedLoveStory';
import './designed.css';

/**
 * Guest album home for an album with a published design (see AlbumHome).
 * Keeps the existing guest features: header and social links, View Album,
 * Watch the Film, Share, comments, enquiry, Google review and the Films section.
 */
export default function DesignedAlbumHome({ album, slug }) {
  const { design } = album;
  const [events, setEvents] = useState(null);
  const [showFilm, setShowFilm] = useState(false);
  const filmSrc = album.film_src || album.film_url;
  const hasFilm = !!parseFilm(filmSrc);

  useEffect(() => {
    loadDesignFonts(design);
  }, [design]);

  useEffect(() => {
    albumService.events(slug).then(setEvents).catch(() => setEvents([]));
  }, [slug]);

  const highlightItems = design.highlights.items.map((p) => ({ key: `h${p.id}`, image: p.preview }));

  const eventItems = (events || []).map((ev) => ({
    key: ev.slug,
    label: titleCase(ev.name),
    image: ev.cover_image_url,
    href: `/album/${slug}/event/${ev.slug}`,
  }));

  const onWatch = hasFilm
    ? () => setShowFilm(true)
    : album.has_video_gallery
      ? () => document.getElementById('films')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      : undefined;

  return (
    <div className={`mf-designed mf-designed--${design.template}`} style={designVars(design)}>
      <AlbumHeader slug={slug} album={album} />

      <DesignedCover design={design} album={album}>
        <div className="mf-designed__actions">
          <TeaserActions
            onView={() => document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            onWatch={onWatch}
          />
          <ShareButton slug={slug} album={album} />
        </div>
      </DesignedCover>

      {highlightItems.length > 0 && (
        <section className="mf-designed__highlights" aria-label="Highlights">
          <DesignedGrid
            grid={{ ...design.grid, mode: 'clean' }}
            items={highlightItems}
            frame={design.frames.style}
            watermark={design.watermark}
          />
        </section>
      )}

      <DesignedLoveStory love={design.love_story} />

      <section id="gallery" className="mf-designed__gallery">
        <h2 className="mf-designed__heading">The Gallery</h2>
        {events === null ? (
          <CardSkeleton />
        ) : events.length === 0 ? (
          <EmptyState icon="📸" title="No photos available yet." message="Your album is being prepared. Please check back soon." />
        ) : (
          <DesignedGrid grid={design.grid} items={eventItems} frame={design.frames.style} watermark={design.watermark} />
        )}
      </section>

      {album.has_video_gallery && (
        <section id="films" className="mt-16 w-full px-2 text-center sm:px-4" aria-labelledby="films-heading">
          <h2 id="films-heading" className="mf-designed__heading">The Films</h2>
          <div className="mt-8">
            <Theme1FilmsGrid slug={slug} />
          </div>
        </section>
      )}

      <div className="mt-12 space-y-6 px-4 sm:px-6 pb-12">
        {album.allow_comments !== false && <CommentBox slug={slug} />}
        {album.allow_enquiries !== false && <EnquiryForm slug={slug} />}
        <GoogleReviewButton slug={slug} url={album.google_review_url} />
      </div>

      <footer className="mt-4 flex flex-col items-center gap-2 pb-8 text-center">
        <Logo className="h-20 w-auto opacity-90" transparent />
        <p className="text-xs" style={{ color: 'var(--muted)' }}>Captured with love</p>
      </footer>

      {showFilm && <FilmModal url={filmSrc} onClose={() => setShowFilm(false)} />}
    </div>
  );
}
