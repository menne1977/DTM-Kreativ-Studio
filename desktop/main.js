const { app, BrowserWindow, Menu, shell, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');

const isMac = process.platform === 'darwin';
const winOpts = () => ({
  width: 1440, height: 900, minWidth: 900, minHeight: 600,
  backgroundColor: '#0e0f11', title: 'DTM Kreativ-Studio', autoHideMenuBar: true,
  icon: path.join(__dirname, 'icon.png'),
  webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') }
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

const ALLOW = ['clipboard-read', 'clipboard-sanitized-write', 'local-fonts', 'fullscreen'];

// Installierte Drucker auflisten
ipcMain.handle('dtm:printers', async (e) => {
  try { return await e.sender.getPrintersAsync(); } catch (err) { return []; }
});

// Bild in exakter Größe über einen (wählbaren) Drucker ausgeben
ipcMain.handle('dtm:print', async (e, o) => {
  let dir;
  try {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dtm-print-'));
    const png = path.join(dir, 'img.png');
    fs.writeFileSync(png, Buffer.from(o.bytes));
    const html = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}' + o.css + '</style></head><body>' +
      String(o.html).split('__IMG__').join(pathToFileURL(png).href) + '</body></html>';
    const hp = path.join(dir, 'page.html');
    fs.writeFileSync(hp, html);
    const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
    await w.loadFile(hp);
    await new Promise(r => setTimeout(r, 500));
    return await new Promise(res => {
      w.webContents.print({
        silent: !!o.silent, deviceName: o.deviceName || undefined, printBackground: true,
        margins: { marginType: 'none' },
        pageSize: { width: Math.round(o.pw * 1000), height: Math.round(o.ph * 1000) },
        copies: o.copies || 1, color: o.color !== false,
        dpi: { horizontal: o.dpi || 600, vertical: o.dpi || 600 }
      }, (ok, reason) => { try { w.close(); } catch (x) {} setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (x) {} }, 90000); res({ ok, error: ok ? '' : reason }); });
    });
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
});

app.on('web-contents-created', (e, wc) => { wc.on('will-prevent-unload', ev => ev.preventDefault()); });

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(ALLOW.includes(perm)));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => ALLOW.includes(perm));
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
