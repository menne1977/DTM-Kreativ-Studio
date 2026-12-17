// eSCL / AirScan: Netzwerk-Scannen vom Drucker (HTTP), ohne CORS-Probleme im Hauptprozess
const http = require('http');
const https = require('https');
const os = require('os');

function request(o) {
  return new Promise(res => {
    let u;
    try { u = new URL(o.url); } catch (e) { return res({ error: 'URL: ' + e.message }); }
    const lib = u.protocol === 'https:' ? https : http;
    const body = o.body ? Buffer.from(o.body, 'utf8') : null;
    const headers = {};
    if (body) { headers['Content-Type'] = 'text/xml'; headers['Content-Length'] = body.length; }
    let done = false;
    const fin = r => { if (!done) { done = true; res(r); } };
    const req = lib.request({ method: o.method || 'GET', hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80), path: u.pathname + u.search, headers, rejectUnauthorized: false, timeout: o.timeout || 8000 }, r => {
      const ch = [];
      r.on('data', d => ch.push(d));
      r.on('end', () => fin({ status: r.statusCode, location: r.headers.location || '', b64: Buffer.concat(ch).toString('base64') }));
      r.on('error', e => fin({ error: String(e.message || e) }));
    });
    req.on('timeout', () => { req.destroy(); fin({ error: 'Zeitüberschreitung' }); });
    req.on('error', e => fin({ error: String(e.message || e) }));
    if (body) req.write(body);
    req.end();
  });
}

function localPrefixes() {
  const out = [];
  const ifs = os.networkInterfaces();
  for (const k of Object.keys(ifs)) for (const a of ifs[k] || []) {
    if (a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) out.push(a.address.split('.').slice(0, 3).join('.'));
  }
  return [...new Set(out)];
}

async function find(extraPrefixes) {
  const prefixes = [...new Set([...localPrefixes(), ...(extraPrefixes || [])])];
  const found = [];
  const jobs = [];
  for (const p of prefixes) for (let i = 1; i < 255; i++) jobs.push(p + '.' + i);
  let idx = 0;
  const worker = async () => {
    while (idx < jobs.length) {
      const ip = jobs[idx++];
      let r = { status: 0 };
      for (const o of ['http://' + ip, 'https://' + ip]) {
        r = await request({ url: o + '/eSCL/ScannerCapabilities', timeout: 900 });
        if (r.status === 200) break;
      }
      if (r.status === 200) {
        const t = Buffer.from(r.b64, 'base64').toString('utf8');
        if (/ScannerCapabilities/.test(t)) {
          const m = /<pwg:MakeAndModel>([^<]*)</.exec(t);
          found.push({ ip, name: m ? m[1] : ip });
        }
      }
    }
  };
  await Promise.all(Array.from({ length: 64 }, worker));
  return found;
}

module.exports = { request, find, localPrefixes };
