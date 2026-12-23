const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('./store');
const { Downloader, analyze, checkTools } = require('./downloader');
const { AppUpdater } = require('./updater');

let win = null;
let store = null;
let downloader = null;
let appUpdater = null;

// Needed so Windows shows notifications under the app name
app.setAppUserModelId('com.asmadhouss.fytdownloader');

const DEFAULTS = {
  settings: {
    outputDir: '',
    ytDlpPath: '',
    ffmpegPath: '',
    concurrency: 2,
    cookiesBrowser: '',
    outputTemplate: '%(uploader).40s/%(title).120B [%(id)s].%(ext)s',
    theme: 'system',
    autoUpdate: true,
  },
  queue: [],
  library: [],
};

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    frame: false,
    backgroundColor: '#0E0E10',
    title: 'FYTDownloader',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.on('closed', () => {
    win = null;
  });
  if (process.argv.includes('--dev')) win.loadURL('http://localhost:5173');
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

function registerIpc() {
  const on = (channel, fn) => ipcMain.handle(channel, (_e, ...args) => fn(...args));

  on('window:control', (action) => {
    if (!win) return;
    if (action === 'min') win.minimize();
    if (action === 'max') (win.isMaximized() ? win.unmaximize() : win.maximize());
    if (action === 'close') win.close();
  });

  on('settings:get', () => store.data.settings);
  on('settings:set', (patch) => {
    Object.assign(store.data.settings, patch);
    store.save();
    return store.data.settings;
  });
  on('analyze', (url) => analyze(url, store.data.settings));
  on('queue:list', () => downloader.queue);
  on('queue:add', (items) => downloader.add(items));
  on('queue:action', (action, id) => {
    const allowed = ['pause', 'resume', 'cancel', 'retry', 'remove'];
    if (!allowed.includes(action)) throw new Error('Unknown action');
    downloader[action](id);
    return true;
  });
  on('queue:clearFinished', () => downloader.clearFinished());

  on('job:open', (id) => {
    const j = downloader.find(id);
    return j && j.filepath && fs.existsSync(j.filepath) ? shell.openPath(j.filepath) : '';
  });
  on('job:reveal', (id) => {
    const j = downloader.find(id);
    if (j && j.filepath && fs.existsSync(j.filepath)) shell.showItemInFolder(j.filepath);
    return true;
  });
  on('folder:open', () => {
    const dir = store.data.settings.outputDir;
    fs.mkdirSync(dir, { recursive: true });
    return shell.openPath(dir);
  });

  on('library:list', () => store.data.library.map((e) => ({ ...e, exists: fs.existsSync(e.filepath) })));
  on('library:remove', (id) => {
    store.data.library = store.data.library.filter((e) => e.id !== id);
    store.save();
    return true;
  });
  on('library:open', (id) => {
    const e = store.data.library.find((x) => x.id === id);
    return e ? shell.openPath(e.filepath) : '';
  });
  on('library:reveal', (id) => {
    const e = store.data.library.find((x) => x.id === id);
    if (e) shell.showItemInFolder(e.filepath);
    return true;
  });

  on('dialog:pickFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? null : r.filePaths[0];
  });
  on('tools:check', () => checkTools(store.data.settings));

  on('update:get', () => appUpdater.get());
  on('update:check', () => appUpdater.check());
  on('update:download', () => appUpdater.download());
  on('update:install', () => appUpdater.install());
  on('update:openLog', () => shell.openPath(appUpdater.logFile()));
  on('update:openReleases', () =>
    shell.openExternal('https://github.com/asmaddev/FYTDownloader/releases/latest'),
  );
  on('update:setAuto', (enabled) => {
    store.data.settings.autoUpdate = !!enabled;
    store.save();
    appUpdater.setAuto(enabled);
    return true;
  });
}

app.whenReady().then(() => {
  store = new Store(path.join(app.getPath('userData'), 'fyt-data.json'), DEFAULTS);
  if (!store.data.settings.outputDir) {
    store.data.settings.outputDir = path.join(app.getPath('downloads'), 'FYTDownloader');
    store.save();
  }
  downloader = new Downloader(store, (channel, payload) => {
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
  });
  registerIpc();
  createWindow();

  appUpdater = new AppUpdater({
    emit: (state) => {
      if (win && !win.isDestroyed()) win.webContents.send('update:state', state);
    },
    getAutoUpdate: () => store.data.settings.autoUpdate !== false,
  });
  appUpdater.start();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (downloader) downloader.shutdown();
  if (appUpdater) appUpdater.stop();
});

app.on('window-all-closed', () => {
  app.quit();
});
