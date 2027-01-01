import './designed.css';

/**
 * Optional Love Story section. Renders nothing unless enabled. `photoUrl`
 * overrides love.photo_url (the admin preview passes the picked photo's URL).
 */
export default function DesignedLoveStory({ love, photoUrl }) {
  if (!love?.enabled) return null;

  const src = photoUrl ?? love.photo_url;

  return (
    <section className="mf-designed__love" style={{ textAlign: love.align }} aria-label="Love Story">
      <div>{src && <img src={src} alt="" className="mf-designed__love-photo" />}</div>
      <div>
        {love.title && <h2 className="mf-designed__love-title">{love.title}</h2>}
        {love.text && <p className="mf-designed__love-text">{love.text}</p>}
      </div>
    </section>
  );
}
