import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { legalService } from '../services/legalService';
import { usePageMeta } from '../hooks/usePageMeta';

/**
 * Public Privacy Policy or Terms of Service page, editable in the admin panel.
 * Body format: blocks separated by a blank line; "## " starts a heading and
 * lines starting with "- " form a list.
 */
export default function LegalPage({ page }) {
  const [doc, setDoc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    legalService.get(page).then(setDoc).catch(() => setFailed(true));
  }, [page]);

  usePageMeta({ title: doc ? `${doc.title} | Magic Frames` : 'Magic Frames', description: 'Magic Frames legal information.' });

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <Link to="/" className="text-sm" style={{ color: 'var(--muted)' }}>‹ Back to Magic Frames</Link>

      {failed && <p className="mt-8 text-sm">This page could not be loaded. Please try again later.</p>}

      {!failed && !doc && <div className="skeleton mt-8 h-64 w-full rounded" />}

      {doc && (
        <article className="mt-8">
          <h1 className="font-heading text-4xl">{doc.title}</h1>
          {doc.updated_at && (
            <p className="mt-2 text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--muted)' }}>
              Last updated {new Date(doc.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
          <div className="mt-8 space-y-4 text-[0.95rem] leading-relaxed">
            {doc.body.split(/\n\s*\n/).map((block, i) => {
              const text = block.trim();
              if (!text) return null;
              if (text.startsWith('## ')) {
                return <h2 key={i} className="font-heading pt-4 text-2xl">{text.slice(3)}</h2>;
              }
              const lines = text.split('\n');
              if (lines.every((l) => l.trim().startsWith('- '))) {
                return (
                  <ul key={i} className="list-disc space-y-2 pl-6">
                    {lines.map((l, j) => <li key={j}>{l.trim().slice(2)}</li>)}
                  </ul>
                );
              }
              return <p key={i}>{text}</p>;
            })}
          </div>
        </article>
      )}
    </main>
  );
}
