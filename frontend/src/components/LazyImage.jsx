import { useEffect, useRef, useState } from 'react';

/**
 * Progressive, lazy-loaded image using IntersectionObserver (spec section 17).
 * While the image is off-screen or still downloading, the box keeps its
 * aspect ratio and shows the theme surface colour with a small spinner, not a
 * large dark block. If the image fails, the box stays neutral.
 */
export default function LazyImage({ src, alt, className = '', aspectRatio, onClick, eager = false, objectPosition }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(eager);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (eager || visible) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '300px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, visible]);

  const pending = !loaded && !failed;

  return (
    <div
      ref={ref}
      onClick={onClick}
      className={`relative overflow-hidden ${onClick ? 'cursor-pointer' : ''} ${className}`}
      style={{ background: 'var(--surface, #efebe6)', ...(aspectRatio ? { aspectRatio } : null) }}
    >
      {pending && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-40" />
        </div>
      )}
      {visible && !failed && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={objectPosition ? { objectPosition } : undefined}
          className={`h-full w-full object-cover transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
