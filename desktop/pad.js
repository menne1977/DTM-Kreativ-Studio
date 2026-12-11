// ---------- Zeichentablett: Pad verbindet sich per WLAN mit dem PC ----------
// Kleiner WebSocket-Server (ohne Zusatzpaket). Läuft nur, solange er im Studio eingeschaltet ist.
const { ipcMain } = require('electron');
const http = require('http');
const crypto = require('crypto');
const os = require('os');

const PORT = 47800;
let srv = null, code = '', win = null;
const clients = new Set();

function ips() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push({ name, ip: a.address });
  }
  out.sort((a, b) => (/^192\.168\./.test(b.ip) - /^192\.168\./.test(a.ip)));
  return out;
}

function frame(op, payload) {
  const n = payload.length;
  let h;
  if (n < 126) { h = Buffer.alloc(2); h[1] = n; }
  else if (n < 65536) { h = Buffer.alloc(4); h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  h[0] = 0x80 | op;
  return Buffer.concat([h, payload]);
}
function sendText(c, obj) { if (!c.destroyed) c.write(frame(1, Buffer.from(JSON.stringify(obj)))); }
function sendBin(c, buf) { if (!c.destroyed) c.write(frame(2, buf)); }
function toRenderer(d) { try { if (win && !win.isDestroyed()) win.send('dtm:padEvt', d); } catch (e) {} }

function onUpgrade(req, sock) {
  const key = req.headers['sec-websocket-key'];
  if (!key || !/^\/pad/.test(req.url || '')) { sock.destroy(); return; }
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  sock.setNoDelay(true);
  sock.ok = false; sock.name = 'Pad';
  let buf = Buffer.alloc(0), frag = [], fragOp = 0;
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const mk = masked ? buf.slice(off, off + 4) : null; if (masked) off += 4;
      if (buf.length < off + len) return;
      let p = buf.slice(off, off + len); buf = buf.slice(off + len);
      if (mk) { p = Buffer.from(p); for (let i = 0; i < p.length; i++) p[i] ^= mk[i & 3]; }
      if (op === 8) { try { sock.end(frame(8, Buffer.alloc(0))); } catch (e) {} return; }
      if (op === 9) { sock.write(frame(10, p)); continue; }
      if (op === 10) continue;
      if (op === 0) { frag.push(p); if (!fin) continue; p = Buffer.concat(frag); frag = []; }
      else if (!fin) { fragOp = op; frag = [p]; continue; }
      const realOp = op === 0 ? fragOp : op;
      if (realOp === 1) handle(sock, p.toString('utf8'));
    }
  });
  const bye = () => { if (clients.delete(sock) && sock.ok) toRenderer({ t: 'disconnected', name: sock.name, n: [...clients].filter(c => c.ok).length }); };
  sock.on('close', bye); sock.on('error', bye);
  clients.add(sock);
}

function handle(sock, txt) {
  let m; try { m = JSON.parse(txt); } catch (e) { return; }
  if (!sock.ok) {
    if (m.t === 'hello' && String(m.code || '') === code) {
      sock.ok = true; sock.name = String(m.name || 'Pad').slice(0, 40);
      sendText(sock, { t: 'welcome', host: os.hostname() });
      toRenderer({ t: 'connected', name: sock.name, screen: m.screen || null, n: [...clients].filter(c => c.ok).length });
    } else { sendText(sock, { t: 'denied', msg: 'Falscher Code' }); setTimeout(() => sock.destroy(), 200); }
    return;
  }
  toRenderer(m);
}

function start(w) {
  win = w || win;
  if (srv) return Promise.resolve(info());
  code = String(Math.floor(1000 + Math.random() * 9000));
  return new Promise((res) => {
    srv = http.createServer((req, r) => {
      if ((req.url || '').startsWith('/dtm')) {
        r.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        r.end(JSON.stringify({ app: 'DTM Kreativ-Studio', name: os.hostname(), port: PORT }));
      } else { r.writeHead(404); r.end(); }
    });
    srv.on('upgrade', onUpgrade);
    srv.on('error', e => { const s = srv; srv = null; try { s.close(); } catch (x) {} res({ error: e.code === 'EADDRINUSE' ? 'Der Anschluss ' + PORT + ' ist schon belegt (läuft das Studio zweimal?)' : String(e.message || e) }); });
    srv.listen(PORT, '0.0.0.0', () => res(info()));
  });
}
function stop() {
  for (const c of clients) { try { c.destroy(); } catch (e) {} }
  clients.clear();
  if (srv) { try { srv.close(); } catch (e) {} srv = null; }
  return true;
}
function info() { return { on: !!srv, port: PORT, code, ips: ips(), host: os.hostname(), clients: [...clients].filter(c => c.ok).map(c => c.name) }; }

function register(getWin) {
  ipcMain.handle('dtm:padStart', e => { win = e.sender; return start(e.sender); });
  ipcMain.handle('dtm:padStop', () => stop());
  ipcMain.handle('dtm:padInfo', () => info());
  ipcMain.handle('dtm:padSend', (e, obj) => { for (const c of clients) if (c.ok) sendText(c, obj); return true; });
  // Bildausschnitt: [4 Byte Länge][JSON-Kopf][JPEG]; bei vollem Puffer wird übersprungen
  ipcMain.handle('dtm:padFrame', (e, head, data) => {
    const targets = [...clients].filter(c => c.ok);
    if (!targets.length) return { sent: false, none: true };
    if (targets.some(c => c.writableLength > 3e6)) return { sent: false, busy: true };
    const h = Buffer.from(JSON.stringify(head)), l = Buffer.alloc(4); l.writeUInt32BE(h.length, 0);
    const b = Buffer.concat([l, h, Buffer.from(data)]);
    for (const c of targets) sendBin(c, b);
    return { sent: true };
  });
}

module.exports = { register, _int: { start, stop, info, setWin: w => { win = w; }, PORT } };
