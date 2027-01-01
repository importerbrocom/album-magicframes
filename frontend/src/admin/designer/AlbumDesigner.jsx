import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { usePageMeta } from '../../hooks/usePageMeta';
import DesignedCover from '../../components/designed/DesignedCover';
import DesignedGrid from '../../components/designed/DesignedGrid';
import {
  TEMPLATES,
  PALETTES,
  FONTS,
  COVER_LAYOUTS,
  GRID_MODES,
  designVars,
  loadDesignFonts,
} from '../../components/designed/designOptions';
import '../../components/designed/designed.css';

// Sections not built yet are listed so the layout is complete, but they stay disabled.
const SECTIONS = [
  { id: 'template', label: 'Template & Colour', ready: true },
  { id: 'cover', label: 'Cover', ready: true },
  { id: 'typography', label: 'Typography', ready: true },
  { id: 'grid', label: 'Grid', ready: true },
  { id: 'highlights', label: 'Highlights', ready: false },
  { id: 'frames', label: 'Frames', ready: false },
  { id: 'watermark', label: 'Watermark', ready: false },
  { id: 'lovestory', label: 'Love Story', ready: false },
];

const FIELD = 'w-full rounded-lg border border-black/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-black/40';

function errorText(err) {
  const errors = err.response?.data?.errors;
  if (errors) return Object.values(errors)[0]?.[0] || 'Check the values and try again.';
  return err.response?.data?.message || 'Something went wrong. Please try again.';
}

export default function AlbumDesigner() {
  const { id } = useParams();
  const [album, setAlbum] = useState(null);
  const [sections, setSections] = useState([]);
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
    Promise.all([adminService.album(id), adminService.getAlbumDesign(id), adminService.sections(id).catch(() => [])])
      .then(([a, d, s]) => {
        setAlbum(a);
        setSections(Array.isArray(s) ? s : []);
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

  // Preview tiles use the album's own event covers. Falls back to the album cover.
  const previewItems = (sections.length ? sections : [{ id: 'cover', name: 'Cover', cover_image_url: album.cover_image_url }])
    .filter((s) => s.cover_image_url)
    .slice(0, 6)
    .map((s) => ({ key: String(s.id), label: s.name, image: s.cover_image_url }));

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
              disabled={!s.ready}
              onClick={() => setSection(s.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm ${
                section === s.id ? 'bg-black text-white' : 'hover:bg-black/5'
              } disabled:opacity-40`}
            >
              {s.label}
              {!s.ready && <span className="text-[10px] uppercase tracking-wide">Next</span>}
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
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => set('template', t.id)}
                      className={`rounded-lg border p-3 text-left text-sm ${draft.template === t.id ? 'border-black bg-black/5' : 'border-black/15'}`}
                    >
                      <span className="block font-medium">{t.name}</span>
                      <span className="text-xs" style={{ color: 'var(--muted)' }}>{t.blurb}</span>
                    </button>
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
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => set('grid.mode', m.id)}
                      className={`rounded-lg border p-3 text-left text-sm ${draft.grid.mode === m.id ? 'border-black bg-black/5' : 'border-black/15'}`}
                    >
                      <span className="block font-medium">{m.name}</span>
                      <span className="text-xs" style={{ color: 'var(--muted)' }}>{m.blurb}</span>
                    </button>
                  ))}
                </div>
              </div>
              {[
                ['grid.gap', 'Spacing', 0, 32],
                ['grid.radius', 'Corner radius', 0, 32],
                ['grid.columns_desktop', 'Columns on desktop', 1, 4],
                ['grid.columns_mobile', 'Columns on mobile', 1, 2],
              ].map(([path, label, min, max]) => (
                <label key={path} className="block text-sm">
                  {label}: {draft.grid[path.split('.')[1]]}
                  <input type="range" min={min} max={max} value={draft.grid[path.split('.')[1]]} onChange={(e) => set(path, Number(e.target.value))} className="w-full" />
                </label>
              ))}
            </>
          )}

          {!SECTIONS.find((s) => s.id === section)?.ready && (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>This section is coming in the next phase.</p>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
            Preview · {device === 'mobile' ? 'Mobile' : 'Desktop'} · Guest view
          </p>
          <div className="overflow-hidden rounded-xl border border-black/10">
            <div className={previewClass} style={designVars(draft)}>
              <DesignedCover design={draft} album={album} />
              <section className="mf-designed__gallery">
                <h2 className="mf-designed__heading">The Gallery</h2>
                <DesignedGrid grid={draft.grid} items={previewItems} preview />
              </section>
            </div>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            The preview omits links, the film, and share buttons. Guests see those on the live page.
          </p>
        </div>
      </div>
    </div>
  );
}
