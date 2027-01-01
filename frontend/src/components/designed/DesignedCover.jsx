import './designed.css';

/**
 * Cover for a designed album, used by the guest page and the admin preview.
 * `children` renders under the title (for example the Watch and View buttons).
 */
export default function DesignedCover({ design, album, children = null, coverUrl }) {
  const { cover } = design;
  const names = album.client_name || album.title || '';
  const src = coverUrl ?? album.cover_image_url;
  const imageStyle = { objectPosition: `${cover.focus_x}% ${cover.focus_y}%` };

  return (
    <div className={`mf-designed__cover mf-designed__cover--${cover.layout}`}>
      {src && <img src={src} alt="" className="mf-designed__cover-img" style={imageStyle} />}
      {cover.layout !== 'side' && <div className="mf-designed__cover-shade" />}
      <div className="mf-designed__cover-text">
        <h1 className="mf-designed__names">{names}</h1>
        <span className="mf-designed__rule" />
        {album.title && <p className="mf-designed__title">{album.title}</p>}
        {children}
      </div>
    </div>
  );
}
