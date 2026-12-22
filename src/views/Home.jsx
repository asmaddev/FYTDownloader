import { useState } from 'react';
import { Link2, Search, Download, Film, Music, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button, PlatformBadge, formatDuration } from '../ui.jsx';

const ALL_QUALITIES = [2160, 1440, 1080, 720, 480, 360];
const PLATFORMS = ['YouTube', 'TikTok', 'Instagram', 'Facebook'];

export default function Home({ onNavigate }) {
  const [text, setText] = useState('');
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(0);
  const [mode, setMode] = useState('video');
  const [quality, setQuality] = useState('best');
  const [whole, setWhole] = useState(false);

  const links = text.split(/\s+/).filter(Boolean);
  const qualities = info?.heights?.length
    ? ALL_QUALITIES.filter((h) => h <= Math.max(...info.heights))
    : ALL_QUALITIES;

  async function analyze() {
    if (!links.length) return;
    setBusy(true);
    setError('');
    setAdded(0);
    try {
      const data = await window.fyt.analyze(links[0]);
      setInfo(data);
      setWhole(data.isCollection);
      setQuality('best');
    } catch (e) {
      setInfo(null);
      setError(e.message || 'Could not read this link.');
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    const items =
      links.length > 1
        ? links.map((url) => ({ url, mode, quality, isCollection: false }))
        : [{ ...info, mode, quality, isCollection: whole }];
    try {
      const n = await window.fyt.addToQueue(items);
      setAdded(n);
      setText('');
      setInfo(null);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-2 pt-4">
        <h1 className="text-3xl font-semibold tracking-tight">Download anything, keep it offline.</h1>
        <p className="text-muted">
          Paste links from YouTube, TikTok, Instagram or Facebook. Single videos, playlists, channels and
          MP3 audio are all supported.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-panel p-4 shadow-xl shadow-black/20">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-4 top-4 text-muted" size={18} />
            <textarea
              rows={2}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (info) setInfo(null);
              }}
              placeholder="Paste one or more links..."
              className="w-full resize-none rounded-xl bg-bg py-3 pl-11 pr-4 text-sm text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent"
            />
          </div>
          {links.length > 1 ? (
            <Button onClick={download} className="self-stretch px-5">
              <Download size={16} />
              Queue {links.length} links
            </Button>
          ) : (
            <Button onClick={analyze} disabled={!links.length || busy} className="self-stretch px-5">
              <Search size={16} />
              {busy ? 'Analyzing…' : 'Analyze'}
            </Button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {PLATFORMS.map((p) => (
            <PlatformBadge key={p} name={p} />
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad ring-1 ring-bad/30">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="break-all">{error}</span>
        </div>
      )}

      {added > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-ok/10 px-4 py-3 text-sm text-ok ring-1 ring-ok/30">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            {added} added to queue
          </span>
          <button onClick={() => onNavigate('queue')} className="font-medium hover:underline">
            Open queue →
          </button>
        </div>
      )}

      {info && (
        <section className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex gap-5">
            <div className="h-28 w-48 shrink-0 overflow-hidden rounded-xl bg-bg ring-1 ring-line">
              {info.thumbnail ? (
                <img src={info.thumbnail} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-muted">
                  <Film />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <PlatformBadge name={info.platform} />
                {info.isCollection ? (
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <Users size={13} />
                    {info.count} items
                  </span>
                ) : (
                  info.duration > 0 && (
                    <span className="text-xs text-muted">{formatDuration(info.duration)}</span>
                  )
                )}
              </div>
              <h2 className="line-clamp-2 text-base font-semibold">{info.title}</h2>
              {info.uploader && <p className="text-sm text-muted">{info.uploader}</p>}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-line pt-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs uppercase tracking-wider text-muted">Format</label>
              <div className="grid grid-cols-2 rounded-xl bg-bg p-1 ring-1 ring-line">
                {[
                  ['video', 'Video MP4', Film],
                  ['audio', 'Audio MP3', Music],
                ].map(([value, label, Icon]) => (
                  <button
                    key={value}
                    onClick={() => setMode(value)}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm transition ${
                      mode === value
                        ? 'bg-card text-ink shadow ring-1 ring-accent/40'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs uppercase tracking-wider text-muted">Quality</label>
              {mode === 'video' ? (
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                  className="w-full rounded-xl bg-bg px-3 py-2.5 text-sm ring-1 ring-line focus:ring-2 focus:ring-accent"
                >
                  <option value="best">Best available</option>
                  {qualities.map((h) => (
                    <option key={h} value={String(h)}>
                      {h}p
                    </option>
                  ))}
                </select>
              ) : (
                <div className="rounded-xl bg-bg px-3 py-2.5 text-sm text-muted ring-1 ring-line">
                  Best audio quality, saved as MP3
                </div>
              )}
            </div>
          </div>

          {info.isCollection && (
            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={whole}
                onChange={(e) => setWhole(e.target.checked)}
                className="accent-sky-400"
              />
              Download the entire {info.count > 1 ? 'list' : 'page'} ({info.count} items)
            </label>
          )}

          <Button onClick={download} className="mt-5 w-full">
            <Download size={16} />
            Add to queue
          </Button>
        </section>
      )}
    </div>
  );
}
