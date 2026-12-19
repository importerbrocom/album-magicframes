/**
 * Theme 2 — Pure White.
 * Clean white pages with dark type. A split cover (title + image), a grid of
 * event cards with captions underneath, and an even photo grid.
 */
import SocialLinks from '../components/SocialLinks';
import SharedGallery from '../components/Gallery';
import { Slider } from './ShowcaseLogin';
import Logo from '../components/Logo';
import TeaserActions from '../components/TeaserActions';
import { parseFilm } from '../components/parseFilm';
import {
  createThemePages, Cover, FilmButton, Link, LoginShell, PasswordForm, scrollToId,
  heroEyebrow, formatEventDate, filmOf,
} from './kit';

// Background behind the text. The album teaser plays silently and loops:
//  - uploaded or Drive video files use a muted <video>;
//  - YouTube and Vimeo use their background embed (muted, looping, no controls);
//  - anything else falls back to the album cover image.
function teaserBackground(album) {
  const { filmSrc } = filmOf(album);
  const film = parseFilm(filmSrc);
  if (film?.kind === 'video') return { type: 'video', src: film.src };
  const yt = film?.src?.match(/youtube-nocookie\.com\/embed\/([\w-]{11})/);
  if (yt) {
    const id = yt[1];
    return {
      type: 'iframe',
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1`,
    };
  }
  const vm = film?.src?.match(/player\.vimeo\.com\/video\/(\d+)/);
  if (vm) {
    return { type: 'iframe', src: `https://player.vimeo.com/video/${vm[1]}?background=1&autoplay=1&muted=1&loop=1` };
  }
  if (album.cover_image_url) return { type: 'image', src: album.cover_image_url };
  return null;
}

function Copy({ album, children }) {
  const date = formatEventDate(album.event_date);
  const bg = teaserBackground(album);
  return (
    <div className={`t2-copy ${bg ? 'has-bg' : ''}`}>
      {bg && (
        <div className="t2-copy-bg" aria-hidden="true">
          {bg.type === 'iframe' ? (
            <iframe
              src={bg.src}
              title=""
              tabIndex={-1}
              aria-hidden="true"
              allow="autoplay; encrypted-media"
              frameBorder="0"
            />
          ) : bg.type === 'video' ? (
            <video
              src={bg.src}
              autoPlay
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              ref={(v) => { if (v) v.muted = true; }}
            />
          ) : (
            <img src={bg.src} alt="" />
          )}
        </div>
      )}
      <p className="lt-eyebrow">{heroEyebrow(album)}</p>
      <h1 className="t2-title">{album.client_name}</h1>
      <span className="t2-rule" aria-hidden="true" />
      {album.title && <p className="t2-sub">{album.title}</p>}
      {album.tagline && <p className="t2-tagline">“{album.tagline}”</p>}
      {date && <p className="t2-date">{date}</p>}
      {children}
    </div>
  );
}

// `media` is the right-hand panel; the login page passes none and shows text only.
function Split({ album, children, media }) {
  const hasBg = !!teaserBackground(album);
  return (
    <div className={`t2-split ${media ? '' : 'is-text'} ${hasBg ? 'has-bg' : ''}`}>
      <Copy album={album}>{children}</Copy>
      {media}
    </div>
  );
}

function Login({ landing, login }) {
  return (
    <LoginShell n={2}>
      <Logo className="t2-login-logo h-14 w-auto" transparent />
      <Split album={landing}>
        <PasswordForm login={login} className="mt-8" />
        <FilmButton album={landing} className="mt-5" />
        <SocialLinks links={landing.social_links} className="mt-7" />
      </Split>
    </LoginShell>
  );
}

function Hero({ album, events }) {
  // One photo at a time, sliding through the album and event covers.
  const slides = [album.cover_image_url, ...(events || []).map((e) => e.cover_image_url)]
    .filter(Boolean)
    .filter((src, i, all) => all.indexOf(src) === i)
    .map((src, i) => ({ id: `s${i}`, preview_url: src }));
  return (
    <section className="t2-hero">
      <Split album={album} media={<div className="t2-frame"><Slider slides={slides} /></div>}>
        <div className="mt-8">
          <TeaserActions
            onView={() => scrollToId('collection')}
            onWatch={album.has_video_gallery || filmOf(album).hasFilm ? () => (document.getElementById('films') ? scrollToId('films') : null) : undefined}
          />
        </div>
      </Split>
    </section>
  );
}

function Card({ item, index }) {
  return (
    <Link to={item.to} className="t2-card group block animate-fadeIn opacity-0" style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
      <div className="relative overflow-hidden">
        <Cover src={item.cover} alt={item.name} aspectRatio="4 / 3" className="w-full" objectPosition={item.focus} />
        {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
      </div>
      <div className="t2-card-meta">
        <h3>{item.name}</h3>
        {item.meta && <p>{item.meta}</p>}
      </div>
    </Link>
  );
}

function Collection({ items }) {
  return <div className="t2-grid">{items.map((it, i) => <Card key={it.key} item={it} index={i} />)}</div>;
}

function Folders({ items }) {
  return <div className="t2-grid">{items.map((it, i) => <Card key={it.key} item={it} index={i} />)}</div>;
}

function renderPage({ items, tile }) {
  return <div className="t2-photos">{items.map((p, i) => tile(p, i, { className: 't2-photo' }))}</div>;
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 2, Login, Hero, Collection, Folders, renderPage, pageSize: 12,
  collectionEyebrow: 'Explore the collection', skeletonAspect: '4 / 3',
  SharedGallery,
});
export { Login };
