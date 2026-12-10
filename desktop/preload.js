const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dtmDesktop', {
  isDesktop: true,
  platform: process.platform,
  getPrinters: () => ipcRenderer.invoke('dtm:printers'),
  printImage: (opts) => ipcRenderer.invoke('dtm:print', opts),
  udp: (o) => ipcRenderer.invoke('dtm:udp', o),
  usbList: () => ipcRenderer.invoke('dtm:usbList'),
  usbOpen: (id, idx) => ipcRenderer.invoke('dtm:usbOpen', { id, idx }),
  usbWrite: (b64, timeout) => ipcRenderer.invoke('dtm:usbWrite', { b64, timeout }),
  usbRead: (max, timeout) => ipcRenderer.invoke('dtm:usbRead', { max, timeout }),
  usbClose: () => ipcRenderer.invoke('dtm:usbClose'),
  uiZoom: (mode) => ipcRenderer.invoke('dtm:uiZoom', mode)
});
