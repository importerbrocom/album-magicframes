import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../services/adminService';

const STATUS_LABEL = { sent: 'CRM: sent', failed: 'CRM: failed', pending: 'CRM: pending' };
const STATUS_CLASS = {
  sent: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  pending: 'bg-gray-100 text-gray-600',
};

/** All enquiries across albums: album, date, contact details, and CRM status. */
export default function Enquiries() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setRows(null);
    adminService
      .enquiries({ status: status || undefined, q: q || undefined, page })
      .then((r) => {
        const valid = r && Array.isArray(r.data) && r.meta;
        setRows(valid ? r.data : []);
        setMeta(valid ? r.meta : { current_page: 1, last_page: 1, total: 0 });
        setError(valid ? '' : 'The enquiries list is not available yet. Deploy the latest backend to the server.');
      })
      .catch(() => {
        setRows([]);
        setError('The enquiries list could not be loaded. Check that the latest backend is deployed.');
      });
  }, [status, q, page]);

  const remove = async (r) => {
    if (!window.confirm(`Delete the enquiry from ${r.name}? This cannot be undone. The CRM lead is not changed.`)) return;
    setBusy(r.id);
    setMessage('');
    try {
      await adminService.deleteEnquiry(r.id);
      setRows((list) => (list || []).filter((x) => x.id !== r.id));
      setMeta((m) => ({ ...m, total: Math.max(0, (m?.total ?? 1) - 1) }));
    } catch {
      setMessage('Could not delete the enquiry. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const retry = async (id) => {
    setBusy(id);
    setMessage('');
    try {
      await adminService.retryEnquiryCrm(id);
      setMessage('Sent to CRM again. Refresh in a moment to see the new status.');
    } catch {
      setMessage('Could not send to CRM. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-3xl">Enquiries</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          Every enquiry from every album, with the album name, when it was sent, and whether it reached the CRM ({meta?.total ?? 0} total).
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={q}
          onChange={(e) => { setPage(1); setQ(e.target.value); }}
          placeholder="Search name, phone, email or message…"
          className="w-full max-w-sm rounded-lg border border-black/15 px-3 py-2 text-sm focus:outline-none"
        />
        <select
          value={status}
          onChange={(e) => { setPage(1); setStatus(e.target.value); }}
          className="rounded-lg border border-black/15 px-3 py-2 text-sm"
        >
          <option value="">All CRM statuses</option>
          <option value="sent">Sent to CRM</option>
          <option value="failed">Failed</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm" style={{ color: 'var(--muted)' }}>{message}</p>}

      <div className="themed-surface overflow-x-auto">
        {rows === null ? (
          <div className="skeleton h-64 w-full" />
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm" style={{ color: 'var(--muted)' }}>No enquiries found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Album</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">CRM</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-black/5 align-top">
                  <td className="whitespace-nowrap px-4 py-3">
                    {r.created_at ? new Date(r.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {r.album ? (
                      <Link to={`/admin/albums/${r.album.id}`} className="font-medium underline">
                        {r.album.client_name}
                      </Link>
                    ) : (
                      <span style={{ color: 'var(--muted)' }}>Album removed</span>
                    )}
                    {r.album?.title && <div className="text-xs" style={{ color: 'var(--muted)' }}>{r.album.title}</div>}
                  </td>
                  <td className="px-4 py-3">{r.name}</td>
                  <td className="px-4 py-3">
                    {r.phone && <div>{r.phone}</div>}
                    {r.email && <div className="text-xs" style={{ color: 'var(--muted)' }}>{r.email}</div>}
                  </td>
                  <td className="max-w-xs px-4 py-3 whitespace-pre-line">{r.message || '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] ${STATUS_CLASS[r.crn_status] || STATUS_CLASS.pending}`}>
                      {STATUS_LABEL[r.crn_status] || r.crn_status}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      disabled={busy === r.id}
                      className="mt-2 block text-xs text-red-600 underline disabled:opacity-50"
                    >
                      Delete
                    </button>
                    {r.crn_status !== 'sent' && (
                      <button
                        type="button"
                        onClick={() => retry(r.id)}
                        disabled={busy === r.id}
                        className="mt-2 block text-xs underline disabled:opacity-50"
                      >
                        {busy === r.id ? 'Sending…' : 'Send to CRM again'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-black/15 px-3 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-black/15 px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
