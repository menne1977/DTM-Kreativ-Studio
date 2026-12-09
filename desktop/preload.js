const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dtmDesktop', {
  isDesktop: true,
  platform: process.platform,
  getPrinters: () => ipcRenderer.invoke('dtm:printers'),
  printImage: (opts) => ipcRenderer.invoke('dtm:print', opts)
});
