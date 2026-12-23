const { app, Notification } = require('electron');
const fs = require('fs');
const path = require('path');
const { autoUpdater } = require('electron-updater');

const logPath = () => path.join(app.getPath('userData'), 'updater.log');
const writeLog = (level, msg) => {
  try {
    fs.appendFileSync(logPath(), `[${new Date().toISOString()}] ${level} ${msg}\n`);
  } catch {
    /* logging must never break the app */
  }
};

// Full downloads are more reliable on Windows for unsigned builds than differential ones
autoUpdater.disableDifferentialDownload = true;
autoUpdater.logger = {
  info: (m) => writeLog('INFO', String(m)),
  warn: (m) => writeLog('WARN', String(m)),
  error: (m) => writeLog('ERROR', String(m)),
  debug: () => {},
};

const FIRST_CHECK_DELAY = 8000;
const CHECK_EVERY = 6 * 60 * 60 * 1000;

// Checks GitHub Releases (latest.yml), downloads in the background and reports state to the UI.
class AppUpdater {
  constructor({ emit, getAutoUpdate }) {
    this.emit = emit;
    this.getAutoUpdate = getAutoUpdate;
    this.timer = null;
    this.state = {
      status: 'idle',
      currentVersion: app.getVersion(),
      version: '',
      percent: 0,
      message: '',
      lastChecked: 0,
    };

    autoUpdater.autoInstallOnAppQuit = true; // silent install when the app closes

    autoUpdater.on('checking-for-update', () =>
      this.set({ status: 'checking', message: 'Checking for updates…' }),
    );
    autoUpdater.on('update-available', (info) => {
      const auto = this.getAutoUpdate();
      this.set({
        status: auto ? 'downloading' : 'available',
        version: info.version,
        percent: 0,
        message: auto ? `Downloading version ${info.version}…` : `Version ${info.version} is available`,
      });
    });
    autoUpdater.on('update-not-available', () =>
      this.set({ status: 'uptodate', message: "You're up to date", lastChecked: Date.now() }),
    );
    autoUpdater.on('download-progress', (p) => {
      const pct = Math.round(p.percent);
      this.set({ status: 'downloading', percent: pct, message: `Downloading… ${pct}%` });
    });
    autoUpdater.on('update-downloaded', (info) => {
      this.set({
        status: 'ready',
        version: info.version,
        percent: 100,
        message: `Version ${info.version} is ready`,
        lastChecked: Date.now(),
      });
      this.notify(info.version);
    });
    autoUpdater.on('error', (err) => {
      const reason = String((err && err.message) || err || 'Unknown error').split('\n')[0].slice(0, 160);
      writeLog('ERROR', `updater: ${reason}`);
      this.set({ status: 'error', message: `Update failed: ${reason}`, lastChecked: Date.now() });
    });
  }

  get() {
    return this.state;
  }

  set(patch) {
    this.state = { ...this.state, ...patch };
    this.emit(this.state);
  }

  start() {
    autoUpdater.autoDownload = this.getAutoUpdate();
    if (!app.isPackaged) {
      this.set({ status: 'dev', message: 'Updates work in the installed app only' });
      return;
    }
    setTimeout(() => this.check(), FIRST_CHECK_DELAY);
    this.timer = setInterval(() => this.check(), CHECK_EVERY);
  }

  check() {
    if (!app.isPackaged) {
      this.set({ status: 'dev', message: 'Updates work in the installed app only' });
      return;
    }
    // Do not interrupt a finished download that is waiting to be installed
    if (['downloading', 'ready'].includes(this.state.status)) return;
    autoUpdater.checkForUpdates().catch(() => {});
  }

  download() {
    if (this.state.status === 'available') autoUpdater.downloadUpdate().catch(() => {});
  }

  install() {
    if (this.state.status === 'ready') autoUpdater.quitAndInstall(true, true);
  }

  setAuto(enabled) {
    autoUpdater.autoDownload = !!enabled;
  }

  notify(version) {
    if (Notification.isSupported()) {
      new Notification({
        title: 'FYTDownloader update ready',
        body: `Version ${version} will be installed when you close the app.`,
      }).show();
    }
  }

  logFile() {
    return logPath();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
  }
}

module.exports = { AppUpdater };
