import { Suspense } from 'react';
import { themedPage } from './index';

function Loader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent opacity-40" />
    </div>
  );
}

/**
 * Renders the album's themed version of `page` (Theme 2–6), or `fallback`
 * (the original page) for Theme 1. Extra props are passed through.
 */
export default function ThemedPage({ layoutTheme, page, fallback: Fallback, ...props }) {
  const Themed = themedPage(layoutTheme, page);
  if (!Themed) return <Fallback {...props} />;
  return (
    <Suspense fallback={<Loader />}>
      <Themed {...props} />
    </Suspense>
  );
}
