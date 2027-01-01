import { useEffect, useState } from 'react';
import { albumService } from '../../services/albumService';
import { titleCase } from '../categoryIcon';
import { designVars, loadDesignFonts } from './designOptions';
import DesignedCover from './DesignedCover';
import DesignedGrid from './DesignedGrid';
import './designed.css';

/**
 * Guest album home for an album with a published design. Shown only when the
 * album has published settings (see AlbumHome). Albums without a design keep
 * their existing theme.
 */
export default function DesignedAlbumHome({ album, slug }) {
  const { design } = album;
  const [events, setEvents] = useState(null);

  useEffect(() => {
    loadDesignFonts(design);
  }, [design]);

  useEffect(() => {
    albumService.events(slug).then(setEvents).catch(() => setEvents([]));
  }, [slug]);

  const items = (events || []).map((ev) => ({
    key: ev.slug,
    label: titleCase(ev.name),
    image: ev.cover_image_url,
    href: `/album/${slug}/event/${ev.slug}`,
  }));

  return (
    <div className={`mf-designed mf-designed--${design.template}`} style={designVars(design)}>
      <DesignedCover design={design} album={album} />
      <section className="mf-designed__gallery">
        <h2 className="mf-designed__heading">The Gallery</h2>
        {events === null ? null : <DesignedGrid grid={design.grid} items={items} />}
      </section>
    </div>
  );
}
