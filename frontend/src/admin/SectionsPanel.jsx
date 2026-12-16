import { useEffect, useRef, useState } from 'react';
import { adminService } from '../services/adminService';
import { focusOf } from '../components/coverFocus';

const DEFAULT_FOCUS = { x: 50, y: 50 };
const ACCEPT = 'image/jpeg,image/png,image/webp';

/**
 * Admin panel for each section (event): upload a cover image, pick the focal
 * point so faces stay in the crop, and optionally override the cover URL or
 * video. Overrides win over the auto-detected cover photo / Drive-folder video.
 */
export default function SectionsPanel({ albumId }) {
  const [sections, setSections] = useState(null);

  useEffect(() => {
    adminService.sections(albumId).then(setSections).catch(() => setSections([]));
  }, [albumId]);

  // Reorder a section up/down and persist the new order immediately.
  const move = async (index, dir) => {
    const next = [...sections];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next);
    try {
      await adminService.updateSectionsOrder(albumId, next.map((s) => s.id));
    } catch {
      /* non-fatal: UI already reordered; a refresh reflects server state */
    }
  };

  // Replace one section with the server's response after a save or upload.
  const replaceSection = (updated) =>
    setSections((list) => list.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));

  if (sections === null) return <div className="themed-surface p-5"><div className="skeleton h-24 w-full rounded" /></div>;

  return (
    <div className="themed-surface p-5">
      <h3 className="font-heading mb-1 text-xl">Sections</h3>
      <p className="mb-4 text-xs" style={{ color: 'var(--muted)' }}>
        Reorder with ▲ ▼ (saves automatically). Upload a cover image for each section and click the preview to set the focal point, so faces stay inside the crop. Leave the URL and video fields blank to use the automatic cover and video.
      </p>
      {sections.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>No sections yet — run Sync Now first.</p>
      ) : (
        <ul className="space-y-4">
          {sections.map((s, i) => (
            <SectionRow
              key={s.id}
              albumId={albumId}
              section={s}
              index={i}
              count={sections.length}
              onMove={move}
              onChange={replaceSection}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function SectionRow({ albumId, section, index, count, onMove, onChange }) {
  const [cover, setCover] = useState(section.cover_override || '');
  const [film, setFilm] = useState(section.film_url_override || '');
  const [focus, setFocus] = useState(section.cover_focus || DEFAULT_FOCUS);
  const [state, setState] = useState('idle'); // idle | saving | saved | error
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const fileInput = useRef(null);

  const savedFocus = section.cover_focus || DEFAULT_FOCUS;
  const dirty =
    cover !== (section.cover_override || '') ||
    film !== (section.film_url_override || '') ||
    focus.x !== savedFocus.x ||
    focus.y !== savedFocus.y;

  // Click or drag on the preview to set the focal point (where the crop centres).
  const setFocusFromPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)));
    setFocus({ x, y });
  };

  const save = async () => {
    setState('saving');
    try {
      const updated = await adminService.updateSection(albumId, section.id, {
        cover_override: cover,
        film_url_override: film,
        cover_focus_x: focus.x,
        cover_focus_y: focus.y,
      });
      onChange({ ...updated, id: section.id });
      setState('saved');
      setTimeout(() => setState('idle'), 1800);
    } catch {
      setState('error');
    }
  };

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    setMessage('');
    try {
      const updated = await adminService.uploadSectionCover(albumId, section.id, file, focus);
      onChange({ ...updated, id: section.id });
      setMessage('Cover uploaded.');
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Upload failed. Use a JPG, PNG or WebP under 10 MB.');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const removeUpload = async () => {
    setUploading(true);
    setMessage('');
    try {
      const updated = await adminService.deleteSectionCover(albumId, section.id);
      onChange({ ...updated, id: section.id });
      setFocus(DEFAULT_FOCUS);
      setMessage('Uploaded cover removed.');
    } catch {
      setMessage('Could not remove the cover.');
    } finally {
      setUploading(false);
    }
  };

  // What visitors see: upload first, then URL override, then the automatic cover.
  const shown = section.cover_upload_url || section.cover_override || section.cover_image_url;

  return (
    <li className="rounded-lg border border-black/10 p-3">
      <div className="flex items-center gap-3">
        <div className="flex flex-col">
          <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} aria-label="Move up" className="px-1 text-sm leading-none disabled:opacity-25">▲</button>
          <button type="button" onClick={() => onMove(index, 1)} disabled={index === count - 1} aria-label="Move down" className="px-1 text-sm leading-none disabled:opacity-25">▼</button>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium"><span style={{ color: 'var(--muted)' }}>{index + 1}.</span> {section.name}</p>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            {section.photo_count} photos
            {section.film_drive_id ? ' · video auto-detected' : ''}
            {section.cover_upload_url ? ' · uploaded cover' : ''}
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Preview in the same 16:7 crop the event card uses. Click to set the focal point. */}
        <div>
          <div
            role="presentation"
            onClick={setFocusFromPointer}
            onPointerMove={(e) => e.buttons === 1 && setFocusFromPointer(e)}
            className="relative w-full cursor-crosshair select-none overflow-hidden rounded-md bg-black/10"
            style={{ aspectRatio: '16 / 7' }}
          >
            {shown ? (
              <img src={shown} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: focusOf(focus) }} />
            ) : (
              <span className="flex h-full items-center justify-center text-xs" style={{ color: 'var(--muted)' }}>No cover yet</span>
            )}
            {shown && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                style={{ left: `${focus.x}%`, top: `${focus.y}%` }}
              />
            )}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
            Focal point {focus.x}% × {focus.y}%. Click the preview to move it.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              onChange={(e) => upload(e.target.files?.[0])}
              className="hidden"
              id={`cover-upload-${section.id}`}
            />
            <label
              htmlFor={`cover-upload-${section.id}`}
              className={`btn-accent !rounded-lg cursor-pointer text-xs ${uploading ? 'pointer-events-none opacity-40' : ''}`}
            >
              {uploading ? 'Working…' : section.cover_upload_url ? 'Replace cover' : 'Upload cover'}
            </label>
            {section.cover_upload_url && (
              <button
                type="button"
                onClick={removeUpload}
                disabled={uploading}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 disabled:opacity-40"
              >
                Remove uploaded cover
              </button>
            )}
          </div>
          {message && <p className="text-xs" style={{ color: 'var(--muted)' }}>{message}</p>}
          <input
            value={cover}
            onChange={(e) => setCover(e.target.value)}
            placeholder="Cover image URL (optional override)"
            className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm focus:outline-none"
          />
          <input
            value={film}
            onChange={(e) => setFilm(e.target.value)}
            placeholder="Video URL — YouTube / Vimeo / Drive / .mp4"
            className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={save}
          disabled={!dirty || state === 'saving'}
          className="btn-accent !rounded-lg text-xs disabled:opacity-40"
        >
          {state === 'saving' ? 'Saving…' : 'Save'}
        </button>
        {state === 'saved' && <span className="text-xs text-green-600">Saved ✓</span>}
        {state === 'error' && <span className="text-xs text-red-600">Save failed</span>}
      </div>
    </li>
  );
}
