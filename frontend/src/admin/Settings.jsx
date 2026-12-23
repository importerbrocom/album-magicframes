import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { adminService } from '../services/adminService';
import { firstError } from './Profile';

const INPUT = 'w-full rounded-lg border border-black/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-black/40';

export default function Settings() {
  const { user } = useAuth();
  usePageMeta({ title: 'Settings | Admin' });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-heading text-3xl font-semibold">Settings</h1>

      <div className="themed-surface p-6">
        <h2 className="font-heading mb-3 text-xl">Account</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt style={{ color: 'var(--muted)' }}>Name</dt><dd className="font-medium">{user?.name}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Email</dt><dd className="font-medium">{user?.email}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Role</dt><dd className="font-medium">{user?.is_admin ? 'Admin' : 'Staff'}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Status</dt><dd className="font-medium capitalize">{user?.status}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/admin/profile" className="rounded-lg border border-black/15 px-4 py-2 text-sm">
            Edit profile &amp; password
          </Link>
          {user?.is_admin && (
            <Link to="/admin/staff" className="rounded-lg border border-black/15 px-4 py-2 text-sm">
              Manage staff
            </Link>
          )}
        </div>
      </div>

      {user?.is_admin && <DatabaseBackupCard />}

      {user?.is_admin && <SocialLinksSettings />}
    </div>
  );
}

function SocialLinksSettings() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    adminService
      .settings()
      .then((r) => setForm({
        instagram: r.social_links?.instagram || '',
        whatsapp: r.social_links?.whatsapp || '',
        facebook: r.social_links?.facebook || '',
        pinterest: r.social_links?.pinterest || '',
      }))
      .catch(() => setForm({ instagram: '', whatsapp: '', facebook: '', pinterest: '' }));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const res = await adminService.updateSettings(form);
      setMsg({ type: 'ok', text: res.message || 'Settings saved.' });
    } catch (err) {
      setMsg({ type: 'err', text: firstError(err, 'Could not save settings.') });
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="skeleton h-48 w-full rounded-xl" />;

  return (
    <form onSubmit={save} className="themed-surface space-y-4 p-6">
      <div>
        <h2 className="font-heading text-xl">Social Media Links</h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          These icons appear on every album. A single album can still override a
          link from its own Edit page. Only filled links are shown.
        </p>
      </div>
      {msg && (
        <p className={`rounded-lg p-3 text-sm ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {msg.text}
        </p>
      )}
      {[
        ['instagram', 'Instagram URL', 'https://instagram.com/yourstudio'],
        ['whatsapp', 'WhatsApp URL', 'https://wa.me/919999999999'],
        ['facebook', 'Facebook URL', 'https://facebook.com/yourstudio'],
        ['pinterest', 'Pinterest URL', 'https://pinterest.com/yourstudio'],
      ].map(([k, label, ph]) => (
        <label key={k} className="block">
          <span className="mb-1 block text-sm" style={{ color: 'var(--muted)' }}>{label}</span>
          <input type="url" className={INPUT} value={form[k]} onChange={set(k)} placeholder={ph} />
        </label>
      ))}
      <button disabled={saving} className="btn-accent !rounded-lg text-sm disabled:opacity-50">
        {saving ? 'Saving…' : 'Save social links'}
      </button>
    </form>
  );
}

function DatabaseBackupCard() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [file, setFile] = useState(null);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const download = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await adminService.downloadDatabaseBackup();
      setDownloaded(true);
      setMsg({ ok: true, text: 'Backup downloaded. Store it somewhere safe: it contains user password hashes.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    if (!file || !downloaded || confirmText !== 'RESTORE') return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await adminService.restoreDatabaseBackup(file);
      setMsg({ ok: true, text: r.message || 'Backup imported.' });
      setFile(null);
      setConfirmText('');
      setDownloaded(false);
    } catch (err) {
      setMsg({ ok: false, text: err.response?.data?.message || 'Import failed.' });
    } finally {
      setBusy(false);
    }
  };

  const canRestore = !!file && downloaded && confirmText === 'RESTORE' && !busy;

  return (
    <div className="themed-surface p-6">
      <div className="mb-3 text-3xl" aria-hidden="true">💾</div>
      <h2 className="font-heading mb-1 text-xl">Database Backup</h2>
      <p className="mb-4 text-sm" style={{ color: 'var(--muted)' }}>Export a backup of your database.</p>
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className="rounded-lg border border-black/15 px-4 py-2 text-sm disabled:opacity-50"
      >
        {busy && !file ? 'Preparing backup…' : 'Download backup (.sql)'}
      </button>

      <div className="mt-6 space-y-3 border-t border-black/10 pt-5">
        <h3 className="font-medium">Import a backup</h3>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          This replaces the current data with the contents of the file. Tables missing from the file are left as they are.
          Download a current backup first. Files must be .sql up to 200 MB.
        </p>
        <input
          type="file"
          accept=".sql,application/sql,text/plain"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          disabled={busy}
          className="text-sm"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={downloaded} onChange={(e) => setDownloaded(e.target.checked)} />
          I have downloaded a current backup
        </label>
        <label className="block text-sm">
          Type <strong>RESTORE</strong> to confirm
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="mt-1 w-full max-w-xs rounded-lg border border-black/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-black/40"
          />
        </label>
        <button
          type="button"
          onClick={restore}
          disabled={!canRestore}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          {busy && file ? 'Importing…' : 'Import backup and replace data'}
        </button>
      </div>

      {msg && (
        <p className={`mt-3 text-sm ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>{msg.text}</p>
      )}
    </div>
  );
}
