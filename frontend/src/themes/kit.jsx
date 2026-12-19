/**
 * Shared building blocks for album viewing Themes 2–6.
 *
 * Data loading, the full-screen viewer, downloads, favourites, comments,
 * enquiries and the Google review button are all reused from the existing
 * components, so every theme keeps the same features as Theme 1. Only the
 * arrangement and styling differ (see themes.css, scoped under .lt-N).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { albumService } from '../services/albumService';
import { useInfinitePhotos } from '../hooks/useInfinitePhotos';
import { useFavorites } from '../hooks/useFavorites';
import AlbumHeader from '../components/AlbumHeader';
import PhotoViewer from '../components/PhotoViewer';
import LazyImage from '../components/LazyImage';
import EmptyState from '../components/EmptyState';
import CommentBox from '../components/CommentBox';
import EnquiryForm from '../components/EnquiryForm';
import GoogleReviewButton from '../components/GoogleReviewButton';
import Logo from '../components/Logo';
import FilmModal from '../components/FilmModal';
import { parseFilm } from '../components/parseFilm';
import { focusOf } from '../components/coverFocus';
import FilmsList from '../components/FilmsList';
import { titleCase } from '../components/categoryIcon';
import { galleryHeading, heroEyebrow, formatEventDate } from '../components/albumCopy';
import './themes.css';

/* ------------------------------------------------------------------ hooks */

/** Adds classes to <body> while mounted (lets a theme recolour the page). */
export function useBodyClass(classes) {
  useEffect(() => {
    const list = classes.split(' ').filter(Boolean);
    document.body.classList.add(...list);
    return () => document.body.classList.remove(...list);
  }, [classes]);
}

export function useEvents(slug) {
  const [events, setEvents] = useState(null);
  useEffect(() => {
    albumService.events(slug).then(setEvents).catch(() => setEvents([]));
  }, [slug]);
  return events;
}

export function useEventData(slug, eventSlug) {
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    setData(null);
    setNotFound(false);
    albumService.event(slug, eventSlug).then(setData).catch(() => setNotFound(true));
  }, [slug, eventSlug]);
  return { data, notFound };
}

export function useFolderData(slug, eventSlug, folderSlug) {
  const [state, setState] = useState({ event: null, folder: null, notFound: false });
  useEffect(() => {
    setState({ event: null, folder: null, notFound: false });
    albumService
      .event(slug, eventSlug)
      .then((data) => {
        const folder = (data.event.folders || []).find((x) => x.slug === folderSlug);
        setState({ event: data.event, folder: folder || null, notFound: !folder });
      })
      .catch(() => setState({ event: null, folder: null, notFound: true }));
  }, [slug, eventSlug, folderSlug]);
  return state;
}

export function useVideos(slug) {
  const [videos, setVideos] = useState(null);
  useEffect(() => {
    albumService.videoGallery(slug).then(setVideos).catch(() => setVideos([]));
  }, [slug]);
  return videos;
}

/** Film source of an album/landing payload and whether it is playable. */
export function filmOf(album) {
  const src = album?.film_src || album?.film_url;
  return { filmSrc: src, hasFilm: !!parseFilm(src) };
}

/**
 * Writes the element's scroll offset (px from viewport centre) to the CSS
 * variable --py, for lightweight parallax. Disabled for reduced motion.
 */
export function useParallax() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const limit = window.innerHeight * 0.75; // keeps the image inside its slack
      const offset = Math.max(-limit, Math.min(limit, r.top + r.height / 2 - window.innerHeight / 2));
      el.style.setProperty('--py', `${Math.round(offset)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

/* ------------------------------------------------------------- utilities */

export const pad2 = (n) => String(n).padStart(2, '0');

/**
 * The album's top-level collection as uniform items: the Videos entry first
 * (when the album has a video gallery), then each event.
 */
export function collectionItems(slug, album, events) {
  const items = [];
  (events || []).forEach((ev) =>
    items.push({
      key: ev.id,
      to: `/album/${slug}/event/${ev.slug}`,
      name: titleCase(ev.name),
      cover: ev.cover_image_url,
      focus: focusOf(ev.cover_focus),
      meta: ev.photo_count ? `${ev.photo_count} Photos` : '',
    }),
  );
  return items;
}

/** First few distinct cover images, used by hero collages. */
export function coverPool(album, events, count = 4) {
  const pool = [album.cover_image_url, ...(events || []).map((e) => e.cover_image_url)].filter(Boolean);
  const unique = [...new Set(pool)];
  while (unique.length && unique.length < count) unique.push(unique[unique.length % unique.length]);
  return unique.slice(0, count);
}

/* ------------------------------------------------------------ components */

/** Page frame for a themed album page: theme scope class, header, footer. */
export function Shell({ n, slug, album, back, footer = false, children }) {
  useBodyClass(`lt-body lt-body-${n}`);
  return (
    <div className={`lt lt-${n} min-h-screen pb-16`}>
      <AlbumHeader slug={slug} album={album} back={back} />
      {children}
      {footer && <StudioFooter />}
    </div>
  );
}

/** Frame for a themed cover/login page (no sticky header, like Theme 1). */
export function LoginShell({ n, children }) {
  useBodyClass(`lt-body lt-body-${n}`);
  return <div className={`lt lt-${n} lt-login relative min-h-screen overflow-hidden`}>{children}</div>;
}

export function StudioFooter() {
  return (
    <footer className="lt-footer mx-auto mt-12 flex max-w-6xl flex-col items-center gap-2 px-4 pb-4 text-center">
      <Logo className="lt-footer-logo h-20 w-auto opacity-90" transparent />
      <p className="text-xs" style={{ color: 'var(--muted)' }}>Captured with love</p>
    </footer>
  );
}

/** Comments, enquiry form and Google review: same rules as Theme 1. */
export function Engagement({ slug, album }) {
  return (
    <div className="lt-engage mt-16 space-y-6 px-4 sm:px-6">
      {album.allow_comments !== false && <CommentBox slug={slug} />}
      {album.allow_enquiries !== false && <EnquiryForm slug={slug} />}
      <GoogleReviewButton slug={slug} url={album.google_review_url} />
    </div>
  );
}

export function SyncNotice({ album }) {
  const syncing = album.sync_status === 'syncing' || album.sync_status === 'pending';
  if (!syncing) return null;
  return (
    <div className="themed-surface mx-auto mb-8 max-w-3xl p-5 text-center">
      <p className="font-heading text-lg">Your album is being prepared…</p>
      <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{album.sync_message}</p>
    </div>
  );
}

/** Shared login form; each theme positions and styles it. */
export function PasswordForm({ login, className = '', buttonLabel = 'View Album' }) {
  const { password, setPassword, error, submitting, onSubmit } = login;
  return (
    <form onSubmit={onSubmit} className={`lt-pass w-full max-w-xs ${className}`}>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Enter Album Password"
        autoFocus
        aria-label="Album password"
        className="lt-pass-input w-full px-5 py-3.5 text-center focus:outline-none"
      />
      {error && <p className="lt-pass-error mt-3 text-sm">{error}</p>}
      <button type="submit" disabled={submitting || !password} className="lt-btn mt-4 w-full disabled:opacity-50">
        {submitting ? 'Opening…' : buttonLabel} <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}

/** "Watch the film" button + modal. */
export function FilmButton({ album, label = 'Watch the Film', className = '' }) {
  const { filmSrc, hasFilm } = filmOf(album);
  const [open, setOpen] = useState(false);
  if (!hasFilm) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          const films = document.getElementById('films');
          if (films) films.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else setOpen(true);
        }}
        className={`lt-film-btn ${className}`}
      >
        <span className="lt-film-ic" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M3 1.5v9l7.5-4.5z" /></svg></span>
        <span>{label}</span>
      </button>
      {open && <FilmModal url={filmSrc} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Smooth-scroll to the album collection. */
export function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** "01 / 08" pager with round prev/next buttons. */
export function Pager({ page, pages, onPrev, onNext, vertical = false, className = '' }) {
  if (pages <= 1) return null;
  return (
    <div className={`lt-pager ${vertical ? 'is-vertical' : ''} ${className}`} role="navigation" aria-label="Photo pages">
      <button type="button" onClick={onPrev} disabled={page <= 1} aria-label="Previous page" className="lt-pager-btn">
        {vertical ? '↑' : '‹'}
      </button>
      <span className="lt-pager-count">
        <b>{pad2(page)}</b>
        <i aria-hidden="true">{vertical ? '' : '/'}</i>
        <span>{pad2(pages)}</span>
      </span>
      <button type="button" onClick={onNext} disabled={page >= pages} aria-label="Next page" className="lt-pager-btn">
        {vertical ? '↓' : '›'}
      </button>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

/**
 * One photo tile: opens the viewer, shows the favourite heart and (when the
 * album allows it) a download button, like the Theme 1 grid.
 */
export function PhotoTile({ photo, onOpen, slug, allowDownload, favorite, className = '', imgClass = '', aspectRatio, hq = true }) {
  const [busy, setBusy] = useState(false);
  const download = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      setBusy(true);
      await albumService.downloadPhoto(slug, photo.id, photo.file_name);
    } catch (err) {
      window.alert(err.message || 'Download failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`lt-tile group relative ${className}`}>
      <LazyImage
        src={(hq && photo.preview_url) || photo.thumbnail_url}
        alt={photo.file_name}
        aspectRatio={aspectRatio}
        className={`h-full w-full ${imgClass}`}
        onClick={onOpen}
      />
      {favorite && <span className="pointer-events-none absolute left-2 top-2 z-10 text-sm drop-shadow">❤</span>}
      {allowDownload && (
        <button
          type="button"
          aria-label={`Download ${photo.file_name}`}
          title="Download photo"
          disabled={busy}
          onClick={download}
          className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus:opacity-100 max-[1024px]:opacity-100"
        >
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <DownloadIcon />}
        </button>
      )}
    </div>
  );
}

/**
 * Paginated photo layout. Photos are fetched in batches (infinite hook) and
 * shown `pageSize` at a time; the viewer can still move through every photo.
 *
 * `render({ items, tile })` draws one page; `tile(photo, i, props)` returns a
 * ready PhotoTile for the i-th photo on the page.
 */
export function PagedPhotos({ slug, album, filters, pageSize, render, vertical = false, pagerClass = '', skeleton }) {
  const batch = Math.max(pageSize * 4, 24);
  const { photos, loading, loadMore, hasMore, total, error } = useInfinitePhotos(slug, filters, batch);
  const { isFavorite, toggle } = useFavorites(slug);
  const [page, setPage] = useState(1);
  const [viewerIndex, setViewerIndex] = useState(null);
  const topRef = useRef(null);

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const needed = Math.min(start + pageSize, total);

  // Fetch more batches until the current page is fully loaded.
  useEffect(() => {
    if (!loading && hasMore && photos.length < needed) loadMore();
  }, [loading, hasMore, photos.length, needed, loadMore]);

  const items = useMemo(() => photos.slice(start, start + pageSize), [photos, start, pageSize]);

  const go = useCallback(
    (next) => {
      setPage(Math.min(Math.max(1, next), pages));
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [pages],
  );

  const closeViewer = () => {
    // Land on the page of the last photo viewed.
    if (viewerIndex !== null) setPage(Math.floor(viewerIndex / pageSize) + 1);
    setViewerIndex(null);
  };

  if (error) return <EmptyState icon="⚠" title="Couldn't load photos" message="Please try again in a moment." />;
  if (!loading && total === 0 && photos.length === 0) {
    return <EmptyState icon="📷" title="No photos available yet." message="This selection doesn't have any photos yet." />;
  }

  const ready = items.length > 0 && (items.length === pageSize || photos.length >= needed);

  const tile = (p, i, props = {}) => (
    <PhotoTile
      key={p.id}
      photo={p}
      slug={slug}
      allowDownload={album?.allow_download}
      favorite={isFavorite?.(p.id)}
      onOpen={() => setViewerIndex(start + i)}
      {...props}
    />
  );

  return (
    <div ref={topRef} className={`lt-paged ${vertical ? 'has-vertical-pager' : ''}`} style={{ scrollMarginTop: '8rem' }}>
      <p className="lt-count lt-pad mb-4 text-xs uppercase tracking-[0.3em]" style={{ color: 'var(--muted)' }}>{total} Photos</p>
      <div className="lt-paged-body">
        {vertical && (
          <Pager vertical page={page} pages={pages} onPrev={() => go(page - 1)} onNext={() => go(page + 1)} className={`lt-only-lg ${pagerClass}`} />
        )}
        <div key={page} className="lt-page min-w-0 flex-1 animate-fadeIn">
          {ready
            ? render({ items, tile, page, pages, prev: () => go(page - 1), next: () => go(page + 1) })
            : skeleton || <div className="skeleton h-[60vh] w-full" />}
        </div>
      </div>
      <Pager
        page={page}
        pages={pages}
        onPrev={() => go(page - 1)}
        onNext={() => go(page + 1)}
        className={`mt-6 ${vertical ? 'lt-hide-lg' : ''} ${pagerClass}`}
      />

      {viewerIndex !== null && photos[viewerIndex] && (
        <PhotoViewer
          slug={slug}
          photos={photos}
          index={viewerIndex}
          total={total}
          onClose={closeViewer}
          onNavigate={setViewerIndex}
          onLoadMore={loadMore}
          allowDownload={album?.allow_download}
          isFavorite={isFavorite}
          onToggleFavorite={toggle}
        />
      )}
    </div>
  );
}

/**
 * "The Films" section on the album home, separate from the photo gallery.
 * Links to the Films page, which lists uploaded Drive videos and YouTube links.
 */
export function FilmsSection({ slug, album }) {
  if (!album?.has_video_gallery) return null;
  return (
    <section id="films" className="lt-films mt-16 w-full px-2 text-center sm:px-4" aria-labelledby="films-heading">
      <p className="lt-eyebrow">Watch</p>
      <h2 id="films-heading" className="font-heading mt-2 text-4xl sm:text-5xl">The Films</h2>
      <p className="mt-3 text-xs uppercase tracking-[0.3em]" style={{ color: 'var(--muted)' }}>Films · Clips · Moments</p>
      <div className="mt-8">
        <FilmsList slug={slug} />
      </div>
    </section>
  );
}

/** Shared video grid + player used by every theme's Videos page. */
export function VideoGrid({ slug, tileClass = '' }) {
  const videos = useVideos(slug);
  const [openSrc, setOpenSrc] = useState(null);
  if (videos === null) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton aspect-video w-full" />)}
      </div>
    );
  }
  if (videos.length === 0) {
    return <EmptyState icon="🎬" title="No videos yet." message="Videos will appear here once they're added." />;
  }
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setOpenSrc(v.src)}
            className={`video-tile group relative block aspect-video w-full overflow-hidden text-left ${tileClass}`}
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

/** Cover image with a graceful dark fallback when an item has no cover. */
export function Cover({ src, alt = '', className = '', aspectRatio, eager = false, objectPosition }) {
  if (!src) return <div className={`lt-cover-empty ${className}`} style={aspectRatio ? { aspectRatio } : undefined} aria-hidden="true" />;
  return <LazyImage src={src} alt={alt} className={className} aspectRatio={aspectRatio} eager={eager} objectPosition={objectPosition} />;
}

/** Folder list as links, rendered by a theme-specific card. */
export function folderLinks(slug, eventSlug, folders) {
  return (folders || []).map((f) => ({
    key: f.id,
    to: `/album/${slug}/event/${eventSlug}/folder/${f.slug}`,
    name: f.name,
    cover: f.cover_image_url,
    meta: `${f.photo_count} Photos`,
  }));
}

export function NotFound({ n, slug, album, back, title }) {
  return (
    <Shell n={n} slug={slug} album={album} back={back}>
      <EmptyState icon="🔍" title={title} />
    </Shell>
  );
}

/** Section heading used on every themed page (styled per theme). */
export function PageHead({ eyebrow, title, sub, children, className = '' }) {
  return (
    <div className={`lt-head lt-pad animate-fadeIn ${className}`}>
      {eyebrow && <p className="lt-eyebrow">{eyebrow}</p>}
      <h1 className="lt-head-title font-heading">{title}</h1>
      <span className="lt-head-rule" aria-hidden="true" />
      {sub && <p className="lt-head-sub">{sub}</p>}
      {children}
    </div>
  );
}

function GridSkeleton({ count = 6, aspect = '4 / 5' }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton w-full" style={{ aspectRatio: aspect }} />
      ))}
    </div>
  );
}

/**
 * Builds the five album pages for a theme from its parts, so every theme
 * gets the same data flow and features while only the design differs:
 *
 *  - Login({ landing, login })           cover + password screen
 *  - Hero({ album, events, slug })       top of the album home page
 *  - Collection({ items, slug, album })  events/videos list on the home page
 *  - Folders({ items })                  folder list on an event page
 *  - renderPage({ items, tile })         one page of photos
 *  - pageSize, verticalPager             pagination settings
 */
export function createThemePages({ n, Login, Hero, Collection, Folders, renderPage, pageSize, verticalPager = false, collectionEyebrow = 'Explore the collection', skeletonAspect, SharedGallery }) {
  function Gallery({ slug, album, filters }) {
    // Themes that opt in use the shared Gallery (view switcher: Auto, Masonry, Grid, Film, Story, Slides).
    if (SharedGallery) return <SharedGallery key={JSON.stringify(filters)} slug={slug} album={album} filters={filters} />;
    return (
      <PagedPhotos
        key={JSON.stringify(filters)}
        slug={slug}
        album={album}
        filters={filters}
        pageSize={pageSize}
        vertical={verticalPager}
        render={renderPage}
        skeleton={<GridSkeleton count={pageSize > 6 ? 6 : pageSize} aspect={skeletonAspect} />}
      />
    );
  }

  function Home({ album, slug }) {
    const events = useEvents(slug);
    const items = events ? collectionItems(slug, album, events) : null;
    return (
      <Shell n={n} slug={slug} album={album} footer>
        <Hero album={album} events={events} slug={slug} />
        <main id="collection" className="lt-collection w-full pt-16" style={{ scrollMarginTop: '5rem' }}>
          <PageHead eyebrow={collectionEyebrow} title={galleryHeading(album)} sub={album.description} className="mb-10" />
          <SyncNotice album={album} />
          {items === null ? (
            <GridSkeleton aspect={skeletonAspect} />
          ) : items.length === 0 ? (
            <EmptyState icon="📸" title="No photos available yet." message="Your album is being prepared. Please check back soon." />
          ) : (
            <Collection items={items} slug={slug} album={album} />
          )}
        </main>
        <FilmsSection slug={slug} album={album} />
        <Engagement slug={slug} album={album} />
      </Shell>
    );
  }

  function Event({ album, slug, eventSlug }) {
    const { data, notFound } = useEventData(slug, eventSlug);
    const back = `/album/${slug}`;
    if (notFound) return <NotFound n={n} slug={slug} album={album} back={back} title="Event not found" />;
    const event = data?.event;
    const folders = folderLinks(slug, eventSlug, event?.folders);
    return (
      <Shell n={n} slug={slug} album={album} back={back}>
        <main className="w-full pt-10">
          {!data ? (
            <>
              <div className="skeleton mx-auto mb-8 h-10 w-56" />
              <GridSkeleton aspect={skeletonAspect} />
            </>
          ) : (
            <>
              <PageHead
                eyebrow={album?.category}
                title={titleCase(event.name)}
                sub={`${event.photo_count} Photos${data.folder_count > 0 ? ` · ${data.folder_count} Folders` : ''}`}
                className="mb-10"
              />
              {folders.length > 0 && (
                <div className="mb-14">
                  <Folders items={folders} />
                </div>
              )}
              {data.has_direct_photos && (
                <Gallery slug={slug} album={album} filters={{ event_id: event.id, direct_only: true }} />
              )}
              {folders.length === 0 && !data.has_direct_photos && (
                <EmptyState icon="📷" title="This event doesn't have any photos yet." />
              )}
            </>
          )}
        </main>
      </Shell>
    );
  }

  function Folder({ album, slug, eventSlug, folderSlug }) {
    const { event, folder, notFound } = useFolderData(slug, eventSlug, folderSlug);
    const back = `/album/${slug}/event/${eventSlug}`;
    if (notFound) return <NotFound n={n} slug={slug} album={album} back={back} title="Folder not found" />;
    return (
      <Shell n={n} slug={slug} album={album} back={back}>
        <main className="w-full pt-10">
          <PageHead
            eyebrow={[album?.category, event && titleCase(event.name)].filter(Boolean).join(' · ')}
            title={folder?.name || 'Photos'}
            className="mb-10"
          />
          {folder ? <Gallery slug={slug} album={album} filters={{ folder_id: folder.id }} /> : <GridSkeleton aspect={skeletonAspect} />}
        </main>
      </Shell>
    );
  }

  function Videos({ album, slug }) {
    return (
      <Shell n={n} slug={slug} album={album} back={`/album/${slug}`}>
        <main className="w-full pt-10">
          <PageHead eyebrow="Watch" title="The Films" className="mb-10" />
          <VideoGrid slug={slug} />
        </main>
      </Shell>
    );
  }

  return { Login, Home, Event, Folder, Videos };
}

export { Link, LazyImage, EmptyState, titleCase, heroEyebrow, formatEventDate };
