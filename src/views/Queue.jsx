import { useState } from 'react';
import { Pause, Play, X, RotateCw, Trash2, FolderOpen, ListX } from 'lucide-react';
import { Button, PlatformBadge, formatDuration } from '../ui.jsx';

const FINISHED = ['done', 'skipped', 'failed', 'canceled'];

const TABS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'downloading', label: 'Downloading', match: (j) => j.status === 'downloading' },
  { id: 'paused', label: 'Paused', match: (j) => j.status === 'paused' },
  { id: 'waiting', label: 'Waiting', match: (j) => j.status === 'queued' },
  { id: 'completed', label: 'Completed', match: (j) => j.status === 'done' || j.status === 'skipped' },
  { id: 'failed', label: 'Failed', match: (j) => j.status === 'failed' || j.status === 'canceled' },
];

// The coloured strip at the bottom of each card shows the state and its actions.
const STRIP = {
  downloading: 'bg-accent text-onAccent',
  paused: 'bg-warn text-slate-900',
  queued: 'bg-card text-ink',
  done: 'bg-ok text-white',
  skipped: 'bg-ok text-white',
  failed: 'bg-bad text-white',
  canceled: 'bg-card text-ink',
};

const LABEL = {
  downloading: 'Downloading',
  paused: 'Paused',
  queued: 'Waiting in queue',
  done: 'Completed',
  skipped: 'Already downloaded',
  failed: 'Failed',
  canceled: 'Canceled',
};

const act = (action, id) => window.fyt.queueAction(action, id);

export default function Queue({ queue }) {
  const [tab, setTab] = useState('all');
  const total = queue.length;
  const completed = queue.filter((j) => j.status === 'done' || j.status === 'skipped').length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const finishedCount = queue.filter((j) => FINISHED.includes(j.status)).length;
  const current = TABS.find((t) => t.id === tab);
  const shown = queue.filter((j) => current.match(j));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Queue</h1>
          <p className="text-sm text-muted">Pause, resume and open your downloads. Partial files continue where they stopped.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => window.fyt.openDownloadFolder()}>
            <FolderOpen size={15} />
            Open download folder
          </Button>
          <Button variant="ghost" onClick={() => window.fyt.clearFinished()} disabled={!finishedCount}>
            <Trash2 size={15} />
            Clear finished
          </Button>
        </div>
      </div>

      {total > 0 && (
        <div className="rounded-2xl border border-line bg-panel p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">
              {completed} of {total} completed
            </span>
            <span className="text-muted">{pct}%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-card">
            <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const on = tab === t.id;
          const n = queue.filter(t.match).length;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 transition ${
                on ? 'bg-accent text-onAccent ring-accent' : 'bg-panel text-muted ring-line hover:text-ink'
              }`}
            >
              {t.label} <span className="opacity-70">{n}</span>
            </button>
          );
        })}
      </div>

      {total === 0 ? (
        <div className="grid place-items-center gap-3 rounded-2xl border border-dashed border-line py-20 text-muted">
          <ListX size={28} />
          <p>Nothing in the queue yet. Paste a link on the Home screen to start.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Nothing in this tab.</p>
      ) : (
        <ul className="space-y-4">
          {shown.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </ul>
      )}
    </div>
  );
}

function JobCard({ job }) {
  const done = job.status === 'done' || job.status === 'skipped';
  const running = job.status === 'downloading';
  const finished = FINISHED.includes(job.status);
  const pct = done ? 100 : job.progress || 0;
  const quality = job.mode === 'audio' ? 'MP3' : job.quality === 'best' ? 'Best quality' : `${job.quality}p`;

  const stripText = running
    ? [`${Math.round(job.progress || 0)}%`, job.speed, job.eta && `ETA ${job.eta}`].filter(Boolean).join(' · ')
    : LABEL[job.status];

  const btn =
    'inline-flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium transition hover:bg-white/30';

  const actions = [];
  if (running) {
    actions.push(
      <button key="pause" className={btn} onClick={() => act('pause', job.id)}>
        <Pause size={14} /> Pause
      </button>,
    );
  }
  if (job.status === 'paused') {
    actions.push(
      <button key="resume" className={btn} onClick={() => act('resume', job.id)}>
        <Play size={14} /> Resume
      </button>,
    );
  }
  if (['queued', 'downloading', 'paused'].includes(job.status)) {
    actions.push(
      <button key="cancel" className={btn} onClick={() => act('cancel', job.id)}>
        <X size={14} /> Cancel
      </button>,
    );
  }
  if (done) {
    actions.push(
      <button key="play" className={btn} onClick={() => window.fyt.openJob(job.id)}>
        <Play size={14} /> Play
      </button>,
      <button key="folder" className={btn} onClick={() => window.fyt.revealJob(job.id)}>
        <FolderOpen size={14} /> Open folder
      </button>,
    );
  }
  if (job.status === 'failed' || job.status === 'canceled') {
    actions.push(
      <button key="retry" className={btn} onClick={() => act('retry', job.id)}>
        <RotateCw size={14} /> Retry
      </button>,
    );
  }

  const thumb = (
    <div className="relative h-20 w-36 shrink-0 overflow-hidden rounded-xl bg-bg ring-1 ring-line">
      {job.thumbnail ? (
        <img src={job.thumbnail} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full place-items-center text-muted">
          <Play size={18} />
        </div>
      )}
      {done && (
        <button
          onClick={() => window.fyt.openJob(job.id)}
          title="Play video"
          className="absolute inset-0 grid place-items-center bg-black/0 transition hover:bg-black/35"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-onAccent opacity-0 shadow-lg transition group-hover:opacity-100">
            <Play size={16} />
          </span>
        </button>
      )}
    </div>
  );

  return (
    <li className="group overflow-hidden rounded-2xl border border-line bg-panel shadow-sm">
      <div className="flex gap-4 p-4">
        {thumb}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformBadge name={job.platform} />
            <span className="text-[11px] uppercase tracking-wider text-muted">
              {quality}
              {job.kind === 'collection' ? ' · Collection' : ''}
            </span>
          </div>
          <p className="mt-1.5 truncate font-medium">{job.title}</p>
          {job.error && <p className="mt-1 line-clamp-2 text-xs text-bad">{job.error}</p>}
          {running && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-card">
              <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
        {finished && (
          <button
            title="Remove from list"
            onClick={() => act('remove', job.id)}
            className="self-start rounded-lg p-1.5 text-muted transition hover:bg-card hover:text-bad"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${STRIP[job.status] || STRIP.queued}`}>
        <span className="truncate font-medium">{stripText}</span>
        <div className="flex shrink-0 gap-2">{actions}</div>
      </div>
    </li>
  );
}
