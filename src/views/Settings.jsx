import { useEffect, useState } from 'react';
import { FolderOpen, Wrench, CheckCircle2, XCircle, Check, Sun, Moon, Monitor, Download, RotateCw, RefreshCw } from 'lucide-react';
import { useUpdate } from '../Updates.jsx';
import { Button } from '../ui.jsx';

const BROWSERS = ['', 'chrome', 'edge', 'firefox', 'brave', 'opera', 'chromium'];
const THEMES = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];
const input =
  'w-full rounded-xl bg-bg px-3 py-2.5 text-sm text-ink ring-1 ring-line focus:ring-2 focus:ring-accent';

export default function SettingsView({ theme, onTheme }) {
  const [s, setS] = useState(null);
  const [tools, setTools] = useState(null);
  const [saved, setSaved] = useState(false);
  const upd = useUpdate();

  useEffect(() => {
    window.fyt.getSettings().then(setS);
  }, []);

  async function update(patch) {
    const next = await window.fyt.setSettings(patch);
    setS(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
  }

  async function browse(key) {
    const folder = await window.fyt.pickFolder();
    if (folder) update({ [key]: folder });
  }

  async function check() {
    setTools(null);
    setTools(await window.fyt.checkTools());
  }

  if (!s) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-muted">Changes are saved automatically.</p>
        </div>
        {saved && (
          <span className="flex items-center gap-1 text-sm text-ok">
            <Check size={15} /> Saved
          </span>
        )}
      </div>

      <Section title="Updates">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-medium">Version {upd?.currentVersion}</p>
            <p className="text-muted">{upd?.message || 'Check for the latest version'}</p>
            {upd?.lastChecked ? (
              <p className="text-xs text-muted">Last checked {new Date(upd.lastChecked).toLocaleString()}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 gap-2">
            {upd?.status === 'ready' ? (
              <Button onClick={() => window.fyt.installUpdate()}>
                <RotateCw size={15} /> Restart to update
              </Button>
            ) : upd?.status === 'available' ? (
              <Button onClick={() => window.fyt.downloadUpdate()}>
                <Download size={15} /> Download
              </Button>
            ) : upd?.status === 'dev' ? null : (
              <Button
                variant="ghost"
                onClick={() => window.fyt.checkForUpdates()}
                disabled={upd?.status === 'checking' || upd?.status === 'downloading'}
              >
                <RefreshCw size={15} /> Check for updates
              </Button>
            )}
          </div>
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-bg p-4 text-sm">
          <span>
            <span className="block font-medium">Install updates automatically</span>
            <span className="block text-xs text-muted">
              Updates download in the background and install silently when you close the app.
            </span>
          </span>
          <input
            type="checkbox"
            className="h-4 w-4 accent-sky-500"
            checked={s.autoUpdate !== false}
            onChange={(e) => {
              update({ autoUpdate: e.target.checked });
              window.fyt.setAutoUpdate(e.target.checked);
            }}
          />
        </label>
      </Section>

      <Section title="Appearance">
        <Field label="Theme" hint="System follows the Windows light or dark setting.">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-bg p-1 ring-1 ring-line">
            {THEMES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={async () => {
                  await update({ theme: id });
                  onTheme?.(id);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm transition ${
                  theme === id ? 'bg-panel text-ink shadow ring-1 ring-accent/40' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
        </Field>
      </Section>

      <Section title="Downloads">
        <Field label="Download folder" hint="Videos are sorted into a folder per platform.">
          <div className="flex gap-2">
            <input className={input} value={s.outputDir} readOnly />
            <Button variant="ghost" onClick={() => browse('outputDir')}>
              <FolderOpen size={15} /> Browse
            </Button>
          </div>
        </Field>
        <Field label="File naming" hint="yt-dlp template. Default: Channel / Title [id].ext">
          <input className={input} defaultValue={s.outputTemplate} onBlur={(e) => update({ outputTemplate: e.target.value })} />
        </Field>
        <Field label="Simultaneous downloads" hint="How many items run at the same time.">
          <select className={input} value={s.concurrency} onChange={(e) => update({ concurrency: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title="Sign-in for private content">
        <Field
          label="Use cookies from browser"
          hint="Needed for private Instagram and Facebook content. Sign in to that site in the chosen browser first."
        >
          <select className={input} value={s.cookiesBrowser} onChange={(e) => update({ cookiesBrowser: e.target.value })}>
            {BROWSERS.map((b) => (
              <option key={b} value={b}>
                {b === '' ? 'None' : b.charAt(0).toUpperCase() + b.slice(1)}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title="Tools">
        <Field label="yt-dlp path" hint="Leave empty to use the bundled copy or yt-dlp from PATH.">
          <input
            className={input}
            defaultValue={s.ytDlpPath}
            placeholder="C:\tools\yt-dlp.exe"
            onBlur={(e) => update({ ytDlpPath: e.target.value.trim() })}
          />
        </Field>
        <Field label="ffmpeg folder" hint="Required for merging HD video and converting to MP3.">
          <div className="flex gap-2">
            <input className={input} value={s.ffmpegPath} readOnly placeholder="Auto-detect from PATH" />
            <Button variant="ghost" onClick={() => browse('ffmpegPath')}>
              <FolderOpen size={15} /> Browse
            </Button>
          </div>
        </Field>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-bg p-4">
          <div className="min-w-0 space-y-2 text-sm">
            {!tools && <p className="text-muted">Check that yt-dlp and ffmpeg are working.</p>}
            {tools &&
              [
                ['yt-dlp', tools.ytdlp],
                ['ffmpeg', tools.ffmpeg],
              ].map(([name, t]) => (
                <div key={name} className="flex items-center gap-2">
                  {t.ok ? <CheckCircle2 size={15} className="text-ok" /> : <XCircle size={15} className="text-bad" />}
                  <span className="font-medium">{name}</span>
                  <span className="truncate text-xs text-muted">{t.version}</span>
                </div>
              ))}
          </div>
          <Button variant="ghost" onClick={check}>
            <Wrench size={15} /> Check tools
          </Button>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-4 rounded-2xl border border-line bg-panel p-6 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className="space-y-2">
      <div>
        <label className="text-sm font-medium">{label}</label>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
