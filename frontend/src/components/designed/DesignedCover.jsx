import './designed.css';

/**
 * Cover for a designed album. Used by the guest page and by the admin preview,
 * so both render from the same markup.
 */
export default function DesignedCover({ design, album, className = '' }) {
  const { cover } = design;
  const names = album.client_name || album.title || '';
  const imageStyle = { objectPosition: `${cover.focus_x}% ${cover.focus_y}%` };

  return (
    <div className={`mf-designed__cover mf-designed__cover--${cover.layout} ${className}`.trim()}>
      {album.cover_image_url && (
        <img src={album.cover_image_url} alt="" className="mf-designed__cover-img" style={imageStyle} />
      )}
      {cover.layout !== 'side' && <div className="mf-designed__cover-shade" />}
      <div className="mf-designed__cover-text">
        <h1 className="mf-designed__names">{names}</h1>
        <span className="mf-designed__rule" />
        {album.title && <p className="mf-designed__title">{album.title}</p>}
      </div>
    </div>
  );
}
