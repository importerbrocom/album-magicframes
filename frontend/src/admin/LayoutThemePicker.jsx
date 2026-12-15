import { LAYOUT_THEMES, normalizeLayoutTheme } from '../themes/registry';

/** Tiny schematic of each theme's cover layout (drawn with plain divs). */
function Preview({ id }) {
  const gold = '#d9ad60';
  const box = 'relative h-full w-full overflow-hidden';
  switch (id) {
    case 'theme2':
      return (
        <div className={`${box} flex bg-[#0b0c0b]`}>
          <div className="relative w-[55%] bg-gradient-to-br from-[#777] to-[#2a2a2a]">
            <span className="absolute inset-[12%] border" style={{ borderColor: `${gold}99` }} />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-1.5 px-2">
            <span className="h-1 w-3/4 rounded" style={{ background: '#f6f0e7' }} />
            <span className="h-0.5 w-1/2 rounded bg-white/40" />
            <span className="mt-1 h-2 w-1/2 border" style={{ borderColor: gold }} />
          </div>
        </div>
      );
    case 'theme3':
      return (
        <div className={`${box} flex items-center bg-[#0b0c0b]`}>
          <div className="relative h-full w-[55%]">
            {[-10, -2, 8].map((r, i) => (
              <span
                key={i}
                className="absolute top-[18%] h-[62%] w-[38%] border-2 border-[#15120c] bg-gradient-to-br from-[#a05a4a] to-[#3b2a1d]"
                style={{ left: `${8 + i * 20}%`, transform: `rotate(${r}deg)`, outline: `1px solid ${gold}77` }}
              />
            ))}
          </div>
          <span className="font-brand text-lg" style={{ color: gold }}>Love</span>
        </div>
      );
    case 'theme4':
      return (
        <div className={`${box} flex items-center justify-center gap-3 bg-[#ece0ca]`}>
          <span className="block h-[70%] w-[34%] -rotate-6 bg-white p-1 pb-3 shadow">
            <span className="block h-full w-full bg-gradient-to-br from-[#b56b5c] to-[#4b3726]" />
          </span>
          <span className="flex flex-col items-center gap-1">
            <span className="font-brand text-base text-[#3d2f20]">Story</span>
            <span className="h-4 w-4 rounded-full bg-[#9b2a22]" />
          </span>
        </div>
      );
    case 'theme5':
      return (
        <div className={`${box} bg-gradient-to-br from-[#4a3420] via-[#1d140c] to-[#0b0a08]`}>
          {[[15, 20, 10], [40, 12, 7], [70, 22, 12], [85, 10, 6]].map(([l, t, s], i) => (
            <span key={i} className="absolute rounded-full" style={{ left: `${l}%`, top: `${t}%`, width: s, height: s, background: '#ffd68c', opacity: 0.7, filter: 'blur(1px)' }} />
          ))}
          <span className="font-brand absolute bottom-[22%] left-[10%] text-lg" style={{ color: '#f1d391' }}>Forever</span>
          <span className="absolute bottom-[14%] left-[10%] h-0.5 w-1/4 bg-white/50" />
        </div>
      );
    case 'theme6':
      return (
        <div className={`${box} flex bg-[#0b0c0b]`}>
          <div className="w-1/2 bg-gradient-to-b from-[#888] to-[#222]" />
          <div className="flex flex-1 flex-col justify-center px-2">
            <span className="text-xl leading-none" style={{ color: gold, fontFamily: "'Playfair Display', serif" }}>Aa</span>
            <span className="mt-1 h-3 w-0.5" style={{ background: gold }} />
          </div>
        </div>
      );
    case 'theme7':
      return (
        <div className={`${box} flex gap-1.5 bg-[#eeeae6] p-1.5`}>
          <div className="relative w-[48%] bg-gradient-to-b from-[#7d8f9a] to-[#2b2a28]">
            <span className="absolute bottom-[14%] left-[12%] h-1 w-1/2 rounded bg-white/80" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className="flex flex-col gap-1">
              <span className="h-[45%] bg-[#9a7f68]" />
              <span className="flex-1 bg-[#5d6b5a]" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="h-[62%] bg-[#b8a89a]" />
              <span className="flex-1 bg-[#6e5b4c]" />
            </div>
          </div>
        </div>
      );
    default:
      return (
        <div className={`${box} flex flex-col bg-[#080a09]`}>
          <div className="relative flex h-[58%] items-center justify-center bg-gradient-to-br from-[#5b4330] to-[#15110b]">
            <span className="font-brand text-lg text-white">Names</span>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1 p-1">
            <span className="col-span-2 bg-[#2a2218]" />
            <span className="bg-[#2a2218]" />
            <span className="bg-[#2a2218]" />
          </div>
        </div>
      );
  }
}

/**
 * Admin control to choose an album's viewing theme (Theme 1–6).
 * Theme 1 is the existing album design.
 */
export default function LayoutThemePicker({ value, onChange }) {
  const current = normalizeLayoutTheme(value);
  return (
    <div role="radiogroup" aria-label="Album viewing theme" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {LAYOUT_THEMES.map((t) => {
        const active = t.id === current;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(t.id)}
            className={`overflow-hidden rounded-lg border text-left transition ${active ? 'ring-2' : 'hover:border-black/30'}`}
            style={{
              borderColor: active ? 'var(--accent)' : 'rgba(0,0,0,.15)',
              '--tw-ring-color': 'var(--accent)',
            }}
          >
            <div className="aspect-[16/10] w-full">
              <Preview id={t.id} />
            </div>
            <div className="p-2">
              <p className="text-sm font-medium">
                {t.name}
                {active && <span className="ml-1" style={{ color: 'var(--accent)' }}>✓</span>}
              </p>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>{t.style}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
