import { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';

/**
 * Admin editor for the public Privacy Policy and Terms of Service.
 * Format: blank line between paragraphs; "## Heading" for headings;
 * lines starting with "- " for bullet lists.
 */
export default function LegalPages() {
  const [docs, setDocs] = useState(null);

  useEffect(() => {
    adminService.legalPages().then(setDocs).catch(() => setDocs([]));
  }, []);

  const replace = (updated) => setDocs((list) => list.map((d) => (d.key === updated.key ? updated : d)));

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="font-heading text-3xl">Legal pages</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          These are public at <span className="font-medium">/privacy</span> and <span className="font-medium">/terms</span>. Use them for the Google OAuth consent screen and any client-facing links. Have the text reviewed by a legal adviser before you rely on it.
        </p>
      </div>

      {docs === null && <div className="skeleton h-96 w-full rounded-xl" />}
      {docs && docs.length === 0 && <p className="text-sm">Could not load the pages.</p>}
      {docs && docs.map((doc) => <PageEditor key={doc.key} doc={doc} onSaved={replace} />)}
    </div>
  );
}

function PageEditor({ doc, onSaved }) {
  const [title, setTitle] = useState(doc.title);
  const [body, setBody] = useState(doc.body);
  const [state, setState] = useState('idle'); // idle | saving | saved | error
  const [error, setError] = useState('');

  const dirty = title !== doc.title || body !== doc.body;

  const save = async () => {
    setState('saving');
    setError('');
    try {
      const updated = await adminService.updateLegalPage(doc.key, { title, body });
      onSaved(updated);
      setState('saved');
      setTimeout(() => setState('idle'), 1800);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save. Please try again.');
      setState('error');
    }
  };

  return (
    <section className="themed-surface p-5">
      <label className="block text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Title</label>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm focus:outline-none"
      />

      <label className="mt-4 block text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Text</label>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={22}
        className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 font-mono text-sm leading-relaxed focus:outline-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={!dirty || state === 'saving'} className="btn-accent !rounded-lg text-xs disabled:opacity-40">
          {state === 'saving' ? 'Saving…' : 'Save'}
        </button>
        <a href={`/${doc.key === 'privacy' ? 'privacy' : 'terms'}`} target="_blank" rel="noreferrer" className="text-xs underline">
          View public page
        </a>
        {doc.updated_at && (
          <span className="text-xs" style={{ color: 'var(--muted)' }}>
            Last saved {new Date(doc.updated_at).toLocaleString('en-IN')}
          </span>
        )}
        {state === 'saved' && <span className="text-xs text-green-600">Saved ✓</span>}
        {state === 'error' && <span className="text-xs text-red-600">{error}</span>}
      </div>
    </section>
  );
}
