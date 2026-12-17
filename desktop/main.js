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
  win.webContents.on('did-finish-load', () => applyZoom(win));
  win.on('moved', () => applyZoom(win));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
}

// ---------- Oberflächengröße wie auf dem Pad ----------
const { screen } = require('electron');
const uiFile = () => path.join(app.getPath('userData'), 'ui.json');
let uiPref = null;
function uiGet() { if (uiPref) return uiPref; try { uiPref = JSON.parse(fs.readFileSync(uiFile(), 'utf8')); } catch (e) { uiPref = { mode: 'auto' }; } return uiPref; }
function autoFactor(win) {
  let wa; try { wa = screen.getDisplayMatching(win.getBounds()).workAreaSize; } catch (e) { wa = screen.getPrimaryDisplay().workAreaSize; }
  const f = Math.min(wa.width / 1366, wa.height / 760);
  return Math.max(1, Math.min(2.5, Math.round(f * 20) / 20));
}
function zoomOf(win) { const m = uiGet().mode; return m === 'auto' ? autoFactor(win) : Math.max(0.6, Math.min(3, +m || 1)); }
function applyZoom(win) { try { if (!win.isDestroyed()) win.webContents.setZoomFactor(zoomOf(win)); } catch (e) {} }
ipcMain.handle('dtm:uiZoom', (e, mode) => {
  if (mode !== undefined) { uiPref = { mode }; try { fs.writeFileSync(uiFile(), JSON.stringify(uiPref)); } catch (x) {} BrowserWindow.getAllWindows().forEach(applyZoom); }
  const w = BrowserWindow.fromWebContents(e.sender);
  return { mode: uiGet().mode, factor: w ? zoomOf(w) : 1 };
});

function createWindow() {
  const win = new BrowserWindow(winOpts());
  win.setMenuBarVisibility(false);
  hook(win);
  win.maximize();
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


// ---------- Epson-Wartung: UDP (SNMP) und USB-Rohzugriff ----------
const dgram = require('dgram');
const escl = require('./escl');
ipcMain.handle('dtm:http', (e, o) => escl.request(o));
ipcMain.handle('dtm:esclFind', () => escl.find());
// Windows: Scannen über den installierten Scannertreiber (WIA) – zeigt den Windows-Scandialog
ipcMain.handle('dtm:wiaScan', () => new Promise(res => {
  if (process.platform !== 'win32') return res({ error: 'WIA gibt es nur unter Windows.' });
  const out = path.join(os.tmpdir(), 'dtm_wia_' + Date.now() + '.jpg');
  const ps = "$ErrorActionPreference='Stop';try{$cd=New-Object -ComObject WIA.CommonDialog;$img=$cd.ShowAcquireImage(1,1,131072,'{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}',$false,$true,$false);if($img -eq $null){'CANCEL';exit}$img.SaveFile('" + out.replace(/'/g, "''") + "');'OK'}catch{'ERR '+$_.Exception.Message}";
  require('child_process').execFile('powershell.exe', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-Command', ps], { timeout: 600000, windowsHide: false }, (err, so, se) => {
    const t = String(so || '').trim();
    if (/^OK/m.test(t) && fs.existsSync(out)) { const b = fs.readFileSync(out).toString('base64'); try { fs.unlinkSync(out); } catch (e) {} return res({ b64: b }); }
    if (/CANCEL/.test(t)) return res({ cancel: true });
    res({ error: (t.replace(/^ERR\s*/, '') || String(se || (err && err.message) || 'Kein Scanner über Windows-Treiber gefunden')).slice(0, 300) });
  });
}));
ipcMain.handle('dtm:udp', (e, o) => new Promise(res => {
  const out = []; let done = false;
  const s = dgram.createSocket('udp4');
  const fin = (err) => { if (done) return; done = true; try { s.close(); } catch (x) {} res(err ? { error: String(err) } : out); };
  s.on('error', err => fin(err.message));
  s.on('message', (msg, r) => { out.push({ ip: r.address, b64: Buffer.from(msg).toString('base64') }); if (!o.broadcast) fin(); });
  s.bind(() => {
    try { if (o.broadcast) s.setBroadcast(true); } catch (x) {}
    s.send(Buffer.from(o.b64, 'base64'), o.port || 161, o.host, err => { if (err) fin(err.message); });
  });
  setTimeout(() => fin(), Math.max(200, o.timeout || 2000));
}));
let USB = null, usbDev = null, usbIf = null, usbIn = null, usbOut = null;
function usbLib() { if (USB === null) { try { USB = require('usb'); } catch (e) { USB = false; } } return USB; }
ipcMain.handle('dtm:usbList', async () => {
  const L = usbLib(); if (!L) return { error: 'USB-Modul nicht verfügbar' };
  const out = [];
  for (const d of L.getDeviceList()) {
    const dd = d.deviceDescriptor; if (dd.idVendor !== 0x04b8) continue;
    let name = '';
    try { d.open(); name = await new Promise(r => d.getStringDescriptor(dd.iProduct, (er, v) => r(er ? '' : v || ''))); d.close(); } catch (x) { try { d.close(); } catch (y) {} }
    out.push({ id: d.busNumber + ':' + d.deviceAddress, vid: dd.idVendor, pid: dd.idProduct, name });
  }
  return out;
});
function usbCloseAll() { try { if (usbIf) usbIf.release(true, () => {}); } catch (x) {} try { if (usbDev) usbDev.close(); } catch (x) {} usbDev = usbIf = usbIn = usbOut = null; }
ipcMain.handle('dtm:usbOpen', async (e, { id, idx }) => {
  const L = usbLib(); if (!L) return 'ERR:USB-Modul nicht verfügbar';
  usbCloseAll();
  const d = L.getDeviceList().find(x => (x.busNumber + ':' + x.deviceAddress) === id);
  if (!d) return 'ERR:Gerät nicht gefunden';
  try { d.open(); } catch (er) { return 'ERR:' + (process.platform === 'win32' ? 'Windows gibt den Drucker nicht frei (WinUSB-Treiber nötig, siehe Anleitung). ' : '') + er.message; }
  const cands = [];
  for (const pass of [0, 1]) for (const f of d.interfaces || []) {
    const pr = f.descriptor.bInterfaceClass === 7; if ((pass === 0) !== pr) continue;
    const i = f.endpoints.find(p => p.direction === 'in' && p.transferType === 2), o = f.endpoints.find(p => p.direction === 'out' && p.transferType === 2);
    if (i && o) cands.push([f, i, o]);
  }
  if (idx >= cands.length) { try { d.close(); } catch (x) {} return 'NONE'; }
  const [f, i, o] = cands[idx];
  try { if (process.platform !== 'win32' && f.isKernelDriverActive()) f.detachKernelDriver(); } catch (x) {}
  try { f.claim(); } catch (er) { try { d.close(); } catch (x) {} return 'ERR:Schnittstelle belegt (' + er.message + ')'; }
  usbDev = d; usbIf = f; usbIn = i; usbOut = o;
  return 'OK:' + f.descriptor.bInterfaceNumber + ':' + cands.length;
});
ipcMain.handle('dtm:usbWrite', (e, { b64, timeout }) => new Promise(res => {
  if (!usbOut) return res(-1); usbOut.timeout = timeout || 3000;
  const b = Buffer.from(b64, 'base64'); usbOut.transfer(b, er => res(er ? -1 : b.length));
}));
ipcMain.handle('dtm:usbRead', (e, { max, timeout }) => new Promise(res => {
  if (!usbIn) return res(''); usbIn.timeout = timeout || 1500;
  usbIn.transfer(Math.max(64, Math.min(max || 4096, 16384)), (er, data) => res(er || !data || !data.length ? '' : Buffer.from(data).toString('base64')));
}));
ipcMain.handle('dtm:usbClose', () => { usbCloseAll(); return true; });

// Offline-KI
try { require('./ai').register(); } catch (e) { console.error('KI', e); }
try { require('./pad').register(); } catch (e) { console.error('Pad', e); }

app.on('web-contents-created', (e, wc) => { wc.on('will-prevent-unload', ev => ev.preventDefault()); });

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(ALLOW.includes(perm)));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => ALLOW.includes(perm));
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
