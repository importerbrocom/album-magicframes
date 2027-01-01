import { Link } from 'react-router-dom';
import './designed.css';

/**
 * Photo grid for designed albums. items: [{ key, label, image, href? }].
 * Links are rendered only when href is set, so the admin preview has no links.
 */
export default function DesignedGrid({ grid, items, preview = false }) {
  const tile = (item) => {
    const content = (
      <>
        {item.image && <img src={item.image} alt="" loading="lazy" />}
        {item.label && <span className="mf-designed__tile-label">{item.label}</span>}
      </>
    );
    if (item.href && !preview) {
      return (
        <Link key={item.key} to={item.href} className="mf-designed__tile">
          {content}
        </Link>
      );
    }
    return (
      <div key={item.key} className="mf-designed__tile">
        {content}
      </div>
    );
  };

  return (
    <div className={`mf-designed__grid mf-designed__grid--${grid.mode}`}>{items.map(tile)}</div>
  );
}
