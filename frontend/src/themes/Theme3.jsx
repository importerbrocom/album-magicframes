/**
 * Theme 3 — Creative Masonry.
 * Fanned stack of photos beside a script title, masonry collection cards and
 * mosaic photo pages with a vertical "01 / 08" pager.
 */
import SocialLinks from '../components/SocialLinks';
import Logo from '../components/Logo';
import HeroFilm from '../components/HeroFilm';
import SharedGallery from '../components/Gallery';
import {
  createThemePages, Cover, FilmButton, Link, LoginShell, PasswordForm, coverPool, scrollToId,
  heroEyebrow, formatEventDate, filmOf,
} from './kit';

function Fan({ images }) {
  return (
    <div className="t3-fan" aria-hidden="true">
      {images.map((src, i) => (
        <div key={i} className={`t3-fan-card t3-fan-${i}`}>
          <Cover src={src} className="h-full w-full" eager />
        </div>
      ))}
    </div>
  );
}

function Flourish() {
  return (
    <svg className="t3-flourish" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
      <path d="M60 110 C60 80 58 55 62 20" />
      <path d="M61 70 C45 62 36 50 34 36 C48 40 58 52 61 70Z" />
      <path d="M61 55 C76 48 84 36 86 22 C72 26 63 38 61 55Z" />
      <path d="M60 88 C46 84 38 76 34 66 C48 66 56 74 60 88Z" />
      <path d="M61 40 C70 34 74 26 74 16 C66 20 62 28 61 40Z" />
    </svg>
  );
}

function Copy({ album, children }) {
  const date = formatEventDate(album.event_date);
  return (
    <div className="t3-copy">
      <Flourish />
      <p className="lt-eyebrow">{heroEyebrow(album)}</p>
      <h1 className="t3-title font-script">{album.client_name}</h1>
      {album.title && <p className="t3-sub">{album.title}</p>}
      {album.tagline && <p className="t3-tagline">“{album.tagline}”</p>}
      {date && <p className="t3-date">{date}</p>}
      {children}
    </div>
  );
}

function Login({ landing, login }) {
  const img = landing.cover_image_url;
  return (
    <LoginShell n={3}>
      <Logo className="t3-login-logo h-16 w-auto sm:h-20" transparent />
      <div className="t3-hero">
        <Fan images={[img, img, img]} />
        <Copy album={landing}>
          <PasswordForm login={login} className="mt-8" />
          <FilmButton album={landing} className="mt-5" />
          <SocialLinks links={landing.social_links} className="mt-8" />
        </Copy>
      </div>
    </LoginShell>
  );
}

function Hero({ album, events }) {
  const { filmSrc, hasFilm } = filmOf(album);
  const browse = (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <button type="button" className="lt-btn" onClick={() => scrollToId('collection')}>
        View Album <span aria-hidden="true">→</span>
      </button>
      <FilmButton album={album} />
    </div>
  );

  // Album with a film: video on the left (autoplays), writing on the right
  // with the photo collage underneath it.
  if (hasFilm) {
    return (
      <section className="t3-hero t3-hero-film">
        <div className="t3-video">
          <HeroFilm url={filmSrc} poster={album.cover_image_url} />
        </div>
        <div className="t3-side">
          <div className="t3-under">
            <Fan images={coverPool(album, events, 4)} />
          </div>
          <Copy album={album}>{browse}</Copy>
        </div>
      </section>
    );
  }

  // No film: the original layout (photo collage left, writing right).
  return (
    <section className="t3-hero">
      <Fan images={coverPool(album, events, 4)} />
      <Copy album={album}>{browse}</Copy>
    </section>
  );
}

const ASPECTS = ['3 / 4', '1 / 1', '4 / 5', '3 / 2', '2 / 3', '4 / 3'];

function Tile({ item, index, aspect }) {
  return (
    <Link to={item.to} className="t3-tile group mb-4 block break-inside-avoid animate-fadeUp opacity-0" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="relative overflow-hidden">
        <Cover src={item.cover} alt={item.name} aspectRatio={aspect} className="w-full" objectPosition={item.focus} />
        <div className="t3-tile-shade" />
        {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
        <div className="t3-tile-copy">
          <h3 className="font-script">{item.name}</h3>
          {item.meta && <p>{item.meta}</p>}
        </div>
      </div>
    </Link>
  );
}

function Collection({ items }) {
  return (
    <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
      {items.map((it, i) => <Tile key={it.key} item={it} index={i} aspect={ASPECTS[i % ASPECTS.length]} />)}
    </div>
  );
}

function Folders({ items }) {
  return (
    <div className="columns-2 gap-4 lg:columns-4">
      {items.map((it, i) => <Tile key={it.key} item={it} index={i} aspect={ASPECTS[(i + 2) % ASPECTS.length]} />)}
    </div>
  );
}

// Mosaic spans for a 4-column grid (9 photos fill a 4×4 block).
const SPANS = ['t3-a', 't3-b', '', '', 't3-w', '', '', 't3-b', 't3-w'];

function renderPage({ items, tile }) {
  return <div className="t3-mosaic">{items.map((p, i) => tile(p, i, { className: SPANS[i % SPANS.length] }))}</div>;
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 3, Login, Hero, Collection, Folders, renderPage, pageSize: 9, verticalPager: true,
  collectionEyebrow: 'Our Special Moments', skeletonAspect: '3 / 4', SharedGallery,
});
export { Login };
