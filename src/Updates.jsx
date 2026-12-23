import { useEffect, useState } from 'react';
import { Download, RotateCw, RefreshCw, Loader2, CheckCircle2, AlertTriangle, X, Sparkles } from 'lucide-react';

export function useUpdate() {
  const [state, setState] = useState(null);
  useEffect(() => {
    window.fyt.getUpdateState().then(setState);
    return window.fyt.onUpdateState(setState);
  }, []);
  return state;
}

// Compact card at the bottom of the sidebar, always visible
export function UpdateCard({ state }) {
  if (!state) return null;
  const { status, message, currentVersion, percent } = state;
  const busy = status === 'checking' || status === 'downloading';
  const btn =
    'inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition disabled:opacity-50';

  return (
    <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-sideInk">Version {currentVersion}</span>
        {status === 'ready' && <CheckCircle2 size={14} className="text-ok" />}
        {status === 'error' && <AlertTriangle size={14} className="text-warn" />}
        {busy && <Loader2 size={14} className="animate-spin text-accent" />}
      </div>
      <p className="mt-1 break-words text-xs leading-snug text-sideMuted">
        {message || 'Check for the latest version'}
      </p>
      {status === 'downloading' && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-accent transition-all duration-300" style={{ width: `${percent}%` }} />
        </div>
      )}
      <div className="mt-3 space-y-2">
        {status === 'ready' ? (
          <button onClick={() => window.fyt.installUpdate()} className={`${btn} bg-accent text-onAccent`}>
            <RotateCw size={13} /> Restart to update
          </button>
        ) : status === 'available' ? (
          <button onClick={() => window.fyt.downloadUpdate()} className={`${btn} bg-accent text-onAccent`}>
            <Download size={13} /> Download update
          </button>
        ) : status === 'dev' ? null : status === 'error' ? (
          <>
            <button
              onClick={() => window.fyt.openReleasesPage()}
              className={`${btn} bg-accent text-onAccent`}
            >
              <Download size={13} /> Download installer
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => window.fyt.checkForUpdates()}
                className={`${btn} bg-white/10 text-sideInk hover:bg-white/15`}
              >
                <RefreshCw size={13} /> Retry
              </button>
              <button
                onClick={() => window.fyt.openUpdateLog()}
                className={`${btn} bg-white/10 text-sideInk hover:bg-white/15`}
              >
                View log
              </button>
            </div>
          </>
        ) : (
          <button
            onClick={() => window.fyt.checkForUpdates()}
            disabled={busy}
            className={`${btn} bg-white/10 text-sideInk hover:bg-white/15`}
          >
            <RefreshCw size={13} /> Check for updates
          </button>
        )}
      </div>
    </div>
  );
}

// Banner at the top of the content area when an update is downloaded
export function UpdateBanner({ state }) {
  const [dismissed, setDismissed] = useState(null);
  if (!state || state.status !== 'ready' || dismissed === state.version) return null;
  return (
    <div className="mb-6 flex items-center justify-between gap-4 rounded-xl bg-accent/10 px-4 py-3 text-sm ring-1 ring-accent/30">
      <span className="flex items-center gap-2">
        <Sparkles size={16} className="shrink-0 text-accent" />
        Update {state.version} is ready. It installs when you close FYTDownloader. Active downloads resume after restart.
      </span>
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={() => window.fyt.installUpdate()}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-onAccent"
        >
          Restart now
        </button>
        <button onClick={() => setDismissed(state.version)} className="rounded-lg p-1.5 text-muted hover:bg-card">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
