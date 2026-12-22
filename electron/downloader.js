const { spawn, execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const QUALITY_HEIGHTS = { 2160: 2160, 1440: 1440, 1080: 1080, 720: 720, 480: 480, 360: 360 };

function detectPlatform(url) {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return 'Other';
  }
  if (host.includes('youtube') || host === 'youtu.be') return 'YouTube';
  if (host.includes('tiktok')) return 'TikTok';
  if (host.includes('instagram')) return 'Instagram';
  if (host.includes('facebook') || host.includes('fb.watch') || host === 'fb.com') return 'Facebook';
  return 'Other';
}

function normalizeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : 'https://' + s;
}

// Looks for a bundled binary in resources/bin (packaged app or dev folder), then falls back to PATH.
function bundled(name) {
  const exe = process.platform === 'win32' ? `${name}.exe` : name;
  const dirs = [
    process.resourcesPath ? path.join(process.resourcesPath, 'bin') : null,
    path.join(__dirname, '..', 'resources', 'bin'),
  ].filter(Boolean);
  for (const d of dirs) {
    const p = path.join(d, exe);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const resolveBin = (name, custom) => custom || bundled(name) || name;

function run(bin, args, timeout = 60000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        const msg = (stderr || err.message || '').trim().split('\n').pop();
        return reject(new Error(msg || 'Command failed'));
      }
      resolve(stdout);
    });
  });
}

async function analyze(url, settings) {
  const target = normalizeUrl(url);
  const bin = resolveBin('yt-dlp', settings.ytDlpPath);
  const stdout = await run(
    bin,
    ['-J', '--flat-playlist', '--no-warnings', '--playlist-items', '1:30', target],
    90000,
  );
  const info = JSON.parse(stdout);
  const isCollection = info._type === 'playlist' || Array.isArray(info.entries);
  const heights = isCollection
    ? []
    : [...new Set((info.formats || []).map((f) => f.height).filter(Boolean))].sort((a, b) => b - a);
  const thumbs = info.thumbnails || [];
  return {
    url: target,
    platform: detectPlatform(target),
    isCollection,
    title: info.title || target,
    uploader: info.uploader || info.channel || '',
    thumbnail: info.thumbnail || (thumbs.length ? thumbs[thumbs.length - 1].url : ''),
    duration: info.duration || 0,
    count: isCollection ? info.playlist_count || (info.entries || []).length : 1,
    heights,
  };
}

async function checkTools(settings) {
  const probe = async (name, custom, args) => {
    const bin = resolveBin(name, custom);
    try {
      const out = await run(bin, args, 15000);
      return { ok: true, path: bin, version: out.trim().split('\n')[0] };
    } catch (e) {
      return { ok: false, path: bin, version: e.message };
    }
  };
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  return {
    ytdlp: await probe('yt-dlp', settings.ytDlpPath, ['--version']),
    ffmpeg: await probe('ffmpeg', settings.ffmpegPath ? path.join(settings.ffmpegPath, exe) : '', ['-version']),
  };
}

class Downloader {
  constructor(store, emit) {
    this.store = store;
    this.emit = emit;
    this.procs = new Map();
    // Anything that was running when the app closed becomes paused; it resumes from its .part files.
    for (const j of this.queue) if (j.status === 'downloading') j.status = 'paused';
  }

  get queue() {
    return this.store.data.queue;
  }

  get settings() {
    return this.store.data.settings;
  }

  archivePath() {
    return path.join(path.dirname(this.store.file), 'archive.txt');
  }

  changed() {
    this.store.save();
    this.emit('queue:update', this.queue);
  }

  tick() {
    this.emit('queue:update', this.queue);
  }

  find(id) {
    return this.queue.find((j) => j.id === id);
  }

  add(items) {
    const created = items.map((it) => ({
      id: crypto.randomUUID(),
      url: normalizeUrl(it.url),
      title: it.title || normalizeUrl(it.url),
      platform: detectPlatform(normalizeUrl(it.url)),
      uploader: it.uploader || '',
      thumbnail: it.thumbnail || '',
      kind: it.isCollection ? 'collection' : 'single',
      mode: it.mode === 'audio' ? 'audio' : 'video',
      quality: it.quality || 'best',
      outputDir: this.settings.outputDir,
      filepath: '',
      status: 'queued',
      progress: 0,
      speed: '',
      eta: '',
      error: '',
      libraryCount: 0,
      skipHits: 0,
      createdAt: Date.now(),
    }));
    this.queue.unshift(...created);
    this.changed();
    this.pump();
    return created.length;
  }

  pump() {
    const limit = Math.max(1, Number(this.settings.concurrency) || 2);
    for (const job of this.queue) {
      if (this.procs.size >= limit) break;
      if (job.status === 'queued' && !this.procs.has(job.id)) this.start(job);
    }
  }

  stop(job, status) {
    const proc = this.procs.get(job.id);
    if (proc) {
      proc.userStop = true;
      this.procs.delete(job.id);
      proc.kill();
    }
    job.status = status;
    job.speed = '';
    job.eta = '';
    this.changed();
    this.pump();
  }

  pause(id) {
    const job = this.find(id);
    if (job && job.status === 'downloading') this.stop(job, 'paused');
  }

  cancel(id) {
    const job = this.find(id);
    if (!job) return;
    if (job.status === 'downloading') this.stop(job, 'canceled');
    else {
      job.status = 'canceled';
      this.changed();
      this.pump();
    }
  }

  resume(id) {
    const job = this.find(id);
    if (!job || !['paused', 'failed', 'canceled'].includes(job.status)) return;
    job.status = 'queued';
    job.error = '';
    this.changed();
    this.pump();
  }

  retry(id) {
    this.resume(id);
  }

  remove(id) {
    this.cancel(id);
    const i = this.queue.findIndex((j) => j.id === id);
    if (i >= 0) this.queue.splice(i, 1);
    this.changed();
  }

  clearFinished() {
    this.store.data.queue = this.queue.filter((j) => !['done', 'skipped', 'failed', 'canceled'].includes(j.status));
    this.changed();
  }

  shutdown() {
    for (const proc of this.procs.values()) {
      proc.userStop = true;
      proc.kill();
    }
    this.procs.clear();
    for (const j of this.queue) if (j.status === 'downloading') j.status = 'paused';
    this.changed();
  }

  fail(job, message) {
    job.status = 'failed';
    job.error = message;
    job.speed = '';
    job.eta = '';
    this.changed();
    this.pump();
  }

  buildArgs(job) {
    const s = this.settings;
    const args = [
      '--newline',
      '--no-warnings',
      '--continue', // resume partial .part files instead of starting over
      '--download-archive', this.archivePath(), // never download the same video twice
      job.kind === 'collection' ? '--yes-playlist' : '--no-playlist',
    ];
    if (job.kind === 'collection') args.push('--ignore-errors');

    if (job.mode === 'audio') {
      args.push('-x', '--audio-format', 'mp3', '--audio-quality', '0');
    } else {
      const h = QUALITY_HEIGHTS[job.quality];
      const fmt = h ? `bv*[height<=${h}]+ba/b[height<=${h}]/b` : 'bv*+ba/b';
      args.push('-f', fmt, '--merge-output-format', 'mp4');
    }

    if (s.ffmpegPath) args.push('--ffmpeg-location', s.ffmpegPath);
    if (s.cookiesBrowser) args.push('--cookies-from-browser', s.cookiesBrowser);
    args.push('--embed-metadata');

    const platformDir = job.platform.replace(/[\\/:*?"<>|]/g, '');
    args.push('-o', path.join(job.outputDir, platformDir, s.outputTemplate));

    args.push('--progress-template', 'download:FYT|%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s');
    args.push(
      '--print',
      'after_move:FYTDONE|%(filepath)s|%(duration)s|%(uploader)s|%(thumbnail)s|%(title)s',
      '--no-simulate',
      '--no-quiet', // --print implies quiet; re-enable so progress lines still appear
    );
    args.push(job.url);
    return args;
  }

  addToLibrary(entry) {
    const lib = this.store.data.library;
    if (lib.some((e) => e.filepath === entry.filepath)) return;
    lib.unshift(entry);
  }

  parseLine(job, line) {
    if (line.startsWith('FYT|')) {
      const [pct, speed, eta] = line.slice(4).split('|');
      const p = parseFloat(pct);
      if (!Number.isNaN(p)) job.progress = Math.min(100, p);
      job.speed = (speed || '').trim();
      job.eta = (eta || '').trim();
      this.tick();
      return;
    }
    if (line.startsWith('FYTDONE|')) {
      const [filepath, duration, uploader, thumbnail, ...titleParts] = line.slice(8).split('|');
      if (filepath && fs.existsSync(filepath)) {
        job.libraryCount += 1;
        job.filepath = filepath;
        this.addToLibrary({
          id: crypto.randomUUID(),
          jobId: job.id,
          filepath,
          title: titleParts.join('|') || path.basename(filepath),
          platform: job.platform,
          uploader: uploader && uploader !== 'NA' ? uploader : '',
          duration: Number(duration) || 0,
          thumbnail: thumbnail && thumbnail !== 'NA' ? thumbnail : '',
          mode: job.mode,
          addedAt: Date.now(),
        });
        this.changed();
      }
      return;
    }
    if (line.includes('has already been recorded in the archive')) {
      job.skipHits += 1;
      this.tick();
    }
  }

  start(job) {
    if (!job.outputDir) {
      this.fail(job, 'No download folder is set. Choose one in Settings.');
      return;
    }
    const bin = resolveBin('yt-dlp', this.settings.ytDlpPath);
    let proc;
    try {
      proc = spawn(bin, this.buildArgs(job), { windowsHide: true });
    } catch (e) {
      this.fail(job, e.message);
      return;
    }
    proc.userStop = false;
    proc.tail = [];
    this.procs.set(job.id, proc);
    job.status = 'downloading';
    job.error = '';
    this.changed();

    let buf = '';
    proc.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).replace(/\r$/, '');
        buf = buf.slice(i + 1);
        this.parseLine(job, line);
      }
    });
    proc.stderr.on('data', (chunk) => {
      const lines = chunk.toString('utf8').split(/\r?\n/).filter(Boolean);
      proc.tail.push(...lines);
      proc.tail = proc.tail.slice(-15);
    });

    proc.on('error', (err) => {
      if (this.procs.get(job.id) === proc) this.procs.delete(job.id);
      if (proc.userStop) return;
      this.fail(
        job,
        err.code === 'ENOENT' ? 'yt-dlp was not found. Set its path in Settings.' : err.message,
      );
    });

    proc.on('close', (code) => {
      if (this.procs.get(job.id) === proc) this.procs.delete(job.id);
      if (proc.userStop) return;
      if (code === 0) {
        job.status = job.libraryCount === 0 && job.skipHits > 0 ? 'skipped' : 'done';
        job.progress = 100;
        job.speed = '';
        job.eta = '';
        this.changed();
        this.pump();
      } else {
        const last =
          proc.tail.filter((l) => !/^WARNING/.test(l)).pop() || `yt-dlp exited with code ${code}`;
        this.fail(job, last.replace(/^ERROR:\s*/, ''));
      }
    });
  }
}

module.exports = { Downloader, analyze, checkTools, normalizeUrl, detectPlatform };
