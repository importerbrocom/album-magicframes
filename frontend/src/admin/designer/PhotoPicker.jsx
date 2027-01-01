/**
 * Pick photos from the album for highlights (many) or the Love Story (one).
 * photos: [{ id, thumb }]. selected: array of photo ids. Calls onChange(ids).
 */
export default function PhotoPicker({ photos, selected, onChange, max = 12, single = false }) {
  if (photos === null) return <div className="skeleton h-32 w-full rounded-lg" />;
  if (photos.length === 0) {
    return <p className="text-sm" style={{ color: 'var(--muted)' }}>No photos in this album yet.</p>;
  }

  const toggle = (id) => {
    if (single) {
      onChange(selected[0] === id ? [] : [id]);
      return;
    }
    if (selected.includes(id)) {
      onChange(selected.filter((x) => x !== id));
    } else if (selected.length < max) {
      onChange([...selected, id]);
    }
  };

  return (
    <div>
      <p className="mb-2 text-xs" style={{ color: 'var(--muted)' }}>
        {single
          ? selected.length ? 'One photo selected. Click it again to remove.' : 'Click a photo to select it.'
          : `${selected.length} of ${max} selected. Click to add or remove.`}
      </p>
      <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
        {photos.map((p) => {
          const on = selected.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => toggle(p.id)}
              aria-pressed={on}
              className={`relative aspect-square overflow-hidden rounded-md border-2 ${on ? 'border-black' : 'border-transparent'}`}
            >
              <img src={p.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
              {on && <span className="absolute right-1 top-1 rounded bg-black px-1 text-[10px] text-white">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
