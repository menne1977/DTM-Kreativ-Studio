const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const isMac = process.platform === 'darwin';
const winOpts = () => ({
  width: 1440, height: 900, minWidth: 900, minHeight: 600,
  backgroundColor: '#0e0f11', title: 'DTM Kreativ-Studio', autoHideMenuBar: true,
  icon: path.join(__dirname, 'icon.png'),
  webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, backgroundThrottling: false }
});

function hook(win) {
  // Neue Fenster (window.open aus der App) bleiben in der App, externe Links gehen in den Browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('file:') || url === 'about:blank') return { action: 'allow', overrideBrowserWindowOptions: winOpts() };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('did-create-window', child => hook(child));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
}

function createWindow() {
  const win = new BrowserWindow(winOpts());
  win.setMenuBarVisibility(false);
  hook(win);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

function buildMenu() {
  if (!isMac) { Menu.setApplicationMenu(null); return; }
  // Unter macOS braucht Strg/Cmd+C/V ein Menü. Rückgängig/Kopieren usw. führen die App-Funktionen aus,
  // in Textfeldern die normalen Bearbeitungsbefehle.
  const act = (js, native) => () => {
    const w = BrowserWindow.getFocusedWindow(); if (!w) return;
    w.webContents.executeJavaScript('(()=>{const t=document.activeElement;return !!(t&&/INPUT|TEXTAREA/.test(t.tagName))})()')
      .then(inp => { if (inp && native) w.webContents[native](); else w.webContents.executeJavaScript(js); })
      .catch(() => {});
  };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { label: 'Bearbeiten', submenu: [
      { label: 'Rückgängig', accelerator: 'CmdOrCtrl+Z', click: act('undo()', 'undo') },
      { label: 'Wiederholen', accelerator: 'Shift+CmdOrCtrl+Z', click: act('redo()', 'redo') },
      { type: 'separator' },
      { label: 'Ausschneiden', accelerator: 'CmdOrCtrl+X', click: act('copySel(true)', 'cut') },
      { label: 'Kopieren', accelerator: 'CmdOrCtrl+C', click: act('copySel(false)', 'copy') },
      { role: 'paste', label: 'Einfügen' },
      { label: 'Alles auswählen', accelerator: 'CmdOrCtrl+A', click: act('selAll()', 'selectAll') }
    ] },
    { label: 'Ansicht', submenu: [{ role: 'togglefullscreen', label: 'Vollbild' }] },
    { role: 'windowMenu' }
  ]));
}

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
