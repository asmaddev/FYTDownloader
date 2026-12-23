const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fyt', {
  windowControl: (action) => ipcRenderer.invoke('window:control', action),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  analyze: (url) => ipcRenderer.invoke('analyze', url),
  listQueue: () => ipcRenderer.invoke('queue:list'),
  addToQueue: (items) => ipcRenderer.invoke('queue:add', items),
  queueAction: (action, id) => ipcRenderer.invoke('queue:action', action, id),
  clearFinished: () => ipcRenderer.invoke('queue:clearFinished'),
  openJob: (id) => ipcRenderer.invoke('job:open', id),
  revealJob: (id) => ipcRenderer.invoke('job:reveal', id),
  openDownloadFolder: () => ipcRenderer.invoke('folder:open'),
  listLibrary: () => ipcRenderer.invoke('library:list'),
  removeFromLibrary: (id) => ipcRenderer.invoke('library:remove', id),
  openFile: (id) => ipcRenderer.invoke('library:open', id),
  revealFile: (id) => ipcRenderer.invoke('library:reveal', id),
  pickFolder: () => ipcRenderer.invoke('dialog:pickFolder'),
  checkTools: () => ipcRenderer.invoke('tools:check'),
  getUpdateState: () => ipcRenderer.invoke('update:get'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  setAutoUpdate: (enabled) => ipcRenderer.invoke('update:setAuto', enabled),
  openUpdateLog: () => ipcRenderer.invoke('update:openLog'),
  openReleasesPage: () => ipcRenderer.invoke('update:openReleases'),
  onUpdateState: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('update:state', handler);
    return () => ipcRenderer.removeListener('update:state', handler);
  },
  onQueueUpdate: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('queue:update', handler);
    return () => ipcRenderer.removeListener('queue:update', handler);
  },
});
