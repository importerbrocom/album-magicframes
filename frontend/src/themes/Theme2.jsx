/**
 * Theme 2 — Modern Minimal.
 * Split hero with a monochrome portrait and vertical caption, clean numbered
 * cards, and photo pages of one feature photo beside a 2×2 grid.
 */
import SocialLinks from '../components/SocialLinks';
import Logo from '../components/Logo';
import {
  createThemePages, Cover, FilmButton, Link, LoginShell, PasswordForm, pad2, scrollToId,
  heroEyebrow, formatEventDate,
} from './kit';

function HeroCopy({ album, children }) {
  const date = formatEventDate(album.event_date);
  return (
    <div className="t2-copy">
      <p className="lt-eyebrow">{heroEyebrow(album)}</p>
      <h1 className="t2-title font-heading">{album.client_name}</h1>
      {album.title && <p className="t2-sub font-heading">{album.title}</p>}
      <span className="t2-rule" aria-hidden="true" />
      {album.tagline && <p className="t2-tagline">“{album.tagline}”</p>}
      {date && <p className="t2-date">{date}</p>}
      {children}
    </div>
  );
}

function Media({ album }) {
  return (
    <div className="t2-media">
      <Cover src={album.cover_image_url} className="h-full w-full" eager />
      <span className="t2-vertical" aria-hidden="true">{album.category || album.title || 'Our Story'}</span>
      <span className="t2-frame" aria-hidden="true" />
    </div>
  );
}

function Login({ landing, login }) {
  return (
    <LoginShell n={2}>
      <div className="t2-split">
        <Media album={landing} />
        <HeroCopy album={landing}>
          <PasswordForm login={login} className="mt-8" />
          <FilmButton album={landing} className="mt-5" />
          <SocialLinks links={landing.social_links} className="mt-8" />
        </HeroCopy>
        <Logo className="t2-login-logo h-16 w-auto sm:h-20" transparent />
      </div>
    </LoginShell>
  );
}

function Hero({ album }) {
  return (
    <section className="t2-split t2-hero">
      <Media album={album} />
      <HeroCopy album={album}>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" className="lt-btn" onClick={() => scrollToId('collection')}>
            View Album <span aria-hidden="true">→</span>
          </button>
          <FilmButton album={album} />
        </div>
      </HeroCopy>
    </section>
  );
}

function Card({ item, index, aspect = '4 / 5' }) {
  return (
    <Link to={item.to} className="t2-card group block animate-fadeUp opacity-0" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="t2-card-img">
        <Cover src={item.cover} alt={item.name} aspectRatio={aspect} className="w-full" />
        {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
      </div>
      <div className="t2-card-meta">
        <span className="t2-num">{pad2(index + 1)}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading truncate">{item.name}</h3>
          {item.meta && <p>{item.meta}</p>}
        </div>
        <span className="t2-arrow" aria-hidden="true">→</span>
      </div>
    </Link>
  );
}

function Collection({ items }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it, i) => <Card key={it.key} item={it} index={i} />)}
    </div>
  );
}

function Folders({ items }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((it, i) => <Card key={it.key} item={it} index={i} aspect="1 / 1" />)}
    </div>
  );
}

// One feature photo + a 2×2 grid per page.
function renderPage({ items, tile }) {
  return <div className="t2-feature">{items.map((p, i) => tile(p, i))}</div>;
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 2, Login, Hero, Collection, Folders, renderPage, pageSize: 5,
  collectionEyebrow: 'Moments to Remember', skeletonAspect: '4 / 5',
});
export { Login };
