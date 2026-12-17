const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dtmDesktop', {
  isDesktop: true,
  platform: process.platform,
  getPrinters: () => ipcRenderer.invoke('dtm:printers'),
  printImage: (opts) => ipcRenderer.invoke('dtm:print', opts),
  udp: (o) => ipcRenderer.invoke('dtm:udp', o),
  http: (o) => ipcRenderer.invoke('dtm:http', o),
  esclFind: () => ipcRenderer.invoke('dtm:esclFind'),
  wiaScan: () => ipcRenderer.invoke('dtm:wiaScan'),
  usbList: () => ipcRenderer.invoke('dtm:usbList'),
  usbOpen: (id, idx) => ipcRenderer.invoke('dtm:usbOpen', { id, idx }),
  usbWrite: (b64, timeout) => ipcRenderer.invoke('dtm:usbWrite', { b64, timeout }),
  usbRead: (max, timeout) => ipcRenderer.invoke('dtm:usbRead', { max, timeout }),
  usbClose: () => ipcRenderer.invoke('dtm:usbClose'),
  uiZoom: (mode) => ipcRenderer.invoke('dtm:uiZoom', mode),
  pad: {
    start: () => ipcRenderer.invoke('dtm:padStart'),
    stop: () => ipcRenderer.invoke('dtm:padStop'),
    info: () => ipcRenderer.invoke('dtm:padInfo'),
    send: (o) => ipcRenderer.invoke('dtm:padSend', o),
    frame: (head, data) => ipcRenderer.invoke('dtm:padFrame', head, data),
    onEvent: (cb) => { ipcRenderer.removeAllListeners('dtm:padEvt'); ipcRenderer.on('dtm:padEvt', (e, d) => cb(d)); }
  },
  ai: {
    status: () => ipcRenderer.invoke('dtm:aiStatus'),
    download: (name) => ipcRenderer.invoke('dtm:aiDownload', name),
    cancel: () => ipcRenderer.invoke('dtm:aiCancel'),
    remove: (name) => ipcRenderer.invoke('dtm:aiDelete', name),
    set: (o) => ipcRenderer.invoke('dtm:aiSet', o),
    openDir: () => ipcRenderer.invoke('dtm:aiOpenDir'),
    run: (o) => ipcRenderer.invoke('dtm:aiRun', o),
    onEvent: (cb) => { ipcRenderer.removeAllListeners('dtm:aiEvt'); ipcRenderer.on('dtm:aiEvt', (e, d) => cb(d)); }
  }
});
