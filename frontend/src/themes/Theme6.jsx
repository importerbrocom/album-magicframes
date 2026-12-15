/**
 * Theme 6 — Elegant Magazine.
 * Editorial cover with oversized gold serif typography beside a monochrome
 * portrait, numbered feature stories and magazine-style photo grids.
 */
import SocialLinks from '../components/SocialLinks';
import Logo from '../components/Logo';
import {
  createThemePages, Cover, FilmButton, Link, LoginShell, PasswordForm, pad2, scrollToId,
  heroEyebrow, formatEventDate,
} from './kit';

function Masthead({ album, children }) {
  const date = formatEventDate(album.event_date);
  const words = String(album.client_name || '').split(/\s+/).filter(Boolean);
  return (
    <div className="t6-cover">
      <div className="t6-portrait">
        <Cover src={album.cover_image_url} className="h-full w-full" eager />
        <span className="t6-issue">Vol. 01{date ? ` · ${date}` : ''}</span>
      </div>
      <div className="t6-copy">
        <p className="lt-eyebrow">{heroEyebrow(album)}</p>
        <h1 className="t6-title">
          {words.map((w, i) => <span key={i}>{w}</span>)}
        </h1>
        <span className="t6-bar" aria-hidden="true" />
        {album.title && <p className="t6-sub">{album.title}</p>}
        {album.tagline && <p className="t6-tagline">“{album.tagline}”</p>}
        {children}
      </div>
    </div>
  );
}

function Login({ landing, login }) {
  return (
    <LoginShell n={6}>
      <Logo className="t6-login-logo h-16 w-auto sm:h-20" transparent />
      <Masthead album={landing}>
        <PasswordForm login={login} className="mt-8" />
        <FilmButton album={landing} className="mt-5" />
        <SocialLinks links={landing.social_links} className="mt-8" />
      </Masthead>
    </LoginShell>
  );
}

function Hero({ album }) {
  return (
    <section className="t6-hero">
      <Masthead album={album}>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" className="lt-btn" onClick={() => scrollToId('collection')}>
            View Album <span aria-hidden="true">→</span>
          </button>
          <FilmButton album={album} />
        </div>
      </Masthead>
    </section>
  );
}

function Story({ item, index, feature = false, aspect = '4 / 5' }) {
  return (
    <Link
      to={item.to}
      className={`t6-story group animate-fadeUp opacity-0 ${feature ? 'is-feature' : ''}`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="t6-story-img relative overflow-hidden">
        <Cover src={item.cover} alt={item.name} aspectRatio={feature ? '4 / 3' : aspect} className="w-full" />
        {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
      </div>
      <div className="t6-story-copy">
        <span className="t6-no">No. {pad2(index + 1)}</span>
        <h3>{item.name}</h3>
        {item.meta && <p>{item.meta}</p>}
        <span className="t6-read">View the story <b>→</b></span>
      </div>
    </Link>
  );
}

function Collection({ items }) {
  const [first, ...rest] = items;
  return (
    <div className="space-y-12">
      <Story item={first} index={0} feature />
      {rest.length > 0 && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((it, i) => <Story key={it.key} item={it} index={i + 1} />)}
        </div>
      )}
    </div>
  );
}

function Folders({ items }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-3">
      {items.map((it, i) => <Story key={it.key} item={it} index={i} aspect="1 / 1" />)}
    </div>
  );
}

// Magazine grid: 7 photos over a 3×3 block (tall centre, wide bottom).
const SPANS = ['', 't6-tall', '', '', '', 't6-wide', ''];

function renderPage({ items, tile }) {
  return <div className="t6-grid">{items.map((p, i) => tile(p, i, { className: SPANS[i % SPANS.length] }))}</div>;
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 6, Login, Hero, Collection, Folders, renderPage, pageSize: 7,
  collectionEyebrow: 'Captured Emotions', skeletonAspect: '4 / 5',
});
export { Login };
