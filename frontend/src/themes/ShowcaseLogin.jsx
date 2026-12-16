/**
 * Theme 7 (Photo Showcase) password page.
 * Left: continuously sliding album photos with the password form on top.
 * Right: an assorted masonry of photos drawn from the album's events.
 * Photos come from the landing payload's `showcase` sample (Google Drive
 * photos served through the existing image proxy).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import SocialLinks from '../components/SocialLinks';
import Logo from '../components/Logo';
import LazyImage from '../components/LazyImage';
import { FilmButton, PasswordForm, useBodyClass } from './kit';

const INTERVAL = 4500;

export function Slider({ slides, children }) {
  // Index runs 0..slides.length; the extra position is a clone of slide 0 so
  // the loop always moves forward instead of rewinding.
  const [i, setI] = useState(0);
  const [animate, setAnimate] = useState(true);
  const timer = useRef(null);
  const count = slides.length;
  const list = count > 1 ? [...slides, slides[0]] : slides;

  const next = useCallback(() => {
    setAnimate(true);
    setI((v) => (v >= count ? 1 : v + 1));
  }, [count]);

  const prev = () => {
    setAnimate(true);
    setI((v) => (v <= 0 ? count - 1 : v - 1));
  };

  // Auto-advance; restarts after a manual move.
  useEffect(() => {
    if (count < 2) return undefined;
    timer.current = setInterval(next, INTERVAL);
    return () => clearInterval(timer.current);
  }, [count, next, i]);

  // After sliding onto the clone, jump back to the real first slide unseen.
  const onTransitionEnd = () => {
    if (i === count) {
      setAnimate(false);
      setI(0);
    }
  };

  return (
    <div className="sc-slider">
      <div
        className="sc-track"
        style={{ transform: `translate3d(${-i * 100}%, 0, 0)`, transition: animate ? undefined : 'none' }}
        onTransitionEnd={onTransitionEnd}
      >
        {list.map((p, idx) => (
          <div key={`${p.id}-${idx}`} className="sc-slide" aria-hidden={idx !== i}>
            <img src={p.preview_url || p.thumbnail_url} alt="" loading={idx < 2 ? 'eager' : 'lazy'} decoding="async" />
          </div>
        ))}
      </div>
      <div className="sc-shade" />
      {count > 1 && (
        <>
          <button type="button" className="sc-arrow sc-arrow-l" onClick={prev} aria-label="Previous photo">
            <svg viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="1"><path d="M39 8H1M8 1L1 8l7 7" /></svg>
          </button>
          <button type="button" className="sc-arrow sc-arrow-r" onClick={next} aria-label="Next photo">
            <svg viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="1"><path d="M1 8h38M32 1l7 7-7 7" /></svg>
          </button>
        </>
      )}
      <div className="sc-overlay">{children}</div>
    </div>
  );
}

// Assorted heights: pick a shape suited to the photo, varied by position.
const SHAPES = {
  tall: ['3 / 4.4', '2 / 3', '3 / 4'],
  wide: ['4 / 3', '5 / 4'],
  square: ['1 / 1', '4 / 5', '5 / 4'],
};
export function shapeFor(p, i) {
  const r = p.width && p.height ? p.width / p.height : 1;
  const kind = r >= 1.2 ? 'wide' : r <= 0.85 ? 'tall' : 'square';
  const options = SHAPES[kind];
  return options[i % options.length];
}

function Masonry({ photos }) {
  return (
    <div className="sc-masonry">
      {photos.map((p, i) => (
        <div key={p.id} className="sc-tile animate-fadeIn opacity-0" style={{ animationDelay: `${Math.min(i, 10) * 90}ms` }}>
          <LazyImage src={p.preview_url || p.thumbnail_url} alt="" aspectRatio={shapeFor(p, i)} className="w-full" />
        </div>
      ))}
    </div>
  );
}

export default function ShowcaseLogin({ landing, login }) {
  useBodyClass('sc-body');
  const slides = landing.showcase?.slides?.length ? landing.showcase.slides : landing.showcase?.gallery || [];
  const gallery = landing.showcase?.gallery || [];

  return (
    <div className="sc-page">
      <div className="sc-left">
        <Slider slides={slides}>
          <Logo className="sc-logo h-14 w-auto sm:h-16" transparent />
          <h1 className="sc-name">{landing.client_name}</h1>
          <PasswordForm login={login} className="sc-form mt-6" />
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <FilmButton album={landing} />
            <SocialLinks links={landing.social_links} variant="light" />
          </div>
        </Slider>
      </div>
      {gallery.length > 0 && (
        <div className="sc-right">
          <Masonry photos={gallery} />
        </div>
      )}
    </div>
  );
}
