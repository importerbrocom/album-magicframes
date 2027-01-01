import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { usePageMeta } from '../../hooks/usePageMeta';
import DesignedCover from '../../components/designed/DesignedCover';
import DesignedGrid from '../../components/designed/DesignedGrid';
import DesignedLoveStory from '../../components/designed/DesignedLoveStory';
import {
  TEMPLATES,
  PALETTES,
  FONTS,
  COVER_LAYOUTS,
  GRID_MODES,
  FRAME_STYLES,
  WATERMARK_POSITIONS,
  LOVE_INTROS,
  MAX_HIGHLIGHTS,
  designVars,
  loadDesignFonts,
} from '../../components/designed/designOptions';
import PhotoPicker from './PhotoPicker';
import '../../components/designed/designed.css';

const SECTIONS = [
  { id: 'template', label: 'Template & Colour' },
  { id: 'cover', label: 'Cover' },
  { id: 'typography', label: 'Typography' },
  { id: 'grid', label: 'Grid' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'frames', label: 'Frames' },
  { id: 'watermark', label: 'Watermark' },
  { id: 'lovestory', label: 'Love Story' },
];

const FIELD = 'w-full rounded-lg border border-black/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-black/40';

function errorText(err) {
  const errors = err.response?.data?.errors;
  if (errors) return Object.values(errors)[0]?.[0] || 'Check the values and try again.';
  return err.response?.data?.message || 'Something went wrong. Please try again.';
}

function Choice({ active, onClick, title, blurb }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left text-sm ${active ? 'border-black bg-black/5' : 'border-black/15'}`}
    >
      <span className="block font-medium">{title}</span>
      {blurb && <span className="text-xs" style={{ color: 'var(--muted)' }}>{blurb}</span>}
    </button>
  );
}

export default function AlbumDesigner() {
  const { id } = useParams();
  const [album, setAlbum] = useState(null);
  const [sections, setSections] = useState([]);
  const [photos, setPhotos] = useState(null);
  const [draft, setDraft] = useState(null);
  const [savedJson, setSavedJson] = useState('');
  const [published, setPublished] = useState(null);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [section, setSection] = useState('template');
  const [device, setDevice] = useState('desktop');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState('');

  usePageMeta({ title: 'Album Designer | Admin' });

  const applyServer = (d) => {
    setDraft(d.draft);
    setSavedJson(JSON.stringify(d.draft));
    setPublished(d.published);
    setHasPrevious(d.has_previous);
  };

  useEffect(() => {
    Promise.all([
      adminService.album(id),
      adminService.getAlbumDesign(id),
      adminService.sections(id).catch(() => []),
      adminService.designPhotos(id).catch(() => []),
    ])
      .then(([a, d, s, p]) => {
        setAlbum(a);
        setSections(Array.isArray(s) ? s : []);
        setPhotos(Array.isArray(p) ? p : []);
        applyServer(d);
      })
      .catch(() => setLoadError('Could not load the album design.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const dirty = draft !== null && JSON.stringify(draft) !== savedJson;

  // Warn before leaving with unsaved changes, so edits are not lost by accident.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (draft) loadDesignFonts(draft);
  }, [draft]);

  if (loadError) return <p className="text-sm text-red-600">{loadError}</p>;
  if (!draft || !album) return <div className="skeleton h-96 w-full rounded-xl" />;

  // Immutable update of a nested field, e.g. set('colors.background', '#000000').
  const set = (path, value) =>
    setDraft((d) => {
      const next = structuredClone(d);
      const keys = path.split('.');
      const last = keys.pop();
      const target = keys.reduce((o, k) => o[k], next);
      target[last] = value;
      return next;
    });

  const applyPalette = (paletteId) =>
    setDraft((d) => ({ ...d, palette: paletteId, colors: { ...PALETTES[paletteId].colors } }));

  const setColor = (key, value) =>
    setDraft((d) => ({ ...d, palette: 'custom', colors: { ...d.colors, [key]: value } }));

  const pickIntro = (introId) =>
    setDraft((d) => {
      const intro = LOVE_INTROS.find((i) => i.id === introId);
      return {
        ...d,
        love_story: {
          ...d.love_story,
          intro: introId,
          text: introId === 'custom' ? d.love_story.text : intro.text,
        },
      };
    });

  const save = async () => {
    setBusy(true);
    setNotice(null);
    try {
      applyServer(await adminService.saveAlbumDesign(id, draft));
      setNotice({ ok: true, text: 'Draft saved. Publish to show it to guests.' });
      return true;
    } catch (err) {
      setNotice({ ok: false, text: errorText(err) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!window.confirm('Publish this design? Guests will see it on the album link.')) return;
    if (dirty && !(await save())) return;
    setBusy(true);
    setNotice(null);
    try {
      applyServer(await adminService.publishAlbumDesign(id));
      setNotice({ ok: true, text: 'Published. Guests see the new design on the album link.' });
    } catch (err) {
      setNotice({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    if (!window.confirm('Restore the previous published design? The current one becomes the previous one.')) return;
    setBusy(true);
    setNotice(null);
    try {
      applyServer(await adminService.restoreAlbumDesign(id));
      setNotice({ ok: true, text: 'Previous design restored for guests.' });
    } catch (err) {
      setNotice({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  // Preview uses the album's own photos: highlights from the selection, the Love
  // Story photo from its picker, and the gallery from event covers.
  const photoById = Object.fromEntries((photos || []).map((p) => [p.id, p]));
  const highlightItems = draft.highlights.photo_ids
    .map((pid) => photoById[pid])
    .filter(Boolean)
    .map((p) => ({ key: `h${p.id}`, image: p.thumb }));
  const galleryItems = (sections.length ? sections : [{ id: 'cover', name: 'Cover', cover_image_url: album.cover_image_url }])
    .filter((s) => s.cover_image_url)
    .slice(0, 6)
    .map((s) => ({ key: String(s.id), label: s.name, image: s.cover_image_url }));
  const loveUrl = photoById[draft.love_story.photo_id]?.thumb ?? null;

  const previewClass = `mf-designed mf-designed--${draft.template}${device === 'mobile' ? ' mf-designed--preview-mobile' : ''}`;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to={`/admin/albums/${id}`} className="text-sm" style={{ color: 'var(--muted)' }}>← Back to album</Link>
          <h1 className="font-heading mt-1 text-3xl font-semibold">Album Designer</h1>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            {album.client_name} · {album.title}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-black/15 p-0.5 text-sm">
            {['desktop', 'mobile'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDevice(d)}
                className={`rounded-md px-3 py-1.5 capitalize ${device === d ? 'bg-black text-white' : ''}`}
              >
                {d}
              </button>
            ))}
          </div>
          <span className="text-xs" style={{ color: dirty ? '#b45309' : 'var(--muted)' }}>
            {dirty ? 'Unsaved changes' : 'All changes saved'}
          </span>
          <button type="button" onClick={save} disabled={busy || !dirty} className="rounded-lg border border-black/15 px-4 py-2 text-sm disabled:opacity-40">
            Save Draft
          </button>
          <button type="button" onClick={publish} disabled={busy} className="btn-accent !rounded-lg text-sm disabled:opacity-40">
            Publish
          </button>
          <button type="button" onClick={restore} disabled={busy || !hasPrevious} className="rounded-lg border border-black/15 px-4 py-2 text-sm disabled:opacity-40">
            Restore previous
          </button>
        </div>
      </div>

      {notice && (
        <p className={`rounded-lg p-3 text-sm ${notice.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{notice.text}</p>
      )}
      <p className="text-xs" style={{ color: 'var(--muted)' }}>
        {published
          ? 'Guests see the published design on this album link.'
          : 'Not published yet. Guests see the album in its current theme.'}
      </p>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_minmax(0,1.4fr)]">
        <nav className="themed-surface h-fit p-2">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm ${
                section === s.id ? 'bg-black text-white' : 'hover:bg-black/5'
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="themed-surface space-y-6 p-5">
          {section === 'template' && (
            <>
              <div>
                <h2 className="font-heading mb-2 text-xl">Template</h2>
                <div className="grid grid-cols-2 gap-2">
                  {TEMPLATES.map((t) => (
                    <Choice key={t.id} active={draft.template === t.id} onClick={() => set('template', t.id)} title={t.name} blurb={t.blurb} />
                  ))}
                </div>
              </div>
              <div>
                <h2 className="font-heading mb-2 text-xl">Colour palette</h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(PALETTES).map(([pid, p]) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => applyPalette(pid)}
                      title={p.name}
                      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${draft.palette === pid ? 'border-black' : 'border-black/15'}`}
                    >
                      <span className="h-4 w-4 rounded-full border border-black/20" style={{ background: p.colors.accent }} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['background', 'Background'],
                  ['text', 'Text'],
                  ['accent', 'Accent'],
                  ['names', 'Couple names'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-2">
                    {label}
                    <input type="color" value={draft.colors[key]} onChange={(e) => setColor(key, e.target.value)} className="h-9 w-14 cursor-pointer rounded border border-black/15" />
                  </label>
                ))}
              </div>
            </>
          )}

          {section === 'cover' && (
            <>
              <div>
                <h2 className="font-heading mb-2 text-xl">Cover layout</h2>
                <div className="grid grid-cols-3 gap-2">
                  {COVER_LAYOUTS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => set('cover.layout', l.id)}
                      className={`rounded-lg border px-3 py-3 text-sm ${draft.cover.layout === l.id ? 'border-black bg-black/5' : 'border-black/15'}`}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              </div>
              {['focus_x', 'focus_y'].map((k) => (
                <label key={k} className="block text-sm">
                  {k === 'focus_x' ? 'Photo position, left to right' : 'Photo position, top to bottom'}: {draft.cover[k]}%
                  <input type="range" min="0" max="100" value={draft.cover[k]} onChange={(e) => set(`cover.${k}`, Number(e.target.value))} className="w-full" />
                </label>
              ))}
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                To change the cover photo, use Edit album, then Album cover.
              </p>
            </>
          )}

          {section === 'typography' && (
            <>
              {[
                ['names_font', 'Couple-name font'],
                ['body_font', 'Body font'],
              ].map(([key, label]) => (
                <label key={key} className="block text-sm">
                  {label}
                  <select value={draft.typography[key]} onChange={(e) => set(`typography.${key}`, e.target.value)} className={`${FIELD} mt-1`}>
                    {FONTS.map((f) => (
                      <option key={f.name} value={f.name}>{f.name} ({f.use})</option>
                    ))}
                  </select>
                </label>
              ))}
              <label className="block text-sm">
                Couple-name size: {draft.typography.names_size}px
                <input type="range" min="24" max="120" value={draft.typography.names_size} onChange={(e) => set('typography.names_size', Number(e.target.value))} className="w-full" />
              </label>
              <label className="block text-sm">
                Body text size: {draft.typography.body_size}px
                <input type="range" min="12" max="28" value={draft.typography.body_size} onChange={(e) => set('typography.body_size', Number(e.target.value))} className="w-full" />
              </label>
              <div className="text-sm">
                Text position
                <div className="mt-1 inline-flex rounded-lg border border-black/15 p-0.5">
                  {['left', 'center', 'right'].map((a) => (
                    <button key={a} type="button" onClick={() => set('typography.align', a)} className={`rounded-md px-3 py-1 capitalize ${draft.typography.align === a ? 'bg-black text-white' : ''}`}>
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {section === 'grid' && (
            <>
              <div>
                <h2 className="font-heading mb-2 text-xl">Gallery layout</h2>
                <div className="grid grid-cols-2 gap-2">
                  {GRID_MODES.map((m) => (
                    <Choice key={m.id} active={draft.grid.mode === m.id} onClick={() => set('grid.mode', m.id)} title={m.name} blurb={m.blurb} />
                  ))}
                </div>
              </div>
              {[
                ['gap', 'Spacing', 0, 32],
                ['radius', 'Corner radius', 0, 32],
                ['columns_desktop', 'Columns on desktop', 1, 4],
                ['columns_mobile', 'Columns on mobile', 1, 2],
              ].map(([key, label, min, max]) => (
                <label key={key} className="block text-sm">
                  {label}: {draft.grid[key]}
                  <input type="range" min={min} max={max} value={draft.grid[key]} onChange={(e) => set(`grid.${key}`, Number(e.target.value))} className="w-full" />
                </label>
              ))}
            </>
          )}

          {section === 'highlights' && (
            <>
              <h2 className="font-heading text-xl">Highlights</h2>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                Photos shown above the gallery. Choose up to {MAX_HIGHLIGHTS}.
              </p>
              <PhotoPicker
                photos={photos}
                selected={draft.highlights.photo_ids}
                max={MAX_HIGHLIGHTS}
                onChange={(ids) => set('highlights.photo_ids', ids)}
              />
            </>
          )}

          {section === 'frames' && (
            <>
              <div>
                <h2 className="font-heading mb-2 text-xl">Frame style</h2>
                <div className="grid grid-cols-2 gap-2">
                  {FRAME_STYLES.map((f) => (
                    <Choice key={f.id} active={draft.frames.style === f.id} onClick={() => set('frames.style', f.id)} title={f.name} blurb={f.blurb} />
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between text-sm">
                Frame colour
                <input type="color" value={draft.frames.color} onChange={(e) => set('frames.color', e.target.value)} className="h-9 w-14 cursor-pointer rounded border border-black/15" />
              </label>
            </>
          )}

          {section === 'watermark' && (
            <>
              <h2 className="font-heading text-xl">Watermark</h2>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={draft.watermark.enabled} onChange={(e) => set('watermark.enabled', e.target.checked)} />
                Show a watermark on guest photos
              </label>
              <label className="block text-sm">
                Watermark text (up to 40 characters)
                <input value={draft.watermark.text} maxLength={40} onChange={(e) => set('watermark.text', e.target.value)} className={`${FIELD} mt-1`} />
              </label>
              <label className="block text-sm">
                Position
                <select value={draft.watermark.position} onChange={(e) => set('watermark.position', e.target.value)} className={`${FIELD} mt-1`}>
                  {WATERMARK_POSITIONS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Opacity: {draft.watermark.opacity}%
                <input type="range" min="10" max="60" value={draft.watermark.opacity} onChange={(e) => set('watermark.opacity', Number(e.target.value))} className="w-full" />
              </label>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                The watermark appears on the guest page only. Downloads keep the original photo.
              </p>
            </>
          )}

          {section === 'lovestory' && (
            <>
              <h2 className="font-heading text-xl">Love Story</h2>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={draft.love_story.enabled} onChange={(e) => set('love_story.enabled', e.target.checked)} />
                Show the Love Story section on the guest page
              </label>
              <label className="block text-sm">
                Introduction
                <select value={draft.love_story.intro} onChange={(e) => pickIntro(e.target.value)} className={`${FIELD} mt-1`}>
                  {LOVE_INTROS.map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Title
                <input value={draft.love_story.title} maxLength={80} onChange={(e) => set('love_story.title', e.target.value)} className={`${FIELD} mt-1`} />
              </label>
              <label className="block text-sm">
                Story text (up to 1200 characters)
                <textarea value={draft.love_story.text} maxLength={1200} rows={5} onChange={(e) => set('love_story.text', e.target.value)} className={`${FIELD} mt-1`} />
              </label>
              <div>
                <p className="mb-2 text-sm">Story photo</p>
                <PhotoPicker
                  photos={photos}
                  selected={draft.love_story.photo_id ? [draft.love_story.photo_id] : []}
                  single
                  onChange={(ids) => set('love_story.photo_id', ids[0] ?? null)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  Text alignment
                  <div className="mt-1 inline-flex rounded-lg border border-black/15 p-0.5">
                    {['left', 'center', 'right'].map((a) => (
                      <button key={a} type="button" onClick={() => set('love_story.align', a)} className={`rounded-md px-3 py-1 capitalize ${draft.love_story.align === a ? 'bg-black text-white' : ''}`}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between gap-2">
                  Text colour
                  <input type="color" value={draft.love_story.color} onChange={(e) => set('love_story.color', e.target.value)} className="h-9 w-14 cursor-pointer rounded border border-black/15" />
                </label>
              </div>
            </>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
            Preview · {device === 'mobile' ? 'Mobile' : 'Desktop'} · Guest view
          </p>
          <div className="overflow-hidden rounded-xl border border-black/10">
            <div className={previewClass} style={designVars(draft)}>
              <DesignedCover design={draft} album={album} />
              {highlightItems.length > 0 && (
                <section className="mf-designed__highlights">
                  <DesignedGrid grid={{ ...draft.grid, mode: 'clean' }} items={highlightItems} frame={draft.frames.style} watermark={draft.watermark} preview />
                </section>
              )}
              <DesignedLoveStory love={draft.love_story} photoUrl={loveUrl} />
              <section className="mf-designed__gallery">
                <h2 className="mf-designed__heading">The Gallery</h2>
                <DesignedGrid grid={draft.grid} items={galleryItems} frame={draft.frames.style} watermark={draft.watermark} preview />
              </section>
            </div>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            The preview omits links, the film, share, comments and the enquiry form. Guests see those on the live page.
          </p>
        </div>
      </div>
    </div>
  );
}
