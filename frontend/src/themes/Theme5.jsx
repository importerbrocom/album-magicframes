/**
 * Theme 5 — Luxe Parallax.
 * Full-bleed parallax hero with glowing bokeh, parallax collection bands and a
 * tall-photo carousel with side arrows.
 */
import SocialLinks from '../components/SocialLinks';
import Logo from '../components/Logo';
import HeroFilm from '../components/HeroFilm';
import {
  createThemePages, Cover, FilmButton, Link, LoginShell, PasswordForm, scrollToId, useParallax,
  heroEyebrow, formatEventDate, filmOf,
} from './kit';

function Bokeh() {
  return (
    <div className="t5-bokeh" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => <i key={i} />)}
    </div>
  );
}

function Stage({ album, children, tall = true, video = false }) {
  const ref = useParallax();
  const date = formatEventDate(album.event_date);
  const { filmSrc, hasFilm } = filmOf(album);
  // Album home: the header film autoplays (same player as Theme 1). Login keeps the photo.
  const useVideo = video && hasFilm;
  return (
    <section ref={ref} className={`t5-stage ${tall ? 'is-tall' : ''}`}>
      <div className="t5-stage-img">
        {useVideo ? (
          <HeroFilm url={filmSrc} poster={album.cover_image_url} />
        ) : (
          <Cover src={album.cover_image_url} className="h-full w-full" eager />
        )}
      </div>
      <div className="t5-stage-shade" />
      <Bokeh />
      <div className="t5-stage-copy">
        <p className="lt-eyebrow">{heroEyebrow(album)}</p>
        <h1 className="t5-title font-script">{album.client_name}</h1>
        {album.title && <p className="t5-sub">{album.title}</p>}
        {album.tagline && <p className="t5-tagline">“{album.tagline}”</p>}
        {date && <p className="t5-date">{date}</p>}
        {children}
      </div>
      <span className="t5-scroll" aria-hidden="true">Scroll <b>↓</b></span>
    </section>
  );
}

function Login({ landing, login }) {
  return (
    <LoginShell n={5}>
      <Logo className="t5-login-logo h-16 w-auto sm:h-20" transparent />
      <Stage album={landing}>
        <PasswordForm login={login} className="mt-8" />
        <FilmButton album={landing} label="Watch Video" className="mt-5" />
        <SocialLinks links={landing.social_links} variant="light" className="mt-8" />
      </Stage>
    </LoginShell>
  );
}

function Hero({ album }) {
  return (
    <Stage album={album} video>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <FilmButton album={album} label="Watch Video" />
        <button type="button" className="lt-btn" onClick={() => scrollToId('collection')}>
          View Album <span aria-hidden="true">→</span>
        </button>
      </div>
    </Stage>
  );
}

function Band({ item, index }) {
  const ref = useParallax();
  return (
    <Link ref={ref} to={item.to} className="t5-band group block animate-fadeUp opacity-0" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="t5-band-img">
        <Cover src={item.cover} alt={item.name} className="h-full w-full" />
      </div>
      <div className="t5-band-shade" />
      {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
      <div className="t5-band-copy">
        <h3 className="font-script">{item.name}</h3>
        {item.meta && <p>{item.meta}</p>}
        <span className="t5-band-cta">View <b>→</b></span>
      </div>
    </Link>
  );
}

function Collection({ items }) {
  return <div className="space-y-5">{items.map((it, i) => <Band key={it.key} item={it} index={i} />)}</div>;
}

function Folders({ items }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((it, i) => (
        <Link key={it.key} to={it.to} className="t5-tall group block animate-fadeUp opacity-0" style={{ animationDelay: `${i * 60}ms` }}>
          <Cover src={it.cover} alt={it.name} aspectRatio="3 / 4.4" className="w-full" />
          <div className="t5-tall-copy">
            <h3 className="font-script">{it.name}</h3>
            <p>{it.meta}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

// Carousel page: four tall photos between round side arrows.
function renderPage({ items, tile, page, pages, prev, next }) {
  return (
    <div className="t5-carousel">
      <button type="button" className="t5-side t5-side-l" onClick={prev} disabled={page <= 1} aria-label="Previous page">‹</button>
      <div className="t5-track">{items.map((p, i) => tile(p, i, { className: 't5-slide' }))}</div>
      <button type="button" className="t5-side t5-side-r" onClick={next} disabled={page >= pages} aria-label="Next page">›</button>
    </div>
  );
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 5, Login, Hero, Collection, Folders, renderPage, pageSize: 4,
  collectionEyebrow: 'Our Love Story', skeletonAspect: '3 / 4.4',
});
export { Login };
