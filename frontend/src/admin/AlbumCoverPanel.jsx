import { useState } from 'react';
import { adminService } from '../services/adminService';
import { isJpegXl, jxlToJpegFile } from './jxl';

const MAX_BYTES = 15 * 1024 * 1024;
const ACCEPT = '.jpg,.jpeg,.png,.webp,.jxl,image/jpeg,image/png,image/webp,image/jxl';

const SOURCE_LABEL = {
  upload: 'Uploaded image',
  link: 'Image linked from a URL',
  gallery: 'First gallery photo (automatic, because no cover is set)',
};

/**
 * Album cover editor: upload a file, import from a Google Drive or https link,
 * or remove the custom cover. With no custom cover, the first gallery photo is shown.
 */
export default function AlbumCoverPanel({ album, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      onChange(await action());
      setLink('');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_BYTES) {
      setError('The image is larger than 15 MB. Choose a smaller file.');
      return;
    }

    run(async () => {
      const upload = isJpegXl(file) ? await jxlToJpegFile(file) : file;
      return adminService.uploadAlbumCover(album.id, upload);
    });
  };

  const importLink = (e) => {
    e.preventDefault();
    if (!link.trim()) return;
    run(() => adminService.importAlbumCover(album.id, link.trim()));
  };

  const hasCustomCover = album.cover_source === 'upload' || album.cover_source === 'link';

  return (
    <div className="space-y-4 rounded-xl border border-black/10 p-4">
      <div>
        <h3 className="font-medium">Album cover</h3>
        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
          Formats: JPEG, PNG, WebP, JPEG XL (.jxl). Maximum file size: 15 MB. Minimum size: 1200 px on the longest side.
          Recommended: 1800 px or wider, landscape (3:2 or 16:9). The server stores it as a JPEG with at most 1800 px on the longest side.
        </p>
      </div>

      <div className="aspect-[3/2] w-full overflow-hidden rounded-lg bg-black/10">
        {album.cover_image_url ? (
          <img src={album.cover_image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm" style={{ color: 'var(--muted)' }}>
            No cover yet
          </div>
        )}
      </div>
      <p className="text-xs" style={{ color: 'var(--muted)' }}>
        {SOURCE_LABEL[album.cover_source] || 'No gallery photos yet, so no cover can be shown.'}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer flex-col gap-1 text-sm">
          <span className="font-medium">Upload a file</span>
          <input type="file" accept={ACCEPT} onChange={onFile} disabled={busy} className="text-sm" />
        </label>

        <form onSubmit={importLink} className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Or paste a link</span>
          <div className="flex gap-2">
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Google Drive file link or https:// image link"
              className="inp min-w-0 flex-1"
              disabled={busy}
            />
            <button type="submit" disabled={busy || !link.trim()} className="rounded-lg border border-black/15 px-3 text-sm disabled:opacity-50">
              Import
            </button>
          </div>
        </form>
      </div>

      {busy && <p className="text-sm">Processing image…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {hasCustomCover && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => adminService.removeAlbumCover(album.id))}
          className="text-sm text-red-600 disabled:opacity-50"
        >
          Remove custom cover (use the first gallery photo)
        </button>
      )}
    </div>
  );
}
