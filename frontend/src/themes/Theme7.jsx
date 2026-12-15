/**
 * Theme 7 — Photo Showcase.
 * Password page: sliding album photos + staggered event photo gallery
 * (ShowcaseLogin). Inside the album the same language continues: a sliding
 * photo panel hero, staggered two-column event cards and masonry photo pages
 * on a light background.
 */
import ShowcaseLogin, { Slider, shapeFor } from './ShowcaseLogin';
import { createThemePages, Cover, FilmButton, Link, scrollToId, heroEyebrow } from './kit';

function Hero({ album, events }) {
  const slides = [album.cover_image_url, ...(events || []).map((e) => e.cover_image_url)]
    .filter(Boolean)
    .filter((src, i, all) => all.indexOf(src) === i)
    .map((src, i) => ({ id: `s${i}`, preview_url: src }));
  return (
    <section className="t7-hero">
      <Slider slides={slides}>
        <p className="lt-eyebrow t7-hero-eyebrow">{heroEyebrow(album)}</p>
        <h1 className="sc-name">{album.client_name}</h1>
        {album.title && <p className="t7-hero-sub">{album.title}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" className="lt-btn t7-hero-btn" onClick={() => scrollToId('collection')}>
            View Album <span aria-hidden="true">→</span>
          </button>
          <FilmButton album={album} />
        </div>
      </Slider>
    </section>
  );
}

function Card({ item, index, shape }) {
  return (
    <Link to={item.to} className="t7-card group block animate-fadeIn opacity-0" style={{ animationDelay: `${Math.min(index, 10) * 80}ms` }}>
      <div className="relative overflow-hidden">
        <Cover src={item.cover} alt={item.name} aspectRatio={shape} className="w-full" />
        {item.isVideo && <span className="card-play pointer-events-none" aria-hidden="true"><span>▶</span></span>}
      </div>
      {item.meta && <p className="t7-card-meta">{item.meta}</p>}
      <h3 className="t7-card-name">{item.name}</h3>
    </Link>
  );
}

const CARD_SHAPES = ['4 / 3', '3 / 4.4', '1 / 1', '3 / 4', '3 / 2', '4 / 5'];

function Collection({ items }) {
  return (
    <div className="t7-masonry">
      {items.map((it, i) => <Card key={it.key} item={it} index={i} shape={CARD_SHAPES[i % CARD_SHAPES.length]} />)}
    </div>
  );
}

function Folders({ items }) {
  return (
    <div className="t7-masonry is-folders">
      {items.map((it, i) => <Card key={it.key} item={it} index={i} shape={CARD_SHAPES[(i + 2) % CARD_SHAPES.length]} />)}
    </div>
  );
}

// Staggered masonry page; heights follow each photo's shape.
function renderPage({ items, tile }) {
  return (
    <div className="t7-masonry is-photos">
      {items.map((p, i) => tile(p, i, { className: 't7-photo', aspectRatio: shapeFor(p, i) }))}
    </div>
  );
}

export const { Home, Event, Folder, Videos } = createThemePages({
  n: 7, Login: ShowcaseLogin, Hero, Collection, Folders, renderPage, pageSize: 12,
  collectionEyebrow: 'Explore the collection', skeletonAspect: '3 / 4',
});
export const Login = ShowcaseLogin;
