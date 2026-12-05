// Windows-Hülle für DTM Kreativ-Studio (Electron). Die App selbst kommt aus web/src.
const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');

if (!app.requestSingleInstanceLock()) app.quit();

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 560,
    backgroundColor: '#111111',
    title: 'DTM Kreativ-Studio',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.maximize();
  win.loadFile(path.join(__dirname, 'index.html'));

  // F11 = Vollbild
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });

  // Die App meldet ungespeicherte Änderungen über "beforeunload"
  win.webContents.on('will-prevent-unload', (e) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      buttons: ['Abbrechen', 'Beenden ohne Speichern'],
      defaultId: 0,
      cancelId: 0,
      message: 'Es gibt ungespeicherte Änderungen.'
    });
    if (choice === 1) e.preventDefault();
  });
}

// Kein Standardmenü, sonst kollidieren Strg+Z, Strg+R, Strg+W mit der App
Menu.setApplicationMenu(null);
app.whenReady().then(createWindow);
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
