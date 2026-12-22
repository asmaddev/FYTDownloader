import { useEffect, useState } from 'react';
import { Search, Play, FolderOpen, Trash2, Film, AlertTriangle, Library as LibraryIcon } from 'lucide-react';
import { PlatformBadge, formatDuration } from '../ui.jsx';

export default function LibraryView({ queue }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [platform, setPlatform] = useState('All');

  // Reload the library whenever a download finishes.
  const doneCount = queue.filter((j) => j.status === 'done').length;
  useEffect(() => {
    window.fyt.listLibrary().then(setItems);
  }, [doneCount]);

  const platforms = ['All', ...new Set(items.map((i) => i.platform))];
  const shown = items.filter(
    (i) =>
      (platform === 'All' || i.platform === platform) &&
      (!q || `${i.title} ${i.uploader}`.toLowerCase().includes(q.toLowerCase())),
  );

  async function remove(id) {
    await window.fyt.removeFromLibrary(id);
    setItems((list) => list.filter((i) => i.id !== id));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Library</h1>
          <p className="text-sm text-muted">{items.length} items saved on this computer.</p>
        </div>
        <div className="relative w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title or channel"
            className="w-full rounded-xl bg-panel py-2.5 pl-9 pr-3 text-sm ring-1 ring-line focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {platforms.map((p) => (
          <button
            key={p}
            onClick={() => setPlatform(p)}
            className={`rounded-full px-3 py-1 text-xs ring-1 transition ${
              platform === p ? 'bg-accent/15 text-accent ring-accent/40' : 'text-muted ring-line hover:text-ink'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-2xl border border-dashed border-line py-20 text-muted">
          <LibraryIcon size={28} />
          <p>{items.length ? 'No items match your search.' : 'Your downloads will appear here.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((item) => (
            <article key={item.id} className="group overflow-hidden rounded-2xl border border-line bg-panel">
              <button
                onClick={() => window.fyt.openFile(item.id)}
                disabled={!item.exists}
                className="relative block h-40 w-full overflow-hidden bg-bg disabled:cursor-not-allowed"
              >
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
                ) : (
                  <div className="grid h-full place-items-center text-muted">
                    <Film size={28} />
                  </div>
                )}
                <span className="absolute inset-0 grid place-items-center bg-bg/0 transition group-hover:bg-bg/40">
                  <span className="grid h-11 w-11 scale-90 place-items-center rounded-full bg-accent text-bg opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
                    {item.mode === 'audio' ? <Play size={18} /> : <Play size={18} />}
                  </span>
                </span>
                {item.duration > 0 && (
                  <span className="absolute bottom-2 right-2 rounded-md bg-bg/80 px-1.5 py-0.5 text-[11px]">
                    {formatDuration(item.duration)}
                  </span>
                )}
              </button>

              <div className="space-y-2 p-4">
                <div className="flex items-center gap-2">
                  <PlatformBadge name={item.platform} />
                  {item.mode === 'audio' && (
                    <span className="text-[11px] uppercase tracking-wider text-muted">MP3</span>
                  )}
                </div>
                <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs text-muted">
                    {item.exists ? item.uploader || 'Unknown channel' : (
                      <span className="inline-flex items-center gap-1 text-warn">
                        <AlertTriangle size={12} /> File missing
                      </span>
                    )}
                  </span>
                  <div className="flex gap-1">
                    <button
                      title="Show in folder"
                      onClick={() => window.fyt.revealFile(item.id)}
                      disabled={!item.exists}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-line hover:text-ink disabled:opacity-40"
                    >
                      <FolderOpen size={15} />
                    </button>
                    <button
                      title="Remove from library (keeps the file)"
                      onClick={() => remove(item.id)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-line hover:text-bad"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
