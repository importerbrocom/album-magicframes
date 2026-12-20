import { Link } from 'react-router-dom';
import LazyImage from './LazyImage';
import { titleCase } from './categoryIcon';
import { focusOf } from './coverFocus';

/**
 * Event tile in the episode-card style: number, title, photo count and a play
 * circle over a dark gradient. Used on the Theme 1 album home.
 */
export default function EventCard({ slug, event, index = 0 }) {
  return (
    <Link
      to={`/album/${slug}/event/${event.slug}`}
      className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-[#14110d] opacity-0 animate-fadeUp"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      {event.cover_image_url && (
        <LazyImage
          src={event.cover_image_url}
          alt={event.name}
          objectPosition={focusOf(event.cover_focus)}
          className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-105"
        />
      )}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />
      <span className="pointer-events-none absolute left-5 top-4 text-xs tracking-[0.2em] text-white/80">
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className="pointer-events-none absolute bottom-4 left-5 right-16">
        <span className="block truncate font-heading text-xl text-white sm:text-2xl">{titleCase(event.name)}</span>
        {event.photo_count ? (
          <span className="block text-xs text-white/75">{event.photo_count} photos</span>
        ) : null}
      </span>
      <span className="pointer-events-none absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-black/30 text-sm text-white backdrop-blur transition group-hover:bg-white group-hover:text-black">
        ▶
      </span>
    </Link>
  );
}
