/**
 * Theme 4 — Storybook.
 * Warm paper album: a polaroid cover with a wax seal, polaroid collection
 * cards and photo pages laid out as an open book spread.
 */
import SocialLinks from '../components/SocialLinks';
import Logo from '../components/Logo';
import {
  createThemePages, Cover, FilmButton, Link, LoginShell, PasswordForm, scrollToId,
  heroEyebrow, formatEventDate,
} from './kit';

function initials(name = '') {
  const parts = name.split(/\s*(?:&|and|\+|,)\s*|\s+/i).filter(Boolean);
  const letters = parts.slice(0, 2).map((w) => w[0].toUpperCase());
  return letters.length === 2 ? `${letters[0]}&${letters[1]}` : letters.join('') || 'MF';
}

function Sprig({ className = '' }) {
  return (
    <svg className={`t4-sprig ${className}`} viewBox="0 0 140 120" fill="none" aria-hidden="true">
      <path d="M10 110 C40 80 70 55 130 20" stroke="currentColor" strokeWidth="1.2" />
      {[[30, 92], [48, 78], [66, 64], [84, 51], [102, 39], [118, 29]].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y - 9} rx="5" ry="9" transform={`rotate(-35 ${x} ${y - 9})`} fill="currentColor" opacity=".55" />
          <circle cx={x + 8} cy={y + 4} r="3.2" fill="#fff" stroke="currentColor" strokeWidth=".6" />
        </g>
      ))}
    </svg>
  );
}

function Cover4({ album, children }) {
  const date = formatEventDate(album.event_date);
  return (
    <div className="t4-cover">
      <Sprig className="t4-sprig-a" />
      <Sprig className="t4-sprig-b" />
      <div className="t4-polaroid t4-cover-photo">
        <span className="t4-tape" aria-hidden="true" />
        <Cover src={album.cover_image_url} className="t4-polaroid-img" eager />
        <p className="font-script">{album.title || album.client_name}</p>
      </div>
      <div className="t4-cover-copy">
        <p className="lt-eyebrow">{heroEyebrow(album)}</p>
        <h1 className="t4-title font-script">{album.client_name}</h1>
        {album.tagline && <p className="t4-tagline">“{album.tagline}”</p>}
        {date && <p className="t4-date">{date}</p>}
        <span className="t4-seal" aria-hidden="true">{initials(album.client_name)}</span>
        {children}
      </div>
    </div>
  );
}

function Login({ landing, login }) {
  return (
    <LoginShell n={4}>
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <Logo className="t4-logo mb-6 h-16 w-auto sm:h-20" transparent />
        <Cover4 album={landing}>
          <PasswordForm login={login} className="mt-6" />
          <FilmButton album={landing} className="mt-4" />
          <SocialLinks links={landing.social_links} className="mt-6" />
        </Cover4>
      </div>
    </LoginShell>
  );
}

function Hero({ album }) {
  return (
    <section className="t4-hero px-4 pt-10">
      <Cover4 album={album}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className="lt-btn" onClick={() => scrollToId('collection')}>
            View Album <span aria-hidden="true">→</span>
          </button>
          <FilmButton album={album} />
        </div>
      </Cover4>
    </section>
  );
}

function Polaroid({ item, index, aspect = '1 / 1' }) {
  return (
    <Link
      to={item.to}
      className="t4-polaroid t4-card group block animate-fadeIn opacity-0"
      style={{ animationDelay: `${index * 60}ms`, '--tilt': `${[-2.5, 1.8, -1.2, 2.4][index % 4]}deg` }}
    >
      <span className="t4-tape" aria-hidden="true" />
      <div className="relative overflow-hidden">
        <Cover src={item.cover} alt={item.name} aspectRatio={aspect} className="w-full" objectPosition={item.focus} />
        {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
      </div>
      <p className="font-script t4-card-name">{item.name}</p>
      {item.meta && <p className="t4-card-meta">{item.meta}</p>}
    </Link>
  );
}

function Collection({ items }) {
  return (
    <div className="grid grid-cols-1 gap-10 px-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it, i) => <Polaroid key={it.key} item={it} index={i} aspect="4 / 3" />)}
    </div>
  );
}

function Folders({ items }) {
  return (
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((it, i) => <Polaroid key={it.key} item={it} index={i} />)}
    </div>
  );
}

// Open book: three photos on each page (one large, two small).
function renderPage({ items, tile }) {
  const left = items.slice(0, 3);
  const right = items.slice(3, 6);
  const page = (list, offset) => (
    <div className="t4-leaf">
      {list.map((p, i) => tile(p, offset + i, { className: `t4-photo ${i === 0 ? 't4-photo-lg' : ''}` }))}
    </div>
  );
  return (
    <div className="t4-book">
      {page(left, 0)}
      {right.length > 0 && page(right, 3)}
    </div>
  );
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 4, Login, Hero, Collection, Folders, renderPage, pageSize: 6,
  collectionEyebrow: 'Pages of Our Story', skeletonAspect: '1 / 1',
});
export { Login };
