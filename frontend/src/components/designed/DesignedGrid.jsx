import { Link } from 'react-router-dom';
import './designed.css';

/**
 * Photo grid for designed albums. items: [{ key, label, image, href? }].
 * Links render only when href is set and preview is false, so the admin preview has no links.
 */
export default function DesignedGrid({ grid, items, frame = 'none', watermark = null, preview = false }) {
  const tile = (item) => {
    const className = ['mf-designed__tile', frame !== 'none' ? `mf-designed__tile--frame-${frame}` : '']
      .join(' ')
      .trim();

    const content = (
      <>
        {item.image && <img src={item.image} alt="" loading="lazy" />}
        {watermark?.enabled && watermark.text && (
          <span
            className={`mf-designed__wm mf-designed__wm--${watermark.position}`}
            style={{ opacity: watermark.opacity / 100 }}
          >
            {watermark.text}
          </span>
        )}
        {item.label && <span className="mf-designed__tile-label">{item.label}</span>}
      </>
    );

    if (item.href && !preview) {
      return (
        <Link key={item.key} to={item.href} className={className}>
          {content}
        </Link>
      );
    }
    return (
      <div key={item.key} className={className}>
        {content}
      </div>
    );
  };

  return <div className={`mf-designed__grid mf-designed__grid--${grid.mode}`}>{items.map(tile)}</div>;
}
