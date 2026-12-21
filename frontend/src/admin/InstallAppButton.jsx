import { useEffect, useState } from 'react';

/**
 * "Install app" for the admin panel. Chrome and Edge show their install prompt;
 * iPhone and iPad have no prompt, so the button explains "Add to Home Screen".
 * Hidden once the app is already installed (running standalone).
 */
export default function InstallAppButton({ className = 'mt-4' }) {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    // Use the admin manifest while the admin panel is open.
    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    const previous = link.getAttribute('href');
    link.setAttribute('href', '/admin.webmanifest');

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (standalone) setInstalled(true);

    const onPrompt = (e) => {
      e.preventDefault();
      setPrompt(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      if (previous) link.setAttribute('href', previous);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (prompt) {
      prompt.prompt();
      await prompt.userChoice.catch(() => {});
      setPrompt(null);
    } else {
      setShowHelp((v) => !v);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-3 rounded-lg border border-black/15 px-3 py-2 text-sm hover:bg-black/5"
      >
        <span aria-hidden="true">⤓</span>
        Install app
      </button>
      {showHelp && (
        <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
          On iPhone or iPad, tap the Share button in Safari, then choose <strong>Add to Home Screen</strong>. On Android or Chrome, use the browser menu and choose <strong>Install app</strong>.
        </p>
      )}
    </div>
  );
}
