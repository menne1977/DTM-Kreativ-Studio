// ---------- Offline-KI für Windows und Mac (ONNX Runtime im Hauptprozess) ----------
// Modelle: Hochskalieren (Real-ESRGAN, mitgeliefert), Objekt entfernen (LaMa),
// Hintergrund entfernen (IS-Net), Bild erzeugen (SD-Turbo). Große Modelle werden
// beim ersten Benutzen einmal geladen und liegen danach im Benutzerordner.
const { app, ipcMain, net, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

let ORT = null;
function ort() {
  if (ORT === null) {
    try { ORT = require('onnxruntime-node'); } catch (e) { ORT = false; ORT_ERR = String(e && e.message || e); }
  }
  if (!ORT) throw new Error('KI-Laufzeit (onnxruntime) nicht verfügbar: ' + ORT_ERR);
  return ORT;
}
let ORT_ERR = '';

const HF = 'https://huggingface.co/';
const SDR = HF + 'Heliosoph/sd-turbo-onnx/resolve/main/';
const MODELS = {
  lama: { files: [['lama/lama_fp32.onnx', HF + 'Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx', 208e6]] },
  rmbg: { files: [['rmbg/isnet-general-use.onnx', 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx', 179e6]] },
  sd: {
    files: [
      ['sd/tokenizer/vocab.json', SDR + 'tokenizer/vocab.json', 1.1e6],
      ['sd/tokenizer/merges.txt', SDR + 'tokenizer/merges.txt', 0.57e6],
      ['sd/vae_decoder/model.onnx', SDR + 'vae_decoder/model.onnx', 198e6],
      ['sd/text_encoder/model.onnx', SDR + 'text_encoder/model.onnx', 1.36e9],
      ['sd/unet/model.onnx', SDR + 'unet/model.onnx', 1.1e6],
      ['sd/unet/model.onnx_data', SDR + 'unet/model.onnx_data', 3.46e9]
    ]
  }
};

const root = () => path.join(app.getPath('userData'), 'ki-modelle');
const bundled = () => app.isPackaged ? path.join(process.resourcesPath, 'models') : path.join(__dirname, 'models');
const cfgFile = () => path.join(root(), 'einstellungen.json');
let CFG = null;
function cfg() { if (CFG) return CFG; try { CFG = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch (e) { CFG = {}; } CFG.ep = CFG.ep || 'auto'; return CFG; }
function saveCfg() { try { fs.mkdirSync(root(), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify(CFG)); } catch (e) {} }

function fsize(p) { try { return fs.statSync(p).size; } catch (e) { return -1; } }
function installed(name) { return MODELS[name].files.every(f => fsize(path.join(root(), f[0])) > 0); }
function upscaleOk() { return ['foto', 'foto_details', 'zeichnung'].every(m => fsize(path.join(bundled(), m + '.onnx')) > 0); }

// ---------- Sitzungen (Grafikkarte, sonst Prozessor) ----------
const SESS = new Map();
let lastEp = '';
function epChain() {
  const m = cfg().ep;
  if (m === 'cpu') return ['cpu'];
  if (process.platform === 'win32') return ['dml', 'cpu'];
  if (process.platform === 'darwin' && m === 'gpu') return ['coreml', 'cpu'];
  return ['cpu'];
}
async function session(key, file, forceCpu) {
  const k = key + (forceCpu ? ':cpu' : '');
  if (SESS.has(k)) return SESS.get(k);
  const O = ort();
  let err = null;
  for (const ep of forceCpu ? ['cpu'] : epChain()) {
    const opt = { executionProviders: [ep], graphOptimizationLevel: 'all' };
    if (ep === 'dml') { opt.enableMemPattern = false; opt.executionMode = 'sequential'; }
    if (ep === 'cpu') opt.intraOpNumThreads = Math.max(1, Math.min(16, os.cpus().length));
    try {
      const s = await O.InferenceSession.create(file, opt);
      const v = { s, ep };
      SESS.set(k, v); lastEp = ep;
      return v;
    } catch (e) { err = e; }
  }
  const em = String(err && err.message || err);
  // Beschädigte Modelldatei (z. B. unvollständig geladen): löschen, damit sie sauber neu geladen wird
  if (/Protobuf|parsing failed|Invalid (ONNX )?model|ModelProto|external data|Failed to load external/i.test(em)) {
    let removed = false;
    try {
      const rt = path.resolve(root()), fp = path.resolve(file);
      if (fp.startsWith(rt + path.sep)) {
        for (const p of [fp, fp + '_data', fp + '.part']) { try { if (fs.existsSync(p)) { fs.rmSync(p, { force: true }); removed = true; } } catch (x) {} }
      }
    } catch (x) {}
    throw new Error(removed
      ? 'Die Modelldatei „' + path.basename(path.dirname(file)) + '/' + path.basename(file) + '“ war beschädigt (Download unvollständig) und wurde gelöscht. Bitte unter Extras → Offline-KI das Modell „Bild erzeugen“ erneut laden.'
      : 'Modell konnte nicht geladen werden: ' + em);
  }
  throw new Error('Modell konnte nicht geladen werden: ' + em);
}
async function releaseAll() {
  for (const v of SESS.values()) { try { await v.s.release(); } catch (e) {} }
  SESS.clear();
}
let idleT = null;
function touch() { clearTimeout(idleT); idleT = setTimeout(releaseAll, 10 * 60 * 1000); if (idleT.unref) idleT.unref(); }
// Läuft ein Modell auf der Grafikkarte nicht, wird es einmal auf dem Prozessor wiederholt.
async function runSafe(key, file, feeds) {
  touch();
  const v = await session(key, file);
  try { return await v.s.run(feeds); } catch (e) {
    if (v.ep === 'cpu' || inputErr(e)) throw e;
    const c = await session(key, file, true); lastEp = 'cpu';
    return await c.s.run(feeds);
  }
}
const inputErr = e => /type|Unexpected input data|data type|tensor\(|rank|dims|shape|Invalid (input|argument)/i.test(String(e && e.message || e));
const T = (type, data, dims) => new (ort().Tensor)(type, data, dims);
function inType(s, name) {
  try { const m = (s.inputMetadata || []).find(x => x.name === name); if (m && m.type) return m.type; } catch (e) {}
  return null;
}
// Probiert Datentypen nacheinander, merkt sich den passenden
const FLEX = {};
async function runFlex(key, file, variants) {
  touch();
  const v = await session(key, file);
  const order = FLEX[key] != null ? [FLEX[key], ...variants.keys()].filter((x, i, a) => a.indexOf(x) === i) : [...variants.keys()];
  let err = null;
  for (const i of order) {
    try { const r = await runSafe(key, file, variants[i](v.s)); FLEX[key] = i; return r; } catch (e) { err = e; if (!inputErr(e)) throw e; }
  }
  throw err;
}

// ---------- Herunterladen (mit Fortsetzen) ----------
const DL = {};
// Erwartete Größe und Prüfsumme (Hugging Face liefert sie im Kopf der ersten Antwort)
async function expectInfo(url) {
  try {
    const h = await net.fetch(url, { method: 'HEAD', redirect: 'manual' });
    const size = +(h.headers.get('x-linked-size') || 0) || 0;
    let sha = (h.headers.get('x-linked-etag') || '').replace(/"/g, '');
    if (!/^[0-9a-f]{64}$/i.test(sha)) sha = '';
    return { size, sha: sha.toLowerCase() };
  } catch (e) { return { size: 0, sha: '' }; }
}
function sha256File(p) {
  return new Promise((res, rej) => {
    const h = require('crypto').createHash('sha256'), st = fs.createReadStream(p);
    st.on('data', d => h.update(d)); st.on('error', rej); st.on('end', () => res(h.digest('hex')));
  });
}
async function download(name, send) {
  const M = MODELS[name]; if (!M) throw new Error('Unbekanntes Modell');
  const ac = new AbortController(); DL[name] = ac;
  const total = M.files.reduce((a, f) => a + f[2], 0);
  let base = 0;
  try {
    for (const [rel, url, est] of M.files) {
      const dst = path.join(root(), rel), part = dst + '.part';
      if (fsize(dst) > 0) { base += est; continue; }
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      const exp = await expectInfo(url);
      let have = Math.max(0, fsize(part));
      const headers = have > 0 ? { Range: 'bytes=' + have + '-' } : {};
      const r = await net.fetch(url, { headers, signal: ac.signal });
      if (!(r.status === 200 || r.status === 206)) throw new Error('Download fehlgeschlagen (HTTP ' + r.status + ') bei ' + rel);
      if (r.status === 200) have = 0;
      const len = +r.headers.get('content-length') || 0;
      const fileTotal = len ? len + have : est;
      const ws = fs.createWriteStream(part, { flags: have > 0 ? 'a' : 'w' });
      const rd = r.body.getReader();
      let got = have, t = 0;
      try {
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          if (!ws.write(Buffer.from(value))) await new Promise(res => ws.once('drain', res));
          got += value.length;
          const now = Date.now();
          if (now - t > 400) { t = now; send({ type: 'dl', model: name, file: rel, done: base + got * (est / fileTotal), total }); }
        }
      } finally { await new Promise(res => ws.end(res)); }
      if (len && got < fileTotal) throw new Error('Download unvollständig – bitte erneut starten (wird fortgesetzt)');
      if (exp.size && fsize(part) !== exp.size) { const hv = fsize(part); try { fs.rmSync(part, { force: true }); } catch (x) {} throw new Error('Download unvollständig (' + hv + ' von ' + exp.size + ' Byte) – bitte erneut starten'); }
      if (exp.sha) {
        send({ type: 'dl', model: name, file: rel + ' (prüfen …)', done: base + est, total });
        const got256 = await sha256File(part);
        if (got256 !== exp.sha) { try { fs.rmSync(part, { force: true }); } catch (x) {} throw new Error('Datei ' + rel + ' ist beschädigt (Prüfsumme falsch) und wurde verworfen – bitte erneut laden'); }
      }
      fs.renameSync(part, dst);
      base += est;
    }
    send({ type: 'dl', model: name, done: total, total, fin: true });
    return { ok: true };
  } catch (e) {
    const m = ac.signal.aborted ? 'Abgebrochen' : String(e && e.message || e);
    send({ type: 'dl', model: name, error: m });
    return { error: m };
  } finally { delete DL[name]; }
}

// ---------- Hilfen ----------
let CANCEL = false;
const chk = () => { if (CANCEL) throw new Error('Abgebrochen'); };
const pause = () => new Promise(r => setImmediate(r));

// ---------- Hochskalieren (Real-ESRGAN, Kacheln) ----------
async function upscale(o, send) {
  const { w, h, model } = o, scale = o.scale === 4 ? 4 : 2;
  const src = new Uint8Array(o.rgba.buffer || o.rgba, o.rgba.byteOffset || 0, w * h * 4);
  const file = path.join(bundled(), (model || 'foto') + '.onnx');
  if (fsize(file) <= 0) throw new Error('Hochskalier-Modell fehlt');
  const ow = w * scale, oh = h * scale;
  const out = new Uint8Array(ow * oh * 4);
  let alpha = false; for (let i = 3; i < src.length; i += 4) if (src[i] !== 255) { alpha = true; break; }
  const v = await session('up:' + model, file);
  const TS = v.ep === 'cpu' ? 128 : 256, P = 8;
  const tx = Math.ceil(w / TS), ty = Math.ceil(h / TS), total = tx * ty;
  let done = 0; const t0 = Date.now();
  for (let by = 0; by < ty; by++) for (let bx = 0; bx < tx; bx++) {
    chk();
    const x0 = bx * TS, y0 = by * TS, x1 = Math.min(w, x0 + TS), y1 = Math.min(h, y0 + TS);
    const px0 = Math.max(0, x0 - P), py0 = Math.max(0, y0 - P), px1 = Math.min(w, x1 + P), py1 = Math.min(h, y1 + P);
    const tw = px1 - px0, th = py1 - py0, pl = tw * th;
    const inp = new Float32Array(3 * pl);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const s = ((py0 + y) * w + px0 + x) * 4, d = y * tw + x;
      inp[d] = src[s] / 255; inp[pl + d] = src[s + 1] / 255; inp[2 * pl + d] = src[s + 2] / 255;
    }
    const r = await runSafe('up:' + model, file, { [v.s.inputNames[0]]: T('float32', inp, [1, 3, th, tw]) });
    const od = r[v.s.outputNames[0]].data;
    const W4 = tw * 4, P4 = W4 * th * 4;
    for (let oy = y0 * scale; oy < y1 * scale; oy++) for (let ox = x0 * scale; ox < x1 * scale; ox++) {
      let R, G, B;
      if (scale === 4) {
        const k = ((y0 - py0) * 4 + (oy - y0 * 4)) * W4 + (x0 - px0) * 4 + (ox - x0 * 4);
        R = od[k]; G = od[P4 + k]; B = od[2 * P4 + k];
      } else {
        const k = ((y0 - py0) * 2 + (oy - y0 * 2)) * 2 * W4 + ((x0 - px0) * 2 + (ox - x0 * 2)) * 2;
        R = (od[k] + od[k + 1] + od[k + W4] + od[k + W4 + 1]) / 4;
        G = (od[P4 + k] + od[P4 + k + 1] + od[P4 + k + W4] + od[P4 + k + W4 + 1]) / 4;
        B = (od[2 * P4 + k] + od[2 * P4 + k + 1] + od[2 * P4 + k + W4] + od[2 * P4 + k + W4 + 1]) / 4;
      }
      const q = (oy * ow + ox) * 4;
      out[q] = Math.max(0, Math.min(255, Math.round(R * 255)));
      out[q + 1] = Math.max(0, Math.min(255, Math.round(G * 255)));
      out[q + 2] = Math.max(0, Math.min(255, Math.round(B * 255)));
      let a = 255;
      if (alpha) {
        const fx = (ox + .5) / scale - .5, fy = (oy + .5) / scale - .5, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
        const xa = Math.max(0, Math.min(w - 1, ix)), xb = Math.max(0, Math.min(w - 1, ix + 1)), ya = Math.max(0, Math.min(h - 1, iy)), yb = Math.max(0, Math.min(h - 1, iy + 1));
        a = Math.round(src[(ya * w + xa) * 4 + 3] * (1 - ax) * (1 - ay) + src[(ya * w + xb) * 4 + 3] * ax * (1 - ay) + src[(yb * w + xa) * 4 + 3] * (1 - ax) * ay + src[(yb * w + xb) * 4 + 3] * ax * ay);
      }
      out[q + 3] = a;
    }
    done++;
    const el = (Date.now() - t0) / 1000;
    send({ type: 'run', text: 'KI vergrößert … ' + done + ' / ' + total + ' Kacheln' + (done < total ? ' · noch ca. ' + fmt(el / done * (total - done)) : ''), done, total });
    await pause();
  }
  return { rgba: out, w: ow, h: oh };
}
const fmt = s => s < 60 ? Math.max(1, Math.round(s)) + ' s' : Math.round(s / 60) + ' min';

// ---------- Objekt entfernen (LaMa, 512 × 512) ----------
async function lama(o) {
  const file = path.join(root(), MODELS.lama.files[0][0]);
  if (!installed('lama')) throw new Error('Das Modell „Objekt entfernen“ ist noch nicht geladen (Extras → Offline-KI).');
  const N = 512, pl = N * N, src = o.rgba, m = o.mask;
  const img = new Float32Array(3 * pl), msk = new Float32Array(pl);
  for (let i = 0; i < pl; i++) { img[i] = src[i * 4] / 255; img[pl + i] = src[i * 4 + 1] / 255; img[2 * pl + i] = src[i * 4 + 2] / 255; msk[i] = m[i] > 127 ? 1 : 0; }
  const v = await session('lama', file);
  const names = v.s.inputNames, mn = names.find(n => /mask/i.test(n)) || names[1], inn = names.find(n => n !== mn) || names[0];
  const r = await runSafe('lama', file, { [inn]: T('float32', img, [1, 3, N, N]), [mn]: T('float32', msk, [1, 1, N, N]) });
  const od = r[v.s.outputNames[0]].data;
  let mx = 0; for (let i = 0; i < od.length; i += 97) if (od[i] > mx) mx = od[i];
  const k = mx > 2 ? 1 : 255;
  const out = new Uint8Array(pl * 4);
  for (let i = 0; i < pl; i++) {
    out[i * 4] = Math.max(0, Math.min(255, Math.round(od[i] * k)));
    out[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(od[pl + i] * k)));
    out[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(od[2 * pl + i] * k)));
    out[i * 4 + 3] = 255;
  }
  return { rgba: out };
}

// ---------- Hintergrund entfernen (IS-Net, 1024 × 1024) ----------
async function rmbg(o) {
  const file = path.join(root(), MODELS.rmbg.files[0][0]);
  if (!installed('rmbg')) throw new Error('Das Modell „Hintergrund entfernen“ ist noch nicht geladen (Extras → Offline-KI).');
  const N = 1024, pl = N * N, src = o.rgba;
  let mx = 1; for (let i = 0; i < pl * 4; i++) if ((i & 3) !== 3 && src[i] > mx) mx = src[i];
  const inp = new Float32Array(3 * pl);
  for (let i = 0; i < pl; i++) { inp[i] = src[i * 4] / mx - .5; inp[pl + i] = src[i * 4 + 1] / mx - .5; inp[2 * pl + i] = src[i * 4 + 2] / mx - .5; }
  const v = await session('rmbg', file);
  const r = await runSafe('rmbg', file, { [v.s.inputNames[0]]: T('float32', inp, [1, 3, N, N]) });
  const od = r[v.s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < pl; i++) { const x = od[i]; if (x < lo) lo = x; if (x > hi) hi = x; }
  const sc = hi > lo ? 255 / (hi - lo) : 0, a = new Uint8Array(pl);
  for (let i = 0; i < pl; i++) a[i] = Math.round((od[i] - lo) * sc);
  return { alpha: a };
}

// ---------- Bild erzeugen (SD-Turbo) ----------
function bytesToUnicode() {
  const bs = []; for (let i = 33; i <= 126; i++) bs.push(i); for (let i = 161; i <= 172; i++) bs.push(i); for (let i = 174; i <= 255; i++) bs.push(i);
  const cs = bs.slice(); let n = 0;
  for (let b = 0; b < 256; b++) if (!bs.includes(b)) { bs.push(b); cs.push(256 + n); n++; }
  const m = {}; bs.forEach((b, i) => { m[b] = String.fromCharCode(cs[i]); }); return m;
}
class ClipTokenizer {
  constructor(vocab, merges) {
    this.enc = vocab; this.ranks = new Map();
    const lines = merges.split(/\r?\n/).filter(l => l && !l.startsWith('#version'));
    lines.forEach((l, i) => this.ranks.set(l, i));
    this.be = bytesToUnicode(); this.cache = new Map();
    this.pat = /<\|startoftext\|>|<\|endoftext\|>|'s|'t|'re|'ve|'m|'ll|'d|[\p{L}]+|[\p{N}]|[^\s\p{L}\p{N}]+/giu;
    this.bos = vocab['<|startoftext|>']; this.eos = vocab['<|endoftext|>'];
    this.pad = vocab['!'] != null ? vocab['!'] : this.eos;
  }
  bpe(tok) {
    if (this.cache.has(tok)) return this.cache.get(tok);
    let word = [...tok]; word[word.length - 1] += '</w>';
    for (;;) {
      let best = null, br = Infinity;
      for (let i = 0; i < word.length - 1; i++) { const r = this.ranks.get(word[i] + ' ' + word[i + 1]); if (r !== undefined && r < br) { br = r; best = i; } }
      if (best === null) break;
      const a = word[best], b = word[best + 1], nw = [];
      for (let i = 0; i < word.length; i++) { if (i < word.length - 1 && word[i] === a && word[i + 1] === b) { nw.push(a + b); i++; } else nw.push(word[i]); }
      word = nw; if (word.length === 1) break;
    }
    this.cache.set(tok, word); return word;
  }
  encode(text, len = 77) {
    text = String(text).replace(/\s+/g, ' ').trim().toLowerCase();
    const ids = [this.bos];
    for (const m of text.matchAll(this.pat)) {
      const t = [...Buffer.from(m[0], 'utf8')].map(b => this.be[b]).join('');
      for (const p of this.bpe(t)) { const id = this.enc[p]; if (id !== undefined) ids.push(id); }
    }
    const out = ids.slice(0, len - 1); out.push(this.eos);
    while (out.length < len) out.push(this.pad);
    return out;
  }
}
let TOK = null;
function tokenizer() {
  if (TOK) return TOK;
  const d = path.join(root(), 'sd', 'tokenizer');
  TOK = new ClipTokenizer(JSON.parse(fs.readFileSync(path.join(d, 'vocab.json'), 'utf8')), fs.readFileSync(path.join(d, 'merges.txt'), 'utf8'));
  return TOK;
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function randn(n, seed) { const r = rng(seed), o = new Float32Array(n); for (let i = 0; i < n; i += 2) { const u = Math.max(1e-12, r()), v = r(), m = Math.sqrt(-2 * Math.log(u)); o[i] = m * Math.cos(2 * Math.PI * v); if (i + 1 < n) o[i + 1] = m * Math.sin(2 * Math.PI * v); } return o; }
// Euler-Schritte wie im Diffusers-Scheduler (trailing, epsilon)
function eulerPlan(steps) {
  const ac = []; let p = 1;
  const b0 = Math.sqrt(0.00085), b1 = Math.sqrt(0.012);
  for (let i = 0; i < 1000; i++) { const b = Math.pow(b0 + (b1 - b0) * i / 999, 2); p *= (1 - b); ac.push(p); }
  const ts = []; for (let i = 0; i < steps; i++) ts.push(Math.round(1000 - i * 1000 / steps) - 1);
  const sig = ts.map(t => Math.sqrt((1 - ac[t]) / ac[t])); sig.push(0);
  return { ts, sig };
}
const SDF = f => path.join(root(), 'sd', f);
async function sdGen(o, send) {
  if (!installed('sd')) throw new Error('Das Modell „Bild erzeugen“ ist noch nicht geladen (Extras → Offline-KI).');
  const steps = Math.max(1, Math.min(8, o.steps | 0 || 1));
  const W = Math.max(256, Math.min(1024, Math.round((o.w || 512) / 64) * 64)), Hh = Math.max(256, Math.min(1024, Math.round((o.h || 512) / 64) * 64));
  const lw = W / 8, lh = Hh / 8, n = 4 * lw * lh;
  const seed = (o.seed == null || o.seed < 0) ? Math.floor(Math.random() * 2147483647) : o.seed | 0;
  send({ type: 'run', text: 'Text wird verstanden …' });
  const ids = tokenizer().encode(o.prompt || '');
  const te = SDF('text_encoder/model.onnx');
  const tr = await runFlex('sd:te', te, [
    s => ({ [s.inputNames[0]]: T('int32', Int32Array.from(ids), [1, 77]) }),
    s => ({ [s.inputNames[0]]: T('int64', BigInt64Array.from(ids.map(BigInt)), [1, 77]) })
  ]);
  const tes = SESS.get('sd:te') || SESS.get('sd:te:cpu');
  const hidden = tr['last_hidden_state'] || tr[tes.s.outputNames[0]];
  chk();
  const { ts, sig } = eulerPlan(steps);
  let lat = randn(n, seed); for (let i = 0; i < n; i++) lat[i] *= sig[0];
  const un = SDF('unet/model.onnx');
  for (let k = 0; k < steps; k++) {
    chk();
    send({ type: 'run', text: 'Bild entsteht … Schritt ' + (k + 1) + ' / ' + steps + (lastEp ? ' (' + epName(lastEp) + ')' : ''), done: k, total: steps });
    const s = sig[k], c = 1 / Math.sqrt(s * s + 1), inp = new Float32Array(n);
    for (let i = 0; i < n; i++) inp[i] = lat[i] * c;
    const t = ts[k];
    const feeds = (s2, tt) => {
      const nm = s2.inputNames, f = {};
      const sn = nm.find(x => /sample/i.test(x) && !/encoder/i.test(x)) || nm[0];
      const tn = nm.find(x => /time/i.test(x)) || nm[1];
      const en = nm.find(x => /encoder|hidden/i.test(x)) || nm[2];
      f[sn] = T('float32', inp, [1, 4, lh, lw]); f[tn] = tt; f[en] = hidden;
      return f;
    };
    const ur = await runFlex('sd:unet', un, [
      s2 => feeds(s2, T('int64', BigInt64Array.from([BigInt(t)]), [1])),
      s2 => feeds(s2, T('float32', Float32Array.from([t]), [1])),
      s2 => feeds(s2, T('float32', Float32Array.from([t]), [])),
      s2 => feeds(s2, T('int64', BigInt64Array.from([BigInt(t)]), []))
    ]);
    const us = SESS.get('sd:unet') || SESS.get('sd:unet:cpu');
    const eps = ur[us.s.outputNames[0]].data;
    const dt = sig[k + 1] - s;
    for (let i = 0; i < n; i++) lat[i] += eps[i] * dt;
    await pause();
  }
  chk();
  send({ type: 'run', text: 'Bild wird fertig gerechnet …' });
  const vd = SDF('vae_decoder/model.onnx');
  const lz = new Float32Array(n); for (let i = 0; i < n; i++) lz[i] = lat[i] / 0.18215;
  const vv = await session('sd:vae', vd);
  const vr = await runSafe('sd:vae', vd, { [vv.s.inputNames[0]]: T('float32', lz, [1, 4, lh, lw]) });
  const im = vr[vv.s.outputNames[0]].data, pl = W * Hh, out = new Uint8Array(pl * 4);
  for (let i = 0; i < pl; i++) for (let c2 = 0; c2 < 3; c2++) out[i * 4 + c2] = Math.max(0, Math.min(255, Math.round((im[c2 * pl + i] / 2 + .5) * 255)));
  for (let i = 0; i < pl; i++) out[i * 4 + 3] = 255;
  return { rgba: out, w: W, h: Hh, seed };
}
const epName = e => e === 'dml' ? 'Grafikkarte' : e === 'coreml' ? 'Apple Neural Engine' : 'Prozessor';

// ---------- IPC ----------
function register() {
  ipcMain.handle('dtm:aiStatus', async () => {
    let rt = true, rtErr = '';
    try { ort(); } catch (e) { rt = false; rtErr = String(e.message || e); }
    const m = {};
    for (const k of Object.keys(MODELS)) m[k] = { ok: installed(k), size: MODELS[k].files.reduce((a, f) => a + f[2], 0), loading: !!DL[k] };
    m.upscale = { ok: upscaleOk(), size: 12e6, bundled: true };
    return { runtime: rt, runtimeError: rtErr, models: m, ep: cfg().ep, lastEp, lastEpName: lastEp ? epName(lastEp) : '', platform: process.platform, ram: os.totalmem(), dir: root() };
  });
  ipcMain.handle('dtm:aiDownload', (e, name) => download(name, d => { try { e.sender.send('dtm:aiEvt', d); } catch (x) {} }));
  ipcMain.handle('dtm:aiCancel', () => { CANCEL = true; for (const k in DL) DL[k].abort(); return true; });
  ipcMain.handle('dtm:aiDelete', async (e, name) => {
    await releaseAll(); if (name === 'sd') TOK = null;
    for (const f of (MODELS[name] || { files: [] }).files) { for (const p of [f[0], f[0] + '.part']) { try { fs.rmSync(path.join(root(), p), { force: true }); } catch (x) {} } }
    return true;
  });
  ipcMain.handle('dtm:aiSet', async (e, o) => { cfg(); if (o && o.ep) CFG.ep = o.ep; saveCfg(); await releaseAll(); return cfg(); });
  ipcMain.handle('dtm:aiOpenDir', () => { fs.mkdirSync(root(), { recursive: true }); return shell.openPath(root()); });
  ipcMain.handle('dtm:aiRun', async (e, o) => {
    CANCEL = false;
    const send = d => { try { e.sender.send('dtm:aiEvt', d); } catch (x) {} };
    try {
      let r;
      if (o.task === 'upscale') r = await upscale(o, send);
      else if (o.task === 'lama') r = await lama(o);
      else if (o.task === 'rmbg') r = await rmbg(o);
      else if (o.task === 'sd') r = await sdGen(o, send);
      else throw new Error('Unbekannte Aufgabe');
      r.ep = lastEp; r.epName = epName(lastEp);
      return r;
    } catch (err) { return { error: String(err && err.message || err) }; }
  });
}

module.exports = { register, ClipTokenizer, eulerPlan, randn, _int: { upscale, lama, rmbg, sdGen, setOrt: o => { ORT = o; }, setRoot: f => { module.exports._root = f; } } };
