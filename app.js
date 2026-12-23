'use strict';
(() => {
// ---------------------------------------------------------------- utils
const $ = (s, el = document) => el.querySelector(s);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function fmtTime(t, dec = 1) {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(dec).padStart(dec ? 3 + dec : 2, '0')}`;
}
function parseTime(str) {
  str = String(str).trim();
  if (!str) return NaN;
  const parts = str.split(':').map(Number);
  if (parts.some(p => isNaN(p))) return NaN;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}
function fmtAgo(ts) {
  const d = new Date(ts), now = new Date();
  const mins = (now - d) / 60000;
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${Math.floor(mins)} min ago`;
  const hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return `Today ${hm}`;
  if (diff === 1) return `Yesterday ${hm}`;
  return `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${hm}`;
}
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  return isNaN(d) ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3800);
}
function armed(btn, label, fn) {
  if (btn.dataset.armed) {
    delete btn.dataset.armed;
    btn.textContent = btn.dataset.label;
    fn();
    return;
  }
  btn.dataset.label = btn.textContent;
  btn.dataset.armed = '1';
  btn.textContent = label;
  setTimeout(() => {
    if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; }
  }, 3500);
}
function sizeCanvas(c) {
  const w = c.clientWidth, h = c.clientHeight, dpr = window.devicePixelRatio || 1;
  if (!w || !h) return null;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h };
}

// ---------------------------------------------------------------- storage
const Store = (() => {
  const mem = { items: new Map(), files: new Map(), takes: new Map() };
  let dbp = null, ok = true;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(res => {
      try {
        const r = indexedDB.open('shadow-booth', 1);
        r.onupgradeneeded = () => {
          for (const n of ['items', 'files', 'takes']) {
            if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' });
          }
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => { ok = false; res(null); };
      } catch { ok = false; res(null); }
    });
    return dbp;
  }
  const wrap = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function os(name, mode) {
    const db = await open();
    return db ? db.transaction(name, mode).objectStore(name) : null;
  }
  return {
    get persistent() { return ok; },
    async all(name) { const s = await os(name, 'readonly'); return s ? wrap(s.getAll()) : [...mem[name].values()]; },
    async put(name, v) { const s = await os(name, 'readwrite'); if (!s) { mem[name].set(v.id, v); return; } return wrap(s.put(v)); },
    async del(name, id) { const s = await os(name, 'readwrite'); if (!s) { mem[name].delete(id); return; } return wrap(s.delete(id)); },
  };
})();
const Prefs = {
  get(k, d) { try { const v = localStorage.getItem('sb:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sb:' + k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};

// ---------------------------------------------------------------- analysis
// Everything is analysed as 16 kHz mono: 10 ms hops, a YIN pitch tracker for 70–450 Hz.
const SR = 16000, HOP = 160, WIN = 384, FMIN = 70, FMAX = 450;
const HOP_S = HOP / SR;

function yin(x, off, W, sr, d) {
  const tauMin = Math.floor(sr / FMAX);
  const tauMax = Math.min(Math.floor(sr / FMIN), d.length - 2);
  if (off + W + tauMax + 1 > x.length) return 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const v = x[off + i] - x[off + i + tau]; s += v * v; }
    d[tau] = s;
  }
  d[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) { run += d[tau]; d[tau] = run > 0 ? d[tau] * tau / run : 1; }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (d[t] < 0.15) {
      while (t + 1 <= tauMax && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return 0;
  const a = d[tau - 1], b = d[tau], c = d[tau + 1];
  const den = a + c - 2 * b;
  return sr / (den > 0 ? tau + (a - c) / (2 * den) : tau);
}

// Turn runs of `value` shorter than `maxLen` into the other value. Gaps (value 0) only count when inside speech.
function fillRuns(mask, value, maxLen) {
  const n = mask.length;
  let i = 0;
  while (i < n) {
    if (mask[i] !== value) { i++; continue; }
    let j = i;
    while (j < n && mask[j] === value) j++;
    const inside = value === 1 || (i > 0 && j < n);
    if (inside && j - i < maxLen) mask.fill(1 - value, i, j);
    i = j;
  }
}

function cleanPitch(hz) {
  const n = hz.length;
  let i = 0;
  while (i < n) {
    if (!hz[i]) { i++; continue; }
    let j = i;
    while (j < n && hz[j] > 0) j++;
    if (j - i < 4) hz.fill(0, i, j);
    i = j;
  }
  const v = [];
  for (let k = 0; k < n; k++) if (hz[k] > 0) v.push(hz[k]);
  if (!v.length) return 0;
  v.sort((a, b) => a - b);
  const med = v[v.length >> 1];
  for (let k = 0; k < n; k++) {
    let f = hz[k];
    if (!f) continue;
    if (f > med * 1.85) f /= 2;
    else if (f < med * 0.54) f *= 2;
    if (f > med * 2.2 || f < med * 0.45) f = 0;
    hz[k] = f;
  }
  const out = Float32Array.from(hz);
  for (let k = 0; k < n; k++) {
    if (!hz[k]) continue;
    const w = [];
    for (let m = k - 2; m <= k + 2; m++) if (m >= 0 && m < n && hz[m] > 0) w.push(hz[m]);
    w.sort((a, b) => a - b);
    out[k] = w[w.length >> 1];
  }
  hz.set(out);
  const v2 = [];
  for (let k = 0; k < n; k++) if (hz[k] > 0) v2.push(hz[k]);
  v2.sort((a, b) => a - b);
  return v2.length ? v2[v2.length >> 1] : 0;
}

const pct = (sorted, p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))] : 0;

function analyzeSamples(x, text = '') {
  const tauMax = Math.floor(SR / FMIN);
  const n = Math.max(0, Math.floor((x.length - WIN - tauMax - 2) / HOP));
  const db = new Float32Array(n), hz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const off = i * HOP;
    let s = 0;
    for (let j = 0; j < WIN; j++) { const v = x[off + j]; s += v * v; }
    db[i] = 10 * Math.log10(s / WIN + 1e-12);
  }
  const sorted = Float32Array.from(db).sort();
  const floor = pct(sorted, 0.05), peak = pct(sorted, 0.98);
  const thr = Math.max(peak - 30, Math.min(floor + 10, peak - 20));
  const act = new Uint8Array(n);
  for (let i = 0; i < n; i++) act[i] = db[i] > thr ? 1 : 0;
  fillRuns(act, 0, 12);
  fillRuns(act, 1, 5);
  let first = -1, last = -1;
  for (let i = 0; i < n; i++) if (act[i]) { if (first < 0) first = i; last = i; }
  const scratch = new Float32Array(tauMax + 3);
  if (first >= 0) {
    for (let i = first; i <= last; i++) if (act[i] && db[i] > thr + 3) hz[i] = yin(x, i * HOP, WIN, SR, scratch);
  }
  const medianHz = cleanPitch(hz);

  const st = [];
  if (medianHz) for (let i = 0; i < n; i++) if (hz[i] > 0) st.push(12 * Math.log2(hz[i] / medianHz));
  st.sort((a, b) => a - b);
  const mean = st.reduce((a, b) => a + b, 0) / (st.length || 1);
  const stdSt = Math.sqrt(st.reduce((a, b) => a + (b - mean) ** 2, 0) / (st.length || 1));

  const pauses = [];
  const actDb = [];
  if (first >= 0) {
    let i = first;
    while (i <= last) {
      if (act[i]) { actDb.push(db[i]); i++; continue; }
      let j = i;
      while (j <= last && !act[j]) j++;
      if (j - i >= 25) pauses.push([i * HOP_S, j * HOP_S]);
      i = j;
    }
  }
  actDb.sort((a, b) => a - b);
  const span = first >= 0 ? (last - first + 1) * HOP_S : 0;
  const words = countWords(text);
  return {
    n, db, hz, act, thr, first, last, medianHz,
    dur: x.length / SR,
    firstS: first >= 0 ? first * HOP_S : 0,
    span,
    rangeSt: st.length ? pct(st, 0.9) - pct(st, 0.1) : 0,
    stdSt,
    pauses,
    pauseCount: pauses.length,
    longestPause: pauses.reduce((m, p) => Math.max(m, p[1] - p[0]), 0),
    dynDb: actDb.length ? pct(actDb, 0.9) - pct(actDb, 0.1) : 0,
    words,
    wpm: words && span > 0.8 ? words / (span / 60) : null,
    spoke: st.length > 20,
  };
}

function contourBins(an, nb) {
  const sum = new Float32Array(nb), cnt = new Uint16Array(nb);
  const len = an.last - an.first + 1;
  for (let i = an.first; i <= an.last; i++) {
    const f = an.hz[i];
    if (!f) continue;
    const b = Math.min(nb - 1, Math.floor((i - an.first) / len * nb));
    sum[b] += 12 * Math.log2(f / an.medianHz);
    cnt[b]++;
  }
  return Array.from(sum, (s, k) => cnt[k] ? s / cnt[k] : NaN);
}
// How closely the shape of your pitch follows the model's, over each voice's own speech span.
function melodyMatch(a, b) {
  if (!a?.spoke || !b?.spoke) return null;
  const NB = 48, A = contourBins(a, NB), B = contourBins(b, NB), xs = [], ys = [];
  for (let k = 0; k < NB; k++) if (isFinite(A[k]) && isFinite(B[k])) { xs.push(A[k]); ys.push(B[k]); }
  if (xs.length < 12) return null;
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ys.reduce((s, v) => s + v, 0) / ys.length;
  let sxy = 0, sxx = 0, syy = 0;
  for (let k = 0; k < xs.length; k++) { const dx = xs[k] - mx, dy = ys[k] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  if (!sxx || !syy) return null;
  return Math.round(Math.max(0, sxy / Math.sqrt(sxx * syy)) * 100);
}

async function decodeBlob(blob) {
  const ab = await blob.arrayBuffer();
  return new OfflineAudioContext(1, 1, 44100).decodeAudioData(ab);
}
async function to16k(buf) {
  const oac = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * SR)), SR);
  const src = oac.createBufferSource();
  src.buffer = buf;
  src.connect(oac.destination);
  src.start();
  return (await oac.startRendering()).getChannelData(0);
}
const samplesOf = async blob => to16k(await decodeBlob(blob));

const fileSamples = new Map();
function fileSamplesFor(file) {
  if (!fileSamples.has(file.id)) {
    fileSamples.set(file.id, samplesOf(file.blob).catch(e => { fileSamples.delete(file.id); throw e; }));
  }
  return fileSamples.get(file.id);
}

// ---------------------------------------------------------------- script notation
const plainText = s => String(s || '').replace(/\[[^\]]*\]/g, ' ').replace(/[*|↗↘]/g, ' ').replace(/\s+/g, ' ').trim();
const countWords = s => (plainText(s).match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) || []).length;
function expectedPauses(text) {
  const t = String(text || '').trim();
  if (!t.includes('|')) return null;
  const marks = (t.match(/\|+/g) || []).length;
  return /\|\s*$/.test(t) ? marks - 1 : marks;
}
function renderScript(text) {
  return esc(text)
    .replace(/\[([^\]]+)\]/g, '<span class="dir">$1</span>')
    .replace(/\*([^*]+)\*/g, '<strong class="stress">$1</strong>')
    .replace(/\|\|/g, '<span class="pz pz-long" title="Long pause">‖</span>')
    .replace(/\|/g, '<span class="pz" title="Short pause">|</span>')
    .replace(/↗/g, '<span class="pitch" title="Pitch rises">↗</span>')
    .replace(/↘/g, '<span class="pitch" title="Pitch falls">↘</span>');
}

// ---------------------------------------------------------------- state
const S = {
  items: [], files: [], takes: [],
  feed: null, videos: { custom: [], american: [], lessons: [], channel: [] }, american: [],
  lines: {}, ready: {}, known: {}, lessons: [], lessonsPending: false,
  wordHits: {}, hitCursor: {}, find: null, backTo: null, speaker: 'american', unitLessons: {}, view: 'target',
  target: null, review: null,
  speed: 1, mode: 'echo', loop: false, zoom: true,
  playing: false, busy: false, rec: null, roundState: 'idle', finishEarly: false,
  tab: 'videos',
};
const customDrills = () => S.items.filter(i => i.kind === 'drill');
const drills = () => [...window.SB_DRILLS, ...(window.SB_SOUNDS || []), ...customDrills()];
const findVideo = id => S.videos.custom.find(v => v.videoId === id) || S.videos.american.find(v => v.videoId === id) || S.videos.lessons.find(v => v.videoId === id)
  || S.videos.channel.find(v => v.videoId === id) || (S.known[id]?.title ? { videoId: id, ...S.known[id] } : undefined);
const targetKey = t => (t ? (t.type === 'drill' ? 'drill:' + t.drill.id : t.clipId) : null);
const takesFor = key => S.takes.filter(t => t.targetId === key).sort((a, b) => a.createdAt - b.createdAt);
function clipLabel(c) {
  const words = plainText(c.text).split(' ').filter(Boolean);
  if (words.length) return '“' + words.slice(0, 7).join(' ') + (words.length > 7 ? '…' : '') + '”';
  return 'Line at ' + fmtTime(c.start, 0);
}
function sourceTitle(t) {
  if (t.type === 'yt') return findVideo(t.videoId)?.title || t.videoTitle || 'YouTube video';
  if (t.type === 'file') return S.files.find(f => f.id === t.fileId)?.name || 'Local file';
  return t.drill.title;
}
function targetTitle(t) {
  if (t.type === 'drill') return t.drill.title;
  return t.clipId ? `${clipLabel(t)} · ${sourceTitle(t)}` : sourceTitle(t);
}
const targetText = t => (t.type === 'drill' ? t.drill.lines.join('\n') : t.text || '');
const isRachelVideo = id => S.videos.american.some(v => v.videoId === id) || /rachel.s english/i.test(findVideo(id)?.author || '');
const isVinhVideo = id => S.videos.lessons.some(v => v.videoId === id) || S.videos.channel.some(v => v.videoId === id)
  || /vinh giang/i.test(findVideo(id)?.author || '');
const modelObj = t => (modelName(t) === 'Model' ? 'the model' : modelName(t));
const modelPoss = t => (modelName(t) === 'Model' ? 'the model’s' : `${modelName(t)}’s`);
function modelName(t) {
  if (t.type === 'yt' && isVinhVideo(t.videoId)) return 'Vinh';
  if (t.type === 'yt' && isRachelVideo(t.videoId)) return 'Rachel';
  return 'Model';
}

// ---------------------------------------------------------------- player
const Player = {
  kind: null, yt: null, ytReadyP: null, ytVideo: null, ytOk: true, fileId: null,
  el: $('#file-player'),
  media() { return this.kind === 'file' || this.kind === 'drill'; },
  time() {
    if (this.kind === 'yt') return (this.ytOk && this.yt?.getCurrentTime?.()) || 0;
    if (this.media()) return this.el.currentTime || 0;
    return 0;
  },
  duration() {
    if (this.kind === 'yt') return (this.ytOk && this.yt?.getDuration?.()) || 0;
    if (this.media()) return isFinite(this.el.duration) ? this.el.duration : 0;
    return 0;
  },
  seek(t) {
    if (this.kind === 'yt') this.yt?.seekTo?.(t, true);
    else if (this.media()) this.el.currentTime = t;
  },
  async play() {
    if (this.kind === 'yt') {
      if (!this.ytOk || !this.yt?.playVideo) throw new Error('This video can’t play here. Open it on YouTube, or add a local file of the line.');
      this.yt.playVideo();
    } else if (this.media()) {
      await this.el.play();
    }
  },
  pause() {
    if (this.kind === 'yt') this.yt?.pauseVideo?.();
    else if (this.media()) this.el.pause();
  },
  setRate(r) {
    if (this.kind === 'yt') this.yt?.setPlaybackRate?.(r);
    else if (this.media()) { this.el.preservesPitch = true; this.el.playbackRate = r; }
  },
};

let ytApi = null;
function loadYTApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (!ytApi) {
    ytApi = new Promise((res, rej) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => { ytApi = null; rej(new Error('offline')); };
      document.head.append(s);
      setTimeout(() => rej(new Error('timeout')), 15000);
    });
  }
  return ytApi;
}
function playerMessage(html) {
  const el = $('#player-msg');
  el.hidden = !html;
  el.innerHTML = html || '';
}
function onYTError(code) {
  Player.ytOk = false;
  const id = Player.ytVideo;
  const link = `<a href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener">Open it on YouTube ↗</a>`;
  if (code === 101 || code === 150 || code === 153) {
    playerMessage(`<strong>This video can’t play inside other sites.</strong><span>${link}, or add a local file of the line under Files.</span>`);
  } else if (code === 100) {
    playerMessage(`<strong>This video is private or was removed.</strong><span>Pick another video.</span>`);
  } else {
    playerMessage(`<strong>YouTube couldn’t play this video.</strong><span>${link}</span>`);
  }
}
let showTok = 0;
async function showYouTube(videoId, start) {
  const my = ++showTok;
  Player.kind = 'yt';
  Player.ytOk = true;
  Player.el.pause();
  $('#yt-host').hidden = false;
  Player.el.hidden = true;
  $('#audio-name').hidden = true;
  $('#player').classList.remove('audio');
  playerMessage('');
  try {
    await loadYTApi();
  } catch {
    if (my !== showTok) return;
    Player.ytOk = false;
    playerMessage('<strong>YouTube didn’t load.</strong><span>Check your internet connection. Drills and local files still work offline.</span>');
    return;
  }
  if (my !== showTok) return;
  if (!Player.ytReadyP) {
    Player.ytVideo = videoId;
    Player.ytReadyP = new Promise(res => {
      Player.yt = new YT.Player('yt-player', {
        width: '100%', height: '100%', videoId,
        playerVars: { playsinline: 1, rel: 0, start: Math.floor(start), origin: location.origin },
        events: {
          onReady: () => res(),
          onError: e => onYTError(e.data),
          onStateChange: e => { if (e.data === 1 || e.data === 5) { Player.ytOk = true; if (!$('#player-msg').hidden && e.data === 1) playerMessage(''); } },
        },
      });
    });
    await Player.ytReadyP;
    return;
  }
  await Player.ytReadyP;
  if (my !== showTok) return;
  if (Player.ytVideo !== videoId) {
    Player.ytVideo = videoId;
    Player.yt.cueVideoById({ videoId, startSeconds: start });
  } else {
    Player.yt.seekTo(start, true);
    Player.yt.pauseVideo();
  }
}
function showFile(file) {
  ++showTok;
  if (Player.kind === 'yt') Player.pause();
  Player.kind = 'file';
  $('#yt-host').hidden = true;
  playerMessage('');
  if (Player.fileId !== file.id) {
    if (Player.el.src) URL.revokeObjectURL(Player.el.src);
    Player.el.src = URL.createObjectURL(file.blob);
    Player.fileId = file.id;
  }
  const audioOnly = !String(file.type).startsWith('video');
  Player.el.hidden = audioOnly;
  $('#player').classList.toggle('audio', audioOnly);
  $('#audio-name').hidden = !audioOnly;
  $('#audio-name').textContent = file.name;
}

// Drill model audio is fetched once as a blob: blob URLs seek reliably and the same bytes feed the pitch analysis.
const drillBlobs = new Map(), drillSamples = new Map();
function drillBlob(d) {
  if (!drillBlobs.has(d.audio)) {
    drillBlobs.set(d.audio, fetch(d.audio).then(r => { if (!r.ok) throw new Error('missing'); return r.blob(); })
      .catch(e => { drillBlobs.delete(d.audio); throw e; }));
  }
  return drillBlobs.get(d.audio);
}
function drillSamplesFor(d) {
  if (!drillSamples.has(d.audio)) {
    drillSamples.set(d.audio, drillBlob(d).then(samplesOf).catch(e => { drillSamples.delete(d.audio); throw e; }));
  }
  return drillSamples.get(d.audio);
}
async function showDrillAudio(d) {
  const my = ++showTok;
  if (Player.kind === 'yt') Player.pause();
  Player.kind = 'drill';
  const key = 'drill:' + d.id;
  if (Player.fileId === key) return;
  try {
    const blob = await drillBlob(d);
    if (my !== showTok) return;
    if (Player.el.src) URL.revokeObjectURL(Player.el.src);
    Player.el.src = URL.createObjectURL(blob);
    Player.fileId = key;
  } catch {
    if (my === showTok) toast('This drill’s model audio is missing, so read it aloud on your own.');
  }
}
const hasModel = t => !!t && (t.type !== 'drill' || !!t.drill.audio);
async function ensureDrillEnd(t) {
  if (t.type !== 'drill' || t.end) return;
  for (let i = 0; i < 100 && !Player.duration(); i++) await new Promise(r => setTimeout(r, 50));
  t.end = Player.duration();
  if (!t.end) throw new Error('The model audio for this drill didn’t load. Try opening the drill again.');
}

// ---------------------------------------------------------------- playback
let playTok = 0;
const cancelled = () => Object.assign(new Error('cancelled'), { cancelled: true });
function stopPlayback() {
  playTok++;
  Player.pause();
  $('#take-audio').pause();
  S.playing = false;
  updatePlayButtons();
}
function sleep(ms, tok) {
  return new Promise((res, rej) => {
    const end = performance.now() + ms;
    const iv = setInterval(() => {
      if (tok != null && tok !== playTok) { clearInterval(iv); rej(cancelled()); }
      else if (performance.now() >= end) { clearInterval(iv); res(); }
    }, 30);
  });
}
async function playSegment(a, b, rate, tok) {
  Player.setRate(rate);
  Player.seek(a);
  await Player.play();
  const t0 = performance.now(), limit = ((b - a) / rate + 10) * 1000;
  let seen = false;
  await new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (tok !== playTok) { clearInterval(iv); rej(cancelled()); return; }
      const t = Player.time();
      if (!seen && t >= a - 0.3 && t < b) seen = true;
      if ((seen && t >= b - 0.03) || performance.now() - t0 > limit) { clearInterval(iv); Player.pause(); res(); }
    }, 25);
  });
}
function playBlob(blob, tok) {
  const a = $('#take-audio');
  if (a.dataset.url) URL.revokeObjectURL(a.dataset.url);
  a.dataset.url = URL.createObjectURL(blob);
  a.src = a.dataset.url;
  return new Promise((res, rej) => {
    const iv = setInterval(() => { if (tok !== playTok) { clearInterval(iv); a.pause(); rej(cancelled()); } }, 50);
    a.onended = () => { clearInterval(iv); res(); };
    a.play().catch(e => { clearInterval(iv); rej(e); });
  });
}
async function playLine() {
  if (S.busy) return;
  if (S.playing) { stopPlayback(); return; }
  const t = S.target;
  if (!hasModel(t)) return;
  const tok = ++playTok;
  S.playing = true;
  updatePlayButtons();
  try {
    await ensureDrillEnd(t);
    do {
      await playSegment(t.start, t.end, S.speed, tok);
      if (!S.loop) break;
      const gap = S.mode === 'echo' ? (t.end - t.start) / S.speed + 0.6 : 0.5;
      setPlayLabels(S.mode === 'echo' ? 'Your turn… (stop)' : 'Stop');
      await sleep(gap * 1000, tok);
      setPlayLabels('Stop');
    } while (S.loop);
  } catch (e) {
    if (!e.cancelled) toast(e.message);
  } finally {
    if (tok === playTok) { S.playing = false; updatePlayButtons(); }
  }
}
function setPlayLabels(text) {
  $('#play-line').textContent = text || 'Play line';
  $('#drill-play').textContent = text || 'Play model';
}
function updatePlayButtons() {
  setPlayLabels(S.playing ? 'Stop' : '');
}

// ---------------------------------------------------------------- timeline
const TL = { el: $('#timeline'), drag: null, samples: null, samplesFor: null, wave: null, waveKey: '', drawKey: '' };
function tlView() {
  const D = Player.duration(), t = S.target;
  if (!D || !t || t.type === 'drill') return [0, Math.max(1, D)];
  if (S.zoom && D > 40) {
    const pad = Math.max(4, (t.end - t.start) * 0.8);
    return [Math.max(0, t.start - pad), Math.min(D, t.end + pad)];
  }
  return [0, D];
}
function tickStep(span, w) {
  const steps = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200];
  return steps.find(s => (s / span) * w >= 64) || 1800;
}
function waveImage(view, w, h) {
  const key = `${TL.samplesFor}|${view[0].toFixed(2)}|${view[1].toFixed(2)}|${w}|${h}|${cssVar('--muted')}`;
  if (TL.waveKey === key) return TL.wave;
  const dpr = window.devicePixelRatio || 1, x = TL.samples;
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = cssVar('--muted');
  g.globalAlpha = 0.55;
  const s0 = view[0] * SR, per = ((view[1] - view[0]) * SR) / w, mid = h / 2;
  for (let px = 0; px < w; px++) {
    const a = Math.floor(s0 + px * per), b = Math.min(x.length, Math.floor(s0 + (px + 1) * per));
    let peak = 0;
    for (let i = a; i < b; i += 2) { const v = Math.abs(x[i]); if (v > peak) peak = v; }
    const hh = Math.max(1, Math.min(1, peak * 1.6) * (h * 0.42));
    g.fillRect(px, mid - hh, 1, hh * 2);
  }
  TL.wave = c;
  TL.waveKey = key;
  return c;
}
function drawTimeline(force) {
  const t = S.target;
  if (!t || t.type === 'drill') return;
  const c = TL.el;
  const view = TL.drag?.view || tlView();
  const D = Player.duration(), p = Player.time();
  const key = `${p.toFixed(2)}|${t.start}|${t.end}|${view}|${c.clientWidth}|${D}|${TL.waveKey}|${!!TL.samples}`;
  if (!force && key === TL.drawKey) return;
  TL.drawKey = key;
  const sz = sizeCanvas(c);
  if (!sz) return;
  const { g, w, h } = sz;
  const ink = cssVar('--ink'), muted = cssVar('--muted'), model = cssVar('--model'), soft = cssVar('--model-soft');
  g.font = `11px ${cssVar('--font-mono')}`;
  if (!D) {
    g.fillStyle = muted;
    g.fillText(Player.kind === 'yt' ? 'Loading the video…' : 'Loading the file…', 10, h / 2 + 4);
    return;
  }
  const X = s => ((s - view[0]) / (view[1] - view[0])) * w;
  if (Player.kind === 'file' && TL.samples && TL.samplesFor === Player.fileId) g.drawImage(waveImage(view, w, h - 14), 0, 0, w, h - 14);
  const step = tickStep(view[1] - view[0], w);
  g.fillStyle = muted;
  for (let s = Math.ceil(view[0] / step) * step; s <= view[1]; s += step) {
    const x = X(s);
    g.globalAlpha = 0.35;
    g.fillRect(x, h - 14, 1, 4);
    g.globalAlpha = 0.9;
    g.fillText(fmtTime(s, step < 1 ? 1 : 0), x + 3, h - 3);
  }
  g.globalAlpha = 1;
  const xa = X(t.start), xb = X(t.end);
  g.fillStyle = soft;
  g.fillRect(xa, 0, xb - xa, h - 14);
  g.fillStyle = model;
  g.fillRect(xa - 1, 0, 2, h - 14);
  g.fillRect(xb - 1, 0, 2, h - 14);
  g.font = `600 11px ${cssVar('--font-mono')}`;
  g.fillText('A', xa + 4, 13);
  g.fillText('B', xb - 12, 13);
  g.fillStyle = ink;
  g.fillRect(X(p) - 0.75, 0, 1.5, h - 14);
}
function timeAt(e, view) {
  const r = TL.el.getBoundingClientRect();
  return view[0] + clamp((e.clientX - r.left) / r.width, 0, 1) * (view[1] - view[0]);
}
TL.el.addEventListener('pointerdown', e => {
  if (!S.target || S.target.type === 'drill' || !Player.duration() || S.busy) return;
  TL.el.setPointerCapture(e.pointerId);
  const view = tlView();
  TL.drag = { x0: e.clientX, t0: timeAt(e, view), view, moved: false };
});
TL.el.addEventListener('pointermove', e => {
  if (!TL.drag) return;
  if (Math.abs(e.clientX - TL.drag.x0) > 4) TL.drag.moved = true;
  if (TL.drag.moved) {
    const t1 = timeAt(e, TL.drag.view);
    setSegment(Math.min(TL.drag.t0, t1), Math.max(TL.drag.t0, t1), { save: false });
  }
});
TL.el.addEventListener('pointerup', e => {
  if (!TL.drag) return;
  const d = TL.drag;
  TL.drag = null;
  if (d.moved) setSegment(S.target.start, S.target.end);
  else { stopPlayback(); Player.seek(timeAt(e, d.view)); }
  drawTimeline(true);
});
TL.el.addEventListener('pointercancel', () => { TL.drag = null; });

// ---------------------------------------------------------------- segment + clips
function setSegment(a, b, { save = true } = {}) {
  const t = S.target;
  if (!t || t.type === 'drill') return;
  const D = Player.duration() || Infinity;
  a = clamp(a, 0, D);
  b = clamp(b, 0, D);
  if (b < a) [a, b] = [b, a];
  if (b - a < 0.4) { b = Math.min(D, a + 0.4); a = Math.max(0, b - 0.4); }
  t.start = Math.round(a * 100) / 100;
  t.end = Math.round(b * 100) / 100;
  $('#seg-a').value = fmtTime(t.start);
  $('#seg-b').value = fmtTime(t.end);
  $('#seg-len').textContent = `${(t.end - t.start).toFixed(1)} s`;
  if (save) { t.untouched = false; scheduleSave(); }
  if (t.type === 'yt') renderLines();
}
let saveTimer;
function scheduleSave() {
  const t = S.target;
  if (!t?.clipId) { updateClipState(); return; }
  clearTimeout(saveTimer);
  updateClipState('Saving…');
  saveTimer = setTimeout(() => saveClip(true), 500);
}
async function saveClip(silent) {
  const t = S.target;
  if (!t || t.type === 'drill') return;
  clearTimeout(saveTimer);
  let clip = t.clipId && S.items.find(i => i.id === t.clipId);
  const isNew = !clip;
  if (isNew) {
    clip = { id: 'c:' + uid(), kind: 'clip', source: t.type, videoId: t.videoId || null, fileId: t.fileId || null, videoTitle: t.type === 'yt' ? sourceTitle(t) : null, createdAt: Date.now() };
    S.items.push(clip);
    t.clipId = clip.id;
  }
  Object.assign(clip, { start: t.start, end: t.end, text: t.text || '', updatedAt: Date.now() });
  await Store.put('items', clip);
  updateClipState(isNew ? 'Clip saved' : 'Saved');
  renderLibrary();
  renderLines();
  rememberTarget();
  if (isNew) { renderTakes(); if (!silent) toast('Clip saved. Edits to it now save automatically.'); }
}
function updateClipState(msg) {
  const t = S.target;
  if (!t || t.type === 'drill') return;
  $('#save-clip').hidden = !!t.clipId;
  $('#delete-clip').hidden = !t.clipId;
  $('#new-clip').hidden = !t.clipId;
  $('#clip-state').textContent = msg || (t.clipId ? 'Saved. Edits save automatically.' : 'Not saved yet. Recording a take saves the clip.');
}

// ---------------------------------------------------------------- recorder
const AudioCtx = { ctx: null, ac() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); return this.ctx; } };
async function openMic() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Recording only works when the booth runs from serve.py at http://127.0.0.1:5178.');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
  } catch (e) {
    if (e.name === 'NotAllowedError') throw new Error('The microphone is blocked. Allow it from the icon in the address bar, then press Start again.');
    if (e.name === 'NotFoundError') throw new Error('No microphone found. Connect one and press Start again.');
    throw e;
  }
}
function startRecorder(stream, { maxSec, silenceStop, minSpoke = 0.5 }) {
  const ac = AudioCtx.ac();
  ac.resume();
  const src = ac.createMediaStreamSource(stream);
  const an = ac.createAnalyser();
  an.fftSize = 2048;
  src.connect(an);
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const buf = new Float32Array(an.fftSize);
  const k = Math.max(1, Math.round(ac.sampleRate / SR)), dsr = ac.sampleRate / k;
  const dec = new Float32Array(Math.floor(buf.length / k));
  const scratch = new Float32Array(Math.floor(dsr / FMIN) + 3);
  const W = dec.length - scratch.length;
  const rec = { stopped: false, discard: false, t0: performance.now(), trace: [], maxSec };
  let raf = 0, last = rec.t0, noise = null, spoke = 0, silent = 0;
  rec.done = new Promise((res, rej) => {
    mr.onstop = () => {
      cancelAnimationFrame(raf);
      src.disconnect();
      stream.getTracks().forEach(tr => tr.stop());
      if (rec.discard) rej(cancelled());
      else res(new Blob(chunks, { type: mr.mimeType || mime || 'audio/webm' }));
    };
  });
  rec.done.catch(() => {});
  rec.stop = () => {
    if (rec.stopped) return;
    rec.stopped = true;
    if (mr.state !== 'inactive') mr.stop();
  };
  function frame(now) {
    if (rec.stopped) return;
    const dt = (now - last) / 1000, el = (now - rec.t0) / 1000;
    last = now;
    an.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    const db = 10 * Math.log10(s / buf.length + 1e-12);
    noise = noise == null || db < noise ? db : noise + dt * 0.5;
    const speaking = db > Math.min(-30, Math.max(-52, noise + 12));
    let hz = 0;
    if (speaking) {
      for (let i = 0; i < dec.length; i++) { let a = 0; for (let j = 0; j < k; j++) a += buf[i * k + j]; dec[i] = a / k; }
      hz = yin(dec, 0, W, dsr, scratch);
      if (hz < FMIN || hz > FMAX) hz = 0;
    }
    if (speaking) { spoke += dt; silent = 0; } else silent += dt;
    rec.trace.push({ t: el, hz, db });
    drawMeter(db);
    drawLive(rec);
    $('#countdown').style.width = `${clamp(el / maxSec, 0, 1) * 100}%`;
    if ((silenceStop && spoke > minSpoke && silent > silenceStop) || el > maxSec) { rec.stop(); return; }
    raf = requestAnimationFrame(frame);
  }
  mr.start(250);
  raf = requestAnimationFrame(frame);
  return rec;
}
function buildMeter() {
  const m = $('#meter');
  m.innerHTML = '<i></i>'.repeat(16);
}
function drawMeter(db) {
  const lit = Math.round(clamp((db + 60) / 54, 0, 1) * 16);
  [...$('#meter').children].forEach((el, i) => {
    el.className = i < lit ? (i >= 15 ? 'on clip' : i >= 12 ? 'on hot' : 'on') : '';
  });
}
function drawLive(rec) {
  const sz = sizeCanvas($('#live'));
  if (!sz) return;
  const { g, w, h } = sz;
  const ink = cssVar('--console-muted');
  if (!rec) {
    g.fillStyle = ink;
    g.font = `13px ${cssVar('--font-body')}`;
    g.fillText('Your pitch draws here while you speak.', 12, h / 2 + 4);
    return;
  }
  g.globalAlpha = 0.25;
  g.fillStyle = ink;
  for (let k = 1; k < 4; k++) g.fillRect(0, (h * k) / 4, w, 1);
  g.globalAlpha = 1;
  const win = 6, now = rec.trace.length ? rec.trace[rec.trace.length - 1].t : 0, pxs = w / win;
  const Y = hz => h - 6 - (Math.log(hz / 75) / Math.log(420 / 75)) * (h - 12);
  g.strokeStyle = '#F2A251';
  g.lineWidth = 2.5;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  let pen = false, prevT = -1;
  for (const p of rec.trace) {
    if (p.t < now - win) continue;
    const x = w - (now - p.t) * pxs;
    if (!p.hz || p.t - prevT > 0.12) pen = false;
    if (p.hz) {
      const y = clamp(Y(p.hz), 4, h - 4);
      if (pen) g.lineTo(x, y); else g.moveTo(x, y);
      pen = true;
      prevT = p.t;
    }
  }
  g.stroke();
}

// ---------------------------------------------------------------- the round
const MODE_HELP = {
  echo: 'The speaker says the line, then you repeat it straight after. The take stops on its own when you go quiet.',
  shadow: 'Speak along with the speaker, a split second behind. Wear headphones so the mic only hears you.',
  drill: 'Read the script aloud with the marked pauses and stress. The take stops after 3 seconds of silence, or press Done.',
};
function setRound(state, status = '', sub = '') {
  S.roundState = state;
  const b = $('#rec');
  b.dataset.state = state;
  b.textContent = { idle: 'Start', arming: '…', listen: 'Stop', record: 'Done', busy: '…' }[state];
  b.disabled = state === 'arming' || state === 'busy';
  b.setAttribute('aria-label', { idle: 'Start a round', arming: 'Starting', listen: 'Cancel the round', record: 'Finish the take', busy: 'Analysing' }[state]);
  $('#round-status').textContent = status || (state === 'idle' ? 'Ready' : '');
  $('#round-sub').textContent = sub;
  if (state === 'idle') { $('#countdown').style.width = '0'; drawMeter(-100); drawLive(null); }
  $('#play-line').disabled = state !== 'idle';
  if (S.target?.type === 'yt') renderLines();
  $('#drill-play').disabled = state !== 'idle';
}
function idleSub() {
  const t = S.target;
  if (!window.isSecureContext) return 'Recording needs the local server. Run serve.py and open http://127.0.0.1:5178.';
  if (!t) return '';
  if (!hasModel(t)) return `${countWords(targetText(t))} words · aim for 130–160 words a minute`;
  if (t.type === 'drill') return `${S.mode === 'echo' ? 'Echo' : 'Shadow'} at ${S.speed}× · ${countWords(targetText(t))} words`;
  return `${S.mode === 'echo' ? 'Echo' : 'Shadow'} at ${S.speed}× · line ${(t.end - t.start).toFixed(1)} s`;
}
async function startRound() {
  if (S.roundState === 'listen') { cancelRound(); return; }
  if (S.roundState === 'record') { finishRound(); return; }
  if (S.busy) return;
  const t = S.target;
  if (!t) return;
  stopPlayback();
  S.busy = true;
  S.finishEarly = false;
  const tok = ++playTok;
  let stream = null;
  try {
    setRound('arming', 'Opening the microphone…');
    stream = await openMic();
    let blob, seg = null;
    if (!hasModel(t)) {
      setRound('record', 'Read it aloud', 'Stops after 3 seconds of silence, or press Done.');
      S.rec = startRecorder(stream, { maxSec: 120, silenceStop: 3 });
      stream = null;
      blob = await S.rec.done;
    } else {
      if (t.type !== 'drill' && !t.clipId) await saveClip(true);
      await ensureDrillEnd(t);
      seg = { start: t.start, end: t.end };
      const len = (seg.end - seg.start) / S.speed;
      if (S.mode === 'echo') {
        setRound('listen', 'Listen', `${modelName(t)} at ${S.speed}× · ${len.toFixed(1)} s`);
        await playSegment(seg.start, seg.end, S.speed, tok);
        setRound('record', 'Your turn', 'Repeat the line. It stops when you go quiet.');
        // Scripts with long pauses get more silence before the take stops, so a held pause isn't cut off.
        const silenceStop = /\|\|/.test(targetText(t)) ? 2.8 : 1.6;
        S.rec = startRecorder(stream, { maxSec: len * 1.6 + 2.5, silenceStop, minSpoke: Math.min(len * 0.45, 2.5) });
        stream = null;
        blob = await S.rec.done;
      } else {
        setRound('record', 'Shadow along', 'Speak with the speaker, a split second behind.');
        S.rec = startRecorder(stream, { maxSec: len + 8, silenceStop: 0 });
        stream = null;
        try {
          await sleep(150, tok);
          await playSegment(seg.start, seg.end, S.speed, tok);
          await sleep(700, tok);
        } catch (e) {
          if (!(e.cancelled && S.finishEarly)) throw e;
        }
        S.rec.stop();
        blob = await S.rec.done;
      }
    }
    setRound('busy', 'Reviewing your take…');
    await saveTake(blob, { mode: hasModel(t) ? S.mode : 'read', speed: hasModel(t) ? S.speed : 1, seg });
  } catch (e) {
    if (S.rec && !S.rec.stopped) { S.rec.discard = true; S.rec.stop(); }
    stream?.getTracks().forEach(tr => tr.stop());
    if (!e.cancelled) toast(e.message || String(e));
  } finally {
    S.rec = null;
    S.busy = false;
    setRound('idle', 'Ready', idleSub());
  }
}
function finishRound() {
  if (!S.rec) return;
  S.finishEarly = true;
  if (S.mode === 'shadow' && hasModel(S.target)) { playTok++; Player.pause(); }
  S.rec.stop();
}
function cancelRound() {
  if (!S.busy) return;
  playTok++;
  Player.pause();
  if (S.rec) { S.rec.discard = true; S.rec.stop(); }
}

async function modelAnalysis(t, seg, text) {
  if (!seg) return null;
  let x;
  if (t.type === 'file') {
    const file = S.files.find(f => f.id === t.fileId);
    if (!file) return null;
    x = await fileSamplesFor(file);
  } else if (t.type === 'drill' && t.drill.audio) {
    x = await drillSamplesFor(t.drill);
  } else {
    return null;
  }
  return analyzeSamples(x.subarray(Math.floor(seg.start * SR), Math.min(x.length, Math.ceil(seg.end * SR))), text);
}
function metricsOf(you, match) {
  const { span, pauseCount, longestPause, rangeSt, stdSt, dynDb, wpm, words, medianHz } = you;
  return { span, pauseCount, longestPause, rangeSt, stdSt, dynDb, wpm, words, medianHz, match };
}
async function saveTake(blob, meta) {
  const t = S.target;
  const text = targetText(t);
  const you = analyzeSamples(await samplesOf(blob), text);
  if (!you.spoke) {
    toast('I couldn’t hear your voice in that take. Check the level meter moves when you talk, then try again.');
    return;
  }
  const model = await modelAnalysis(t, meta.seg, text).catch(() => null);
  const match = model ? melodyMatch(model, you) : null;
  const take = {
    id: 't:' + uid(), targetId: targetKey(t), targetTitle: targetTitle(t), createdAt: Date.now(),
    blob, mime: blob.type, mode: meta.mode, speed: meta.speed, seg: meta.seg, text,
    metrics: metricsOf(you, match), ratings: {}, note: '',
  };
  S.takes.push(take);
  await Store.put('takes', take);
  S.review = { take, you, model, match, target: t };
  renderReview();
  renderTakes();
  renderStats();
  renderLibrary();
  renderLines();
}
async function openTakeReview(take) {
  const tgt = S.target;
  try {
    const you = analyzeSamples(await samplesOf(take.blob), take.text);
    const model = await modelAnalysis(S.target, take.seg, take.text).catch(() => null);
    if (S.target !== tgt) return;
    S.review = { take, you, model, match: model ? melodyMatch(model, you) : take.metrics.match, target: S.target };
  } catch {
    if (S.target !== tgt) return;
    S.review = null;
    toast('That recording couldn’t be read.');
  }
  renderReview();
  renderTakes();
}

// ---------------------------------------------------------------- review
const CHECKS = [
  { k: 'melody', q: 'Melody', h: 'Did your pitch rise and fall, or stay flat?' },
  { k: 'pause', q: 'Pause', h: 'Did you hold the silences instead of rushing on?' },
  { k: 'pace', q: 'Pace', h: 'Did you slow down on the words that matter?' },
  { k: 'face', q: 'Face', h: 'Did your face show the feeling? Your expression changes your tone.' },
  { k: 'fillers', q: 'No fillers', h: 'Did you pause instead of saying “um” or “like”?' },
];
const RATES = [[1, 'Not yet'], [2, 'Close'], [3, 'Nailed it']];
function grade(v, good, ok) { return v >= good ? 'good' : v >= ok ? 'ok' : 'warn'; }
const FLAG = { good: 'On target', ok: 'Close', warn: 'Work on this' };

function tiles(R) {
  const { you, model, take } = R;
  const out = [];
  out.push({
    k: 'Melody range', v: you.rangeSt.toFixed(1), u: 'st',
    s: model ? `Model ${model.rangeSt.toFixed(1)} st` : 'Lively speech: 6 st or more',
    f: model ? grade(you.rangeSt, model.rangeSt * 0.8, model.rangeSt * 0.6) : grade(you.rangeSt, 6, 4),
  });
  if (R.match != null) out.push({ k: 'Melody match', v: R.match, u: '%', s: `How your pitch shape follows ${modelObj(R.target)}`, f: grade(R.match, 70, 45) });
  const expect = model ? model.pauseCount : expectedPauses(take.text);
  out.push({
    k: 'Pauses', v: you.pauseCount, u: '',
    s: `${you.pauseCount ? `Longest ${you.longestPause.toFixed(1)} s` : 'None longer than 0.25 s'}${expect != null ? ` · target ${expect}` : ''}`,
    f: expect == null ? null : you.pauseCount >= expect ? 'good' : you.pauseCount >= expect - 1 ? 'ok' : 'warn',
  });
  if (model) {
    const target = model.span / take.speed, ratio = you.span / target;
    out.push({ k: 'Length', v: you.span.toFixed(1), u: 's', s: `Model ${target.toFixed(1)} s at ${take.speed}×`, f: Math.abs(ratio - 1) <= 0.12 ? 'good' : Math.abs(ratio - 1) <= 0.25 ? 'ok' : 'warn' });
  } else if (you.wpm) {
    out.push({ k: 'Pace', v: Math.round(you.wpm), u: 'wpm', s: 'Clear speech: 130–160', f: you.wpm >= 120 && you.wpm <= 170 ? 'good' : you.wpm >= 100 && you.wpm <= 190 ? 'ok' : 'warn' });
  } else if (take.seg) {
    out.push({ k: 'Length', v: you.span.toFixed(1), u: 's', s: `Clip ${((take.seg.end - take.seg.start) / take.speed).toFixed(1)} s at ${take.speed}×`, f: null });
  }
  out.push({
    k: 'Volume range', v: you.dynDb.toFixed(0), u: 'dB',
    s: model ? `Model ${model.dynDb.toFixed(0)} dB` : 'Louder on key words: 12 dB or more',
    f: model ? grade(you.dynDb, model.dynDb - 2, model.dynDb - 5) : grade(you.dynDb, 12, 8),
  });
  return out;
}
function coachNotes(R) {
  const { you, model, take } = R;
  const notes = [], r = you.rangeSt, their = modelPoss(R.target), them = modelObj(R.target);
  if (model) {
    const gap = model.rangeSt - r;
    if (gap > 1.5) notes.push(`${their[0].toUpperCase() + their.slice(1)} melody spans ${model.rangeSt.toFixed(1)} semitones and yours spans ${r.toFixed(1)}. Exaggerate the high notes on the key words. It will feel over the top before it sounds natural.`);
    else if (gap < -2) notes.push(`Your melody is wider than ${their} here (${r.toFixed(1)} vs ${model.rangeSt.toFixed(1)} st). Copy the calmer line.`);
    else notes.push(`Your melody range is close to ${their}. Now copy where the high and low points fall.`);
    if (R.match != null && R.match < 50) notes.push(`Your pitch doesn’t follow ${their} shape yet (${R.match}% match). Loop the line at 0.75× and hum it before you add the words.`);
  } else if (r < 4) {
    notes.push(`Your melody is flat (${r.toFixed(1)} semitones). A flat voice is what makes listeners switch off. Push the stressed words higher.`);
  } else if (r < 6) {
    notes.push(`Some melody (${r.toFixed(1)} st). Lift the key word higher and land the end of the line lower.`);
  } else {
    notes.push(`Good melody range (${r.toFixed(1)} st). Keep it while you work on pauses and pace.`);
  }
  const expect = model ? model.pauseCount : expectedPauses(take.text);
  if (expect != null && you.pauseCount < expect) {
    notes.push(expect - you.pauseCount === 1
      ? 'You skipped a pause. Hold the silence. It tells the listener that what you just said matters.'
      : `You made ${you.pauseCount} of ${expect} pauses. Hold each silence. It tells the listener that what you just said matters.`);
  } else if (you.pauseCount === 0 && you.span > 5) {
    notes.push(`No pauses in ${Math.round(you.span)} seconds. Pause instead of rushing into the next phrase.`);
  }
  if (model) {
    const ratio = you.span / (model.span / take.speed);
    if (ratio > 1.15) notes.push(`You took ${Math.round((ratio - 1) * 100)}% longer than ${them}. Keep the pauses, but move faster through the small words.`);
    else if (ratio < 0.87) notes.push(`You were ${Math.round((1 - ratio) * 100)}% faster than ${them}. Slow down on the key words and let the pauses breathe.`);
  } else if (you.wpm) {
    if (you.wpm > 175) notes.push(`Fast: ${Math.round(you.wpm)} words a minute. Slow down on the words that carry the point.`);
    else if (you.wpm < 105) notes.push(`Slow: ${Math.round(you.wpm)} words a minute. Fine while learning. Aim for 130–160 once it feels easy.`);
  }
  if (you.dynDb < (model ? model.dynDb - 3 : 9)) notes.push('Your volume barely changes. Lean a little louder into the stressed words.');
  if (take.speed < 1 && notes.length < 3) notes.push(`When this feels easy, try the line at ${take.speed === 0.5 ? '0.75×' : '1×'}.`);
  return notes.slice(0, 4);
}
function drawContour() {
  const R = S.review;
  if (!R) return;
  const sz = sizeCanvas($('#contour'));
  if (!sz) return;
  const { g, w, h } = sz;
  const { you, model, take } = R;
  const ink = cssVar('--ink'), muted = cssVar('--muted'), line = cssVar('--line');
  const cY = cssVar('--you'), cM = cssVar('--model');
  const L = 34, Rt = 8, T = 10, envH = 26, B = 22;
  const plotH = h - T - envH - B - 8;
  const mScale = model ? 1 / take.speed : 1;
  const tMax = Math.max(you.span, model ? model.span * mScale : 0, 1) + 0.25;
  const X = s => L + (s / tMax) * (w - L - Rt);
  const stOf = (an, f) => 12 * Math.log2(f / an.medianHz);
  let lim = 9;
  for (const an of [you, model]) {
    if (!an) continue;
    for (let i = an.first; i <= an.last; i++) if (an.hz[i]) lim = Math.max(lim, Math.min(14, Math.abs(stOf(an, an.hz[i])) + 1));
  }
  const Y = st => T + plotH / 2 - (st / lim) * (plotH / 2);
  g.font = `11px ${cssVar('--font-mono')}`;
  g.fillStyle = line;
  for (const st of [-12, -6, 0, 6, 12]) {
    if (Math.abs(st) > lim) continue;
    g.fillRect(L, Math.round(Y(st)), w - L - Rt, 1);
    g.fillStyle = muted;
    g.fillText(st > 0 ? `+${st}` : st === 0 ? '0 st' : `−${-st}`, 4, Y(st) + 4);
    g.fillStyle = line;
  }
  g.fillStyle = muted;
  const step = tickStep(tMax, w - L - Rt);
  for (let s = 0; s <= tMax; s += step) {
    g.fillRect(X(s), h - B, 1, 4);
    g.fillText(`${s % 1 ? s.toFixed(1) : s}s`, X(s) + 3, h - 6);
  }
  function env(an, color, y0, hh, scale) {
    const top = an.thr, peak = Math.max(...Array.from(an.db.subarray(an.first, an.last + 1))) || top + 1;
    g.fillStyle = color;
    g.globalAlpha = 0.5;
    for (let i = an.first; i <= an.last; i++) {
      if (!an.act[i]) continue;
      const v = clamp((an.db[i] - top) / (peak - top), 0.05, 1);
      const x = X((i - an.first) * HOP_S * scale);
      g.fillRect(x, y0 + hh - v * hh, Math.max(1, X(HOP_S * scale) - X(0) + 0.5), v * hh);
    }
    g.globalAlpha = 1;
  }
  const ey = T + plotH + 8;
  if (model) { env(model, cM, ey, envH / 2 - 1, mScale); env(you, cY, ey + envH / 2, envH / 2 - 1, 1); }
  else env(you, cY, ey, envH, 1);
  function contour(an, color, scale, width) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    let pen = false, prev = -10;
    for (let i = an.first; i <= an.last; i++) {
      const f = an.hz[i];
      if (!f) continue;
      const x = X((i - an.first) * HOP_S * scale), y = Y(clamp(stOf(an, f), -lim, lim));
      if (pen && i - prev <= 4) g.lineTo(x, y); else g.moveTo(x, y);
      pen = true;
      prev = i;
    }
    g.stroke();
  }
  if (model) contour(model, cM, mScale, 3);
  contour(you, cY, 1, 2.5);
  g.fillStyle = ink;
}
function renderReview() {
  const R = S.review;
  $('#review-empty').hidden = !!R;
  $('#review-body').hidden = !R;
  if (!R) return;
  const { take, model } = R;
  const modeTxt = take.mode === 'read' ? 'Read aloud' : `${take.mode === 'echo' ? 'Echo' : 'Shadow'} at ${take.speed}×`;
  $('#review-when').textContent = `${fmtAgo(take.createdAt)} · ${modeTxt}`;
  $('#review-title').textContent = take.targetTitle;
  $('#lg-model').hidden = !model;
  $('#lg-model').textContent = modelName(R.target);
  const note = $('#contour-note');
  note.hidden = !(take.seg && !model);
  drawContour();
  const hasModel = !!take.seg;
  $('#play-both').hidden = !hasModel;
  $('#play-model').hidden = !hasModel;
  const dl = $('#dl-take');
  if (dl.dataset.url) URL.revokeObjectURL(dl.dataset.url);
  dl.dataset.url = URL.createObjectURL(take.blob);
  dl.href = dl.dataset.url;
  const ext = /mp4/.test(take.mime) ? 'm4a' : /ogg/.test(take.mime) ? 'ogg' : 'webm';
  const d = new Date(take.createdAt);
  dl.download = `shadow-take-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.${ext}`;
  $('#metrics').innerHTML = tiles(R).map(m => `
    <div class="metric">
      <span class="label">${esc(m.k)}</span>
      <span class="v">${esc(m.v)}${m.u ? ` <small>${esc(m.u)}</small>` : ''}</span>
      <span class="s">${esc(m.s)}</span>
      ${m.f ? `<span class="flag ${m.f === 'ok' ? '' : m.f}">${FLAG[m.f]}</span>` : ''}
    </div>`).join('');
  $('#coach').innerHTML = coachNotes(R).map(n => `<li>${esc(n)}</li>`).join('');
  $('#checks').innerHTML = CHECKS.map(c => `
    <div class="check">
      <div class="q"><b>${c.q}</b><span>${esc(c.h)}</span></div>
      <div class="rate" role="group" aria-label="${c.q}">
        ${RATES.map(([v, l]) => `<button type="button" data-check="${c.k}" data-v="${v}" aria-pressed="${take.ratings[c.k] === v}">${l}</button>`).join('')}
      </div>
    </div>`).join('');
  $('#take-note').value = take.note || '';
}

// ---------------------------------------------------------------- takes
function renderTakes() {
  const key = targetKey(S.target);
  const list = key ? takesFor(key) : [];
  $('#takes-count').textContent = list.length ? `${list.length} take${list.length > 1 ? 's' : ''}` : '';
  $('#takes-empty').hidden = list.length > 0;
  const cur = S.review?.take.id;
  $('#take-list').innerHTML = list.map((t, i) => ({ t, n: i + 1 })).reverse().map(({ t, n }) => {
    const m = t.metrics;
    const mode = t.mode === 'read' ? 'Read' : `${t.mode === 'echo' ? 'Echo' : 'Shadow'} ${t.speed}×`;
    const bits = [fmtAgo(t.createdAt), mode, `${m.span.toFixed(1)} s`, `${m.rangeSt.toFixed(1)} st`];
    if (m.match != null) bits.push(`${m.match}% match`);
    const dots = CHECKS.map(c => `<i data-v="${t.ratings[c.k] || 0}" title="${c.q}"></i>`).join('');
    return `<li class="take" aria-current="${t.id === cur}">
      <div><div class="take-t">Take ${n}<span class="dots" aria-hidden="true">${dots}</span></div><div class="take-m">${esc(bits.join(' · '))}</div></div>
      <div class="take-a">
        <button class="btn ghost" type="button" data-act="review" data-id="${t.id}">Review</button>
        <button class="btn ghost" type="button" data-act="play" data-id="${t.id}">Play</button>
        <button class="btn ghost danger" type="button" data-act="del" data-id="${t.id}">Delete</button>
      </div></li>`;
  }).join('');
  const trend = $('#trend');
  trend.hidden = list.length < 2;
  if (list.length >= 2) drawTrend(list);
}
function drawTrend(list) {
  const sz = sizeCanvas($('#trend'));
  if (!sz) return;
  const { g, w, h } = sz;
  const muted = cssVar('--muted');
  const series = [{ key: 'rangeSt', color: cssVar('--you'), label: 'Melody range (st)', max: Math.max(10, ...list.map(t => t.metrics.rangeSt)) }];
  if (list.some(t => t.metrics.match != null)) series.push({ key: 'match', color: cssVar('--model'), label: 'Match (%)', max: 100 });
  const L = 6, R = 6, T = 18, B = 6;
  const X = i => L + (i / (list.length - 1)) * (w - L - R);
  g.font = `11px ${cssVar('--font-mono')}`;
  let lx = L;
  for (const s of series) {
    g.fillStyle = s.color;
    g.fillRect(lx, 6, 10, 3);
    g.fillStyle = muted;
    g.fillText(s.label, lx + 14, 11);
    lx += g.measureText(s.label).width + 34;
    g.strokeStyle = s.color;
    g.lineWidth = 2;
    g.beginPath();
    let pen = false;
    list.forEach((t, i) => {
      const v = t.metrics[s.key];
      if (v == null) { pen = false; return; }
      const y = T + (1 - v / s.max) * (h - T - B);
      if (pen) g.lineTo(X(i), y); else g.moveTo(X(i), y);
      pen = true;
    });
    g.stroke();
    const lastIdx = list.length - 1, lv = list[lastIdx].metrics[s.key];
    if (lv != null) {
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(X(lastIdx), T + (1 - lv / s.max) * (h - T - B), 3.5, 0, Math.PI * 2);
      g.fill();
    }
  }
}
function renderStats() {
  const dayKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  const now = Date.now(), today = dayKey(now);
  const todays = S.takes.filter(t => dayKey(t.createdAt) === today).length;
  const weekSec = S.takes.filter(t => now - t.createdAt < 7 * 86400000).reduce((s, t) => s + (t.metrics?.span || 0), 0);
  const days = new Set(S.takes.map(t => dayKey(t.createdAt)));
  let streak = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  $('#st-today').textContent = `${todays} take${todays === 1 ? '' : 's'}`;
  $('#st-mins').textContent = `${(weekSec / 60).toFixed(1)} min`;
  $('#st-streak').textContent = `${streak} day${streak === 1 ? '' : 's'}`;
}

// ---------------------------------------------------------------- lines from captions
// The local server turns a video's captions into timed lines; picking one fills in A/B and the words.
const LINE_STATUS = {
  loading: 'Getting the captions. The first time takes up to a minute.',
  none: 'This video has no English captions yet. Drag across the timeline to mark a line by hand.',
  busy: 'YouTube is limiting caption requests right now. Try again in a few minutes, or mark a line by hand.',
  tool: 'Captions for new videos need yt-dlp. Install it (brew install yt-dlp), then restart the booth.',
  offline: 'Captions need the local server. Start the booth with Start Shadow Booth.command.',
  unavailable: 'This video is private or unavailable.',
};
async function loadLines(videoId, { retry = false } = {}) {
  const cur = S.lines[videoId];
  if (cur && !retry && (cur.status === 'ready' || cur.status === 'loading' || cur.status === 'none')) { renderLines(); return; }
  S.lines[videoId] = { status: 'loading', lines: [] };
  renderLines();
  let next;
  try {
    const r = await fetch(`/api/lines?id=${encodeURIComponent(videoId)}`, { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.lines?.length) next = { status: 'ready', lines: j.lines, source: j.source, timingsOnly: !!j.timingsOnly, pending: !!j.pending };
    else next = { status: { rate_limited: 'busy', unavailable: 'unavailable', missing_tool: 'tool' }[j.error] || (r.status === 404 && !j.error ? 'offline' : 'none'), lines: [] };
  } catch {
    next = { status: 'offline', lines: [] };
  }
  S.lines[videoId] = next;
  if (next.status === 'ready') {
    S.ready[videoId] = next.lines.length;
    renderLibrary();
    const t = S.target;
    if (t?.type === 'yt' && t.videoId === videoId && !t.clipId && t.untouched) selectLine(0);
  }
  renderLines();
  if (next.pending) setTimeout(() => fillWords(videoId), 15000);
}
// Starter videos open with timings only; swap in the words once the server has fetched the captions.
async function fillWords(videoId, tries = 0) {
  if (S.target?.type !== 'yt' || S.target.videoId !== videoId) { delete S.lines[videoId]; return; }
  let j = null;
  try { j = await (await fetch(`/api/lines?id=${encodeURIComponent(videoId)}`, { cache: 'no-store' })).json(); } catch { /* server stopped */ }
  const cur = S.lines[videoId];
  if (!cur) return;
  if (j?.lines?.length && !j.timingsOnly) {
    const i = currentLineIdx();
    S.lines[videoId] = { status: 'ready', lines: j.lines, source: j.source };
    const t = S.target;
    const ln = i >= 0 && j.lines.find(x => lineMatches(x, t));
    if (ln && !t.text) { t.text = ln.text; $('#line-text').value = ln.text; }
  } else if (j?.pending && tries < 20) {
    setTimeout(() => fillWords(videoId, tries + 1), 15000);
  } else {
    cur.pending = false;
  }
  renderLines();
}
const lineMatches = (a, b) => Math.abs(a.start - b.start) < 0.3 && Math.abs(a.end - b.end) < 0.5;
function videoClips(videoId) {
  return S.items.filter(i => i.kind === 'clip' && i.source === 'yt' && i.videoId === videoId);
}
function currentLineIdx() {
  const t = S.target;
  const L = t?.type === 'yt' && S.lines[t.videoId];
  return L ? L.lines.findIndex(ln => lineMatches(ln, t)) : -1;
}
let scrolledTo = null;
function renderLines() {
  const t = S.target;
  const show = t?.type === 'yt';
  $('#lines-wrap').hidden = !show;
  if (!show) { $('#prev-line').hidden = $('#next-line').hidden = true; return; }
  const L = S.lines[t.videoId] || { status: 'loading', lines: [] };
  const idx = currentLineIdx();
  const n = L.lines.length;
  $('#lines-status').textContent = L.status === 'ready'
    ? `${n} lines from ${L.source === 'manual' ? 'the video’s captions' : 'YouTube’s auto-captions'}. Pick one to practise.${idx >= 0 ? ` Line ${idx + 1} of ${n}.` : ''}${L.pending ? ' Getting the words; this can take a couple of minutes.' : L.timingsOnly ? ' Timings only: turn on captions in the player to see the words.' : ''}`
    : LINE_STATUS[L.status] || '';
  $('#lines-retry').hidden = !(L.status === 'busy' || L.status === 'offline');
  const clips = videoClips(t.videoId);
  const list = $('#line-list');
  list.innerHTML = L.lines.map((ln, i) => {
    const c = clips.find(x => lineMatches(x, ln));
    const k = c ? takesFor(c.id).length : 0;
    return `<li><button class="line" type="button" data-line="${i}" aria-current="${i === idx}">
      <span class="lt mono">${fmtTime(ln.start, 0)}</span><span>${esc(ln.text || `Line ${i + 1}`)}</span>${k ? `<span class="chip you">${k} take${k > 1 ? 's' : ''}</span>` : '<span></span>'}</button></li>`;
  }).join('');
  for (const id of ['#prev-line', '#next-line']) $(id).hidden = !n;
  $('#prev-line').disabled = S.busy || idx === 0;
  $('#next-line').disabled = S.busy || idx === n - 1;
  const key = `${t.videoId}:${idx}`;
  if (idx >= 0 && scrolledTo !== key) {
    scrolledTo = key;
    const el = list.querySelector(`[data-line="${idx}"]`);
    if (el) list.scrollTop = el.offsetTop - list.clientHeight / 3;
  }
}
function selectLine(i) {
  const t = S.target;
  if (!t || t.type !== 'yt' || S.busy) return;
  const ln = S.lines[t.videoId]?.lines[i];
  if (!ln) return;
  const clip = videoClips(t.videoId).find(c => lineMatches(c, ln));
  if (clip) { if (clip.id !== t.clipId) openTarget(clipTarget(clip)); return; }
  if (t.clipId) { openTarget({ ...videoTarget(t.videoId), start: ln.start, end: ln.end, text: ln.text, untouched: false }); return; }
  stopPlayback();
  t.untouched = false;
  t.text = ln.text;
  $('#line-text').value = ln.text;
  setSegment(ln.start, ln.end, { save: false });
  Player.seek(ln.start);
  S.review = null;
  renderReview();
  renderSay();
  updateClipState();
  setRound('idle', 'Ready', idleSub());
}
function stepLine(d) {
  const t = S.target;
  const lines = t?.type === 'yt' ? S.lines[t.videoId]?.lines : null;
  if (!lines?.length || S.busy) return;
  let i = currentLineIdx();
  if (i < 0) {
    const after = lines.findIndex(ln => ln.start >= t.start);
    i = after < 0 ? lines.length - 1 : d > 0 ? after : after - 1;
  } else {
    i += d;
  }
  selectLine(clamp(i, 0, lines.length - 1));
}
async function refreshReady() {
  try {
    const [ready, lessons] = await Promise.all([fetch('/api/ready', { cache: 'no-store' }), fetch('/api/lessons', { cache: 'no-store' })]);
    let changed = false;
    if (ready.ok) {
      const j = await ready.json();
      S.known = { ...S.known, ...(j.titles || {}) };
      if (JSON.stringify(j.videos) !== JSON.stringify(S.ready)) { S.ready = j.videos || {}; changed = true; }
    }
    if (lessons.ok) {
      const j = await lessons.json();
      const list = j.videos || [];
      if (list.map(v => v.videoId).join() !== S.lessons.map(v => v.videoId).join() || S.lessonsPending !== !!j.pending) {
        S.lessons = list;
        S.lessonsPending = !!j.pending;
        mergeVideos();
        changed = true;
      }
    }
    if (changed) {
      renderLibrary();
      if (S.target?.type === 'drill' && S.target.drill.words?.length) loadWordHits(S.target.drill);
    }
  } catch { /* the local server isn't running */ }
}

// ---------------------------------------------------------------- Vinh's own voice for words
// The server knows when Vinh says each word in the videos it has prepared; a hit is that moment
// with a couple of words around it, played straight from YouTube.
const hitKey = w => `${S.speaker}:${w}`;
async function fetchHits(words, limit = 3) {
  const qs = words.map(w => 'q=' + encodeURIComponent(w)).join('&');
  const r = await fetch(`/api/find?${qs}&limit=${limit}&speaker=${S.speaker}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('find failed');
  return (await r.json()).results || {};
}
const preparedCount = () => Object.keys(S.ready).length;
async function loadWordHits(drill) {
  const words = drill.words || [];
  $('#vinh-says').hidden = !words.length;
  if (!words.length) return;
  if (!words.some(w => S.wordHits[hitKey(w)])) { $('#say-chips').innerHTML = ''; $('#say-note').textContent = 'Looking through the prepared videos…'; }
  try {
    const res = await fetchHits(words);
    for (const [w, hits] of Object.entries(res)) S.wordHits[hitKey(w)] = hits;
  } catch {
    if (S.target?.drill === drill) $('#say-note').textContent = 'Clips of Vinh need the local server. Start the booth with Start Shadow Booth.command.';
    return;
  }
  if (S.target?.type === 'drill' && S.target.drill === drill) renderSayChips(drill);
}
function renderSayChips(drill) {
  const words = drill.words || [];
  const found = words.filter(w => S.wordHits[hitKey(w)]?.length);
  $('#says-h').textContent = S.speaker === 'vinh' ? 'Hear Vinh say these words' : 'Hear a native American speaker say these words';
  $('#say-chips').innerHTML = words.map(w => {
    const hits = S.wordHits[hitKey(w)];
    if (!hits?.length) return `<span class="missing" title="Not in the videos prepared so far">${esc(w)}</span>`;
    return `<button class="btn" type="button" data-word="${esc(w)}" title="${esc(plainText(hits[0].text))}">▶ ${esc(w)}</button>`;
  }).join('');
  const n = preparedCount();
  const who = S.speaker === 'vinh' ? 'Vinh, in one of his videos' : 'Rachel’s English, a native American speaker, in one of her lessons';
  $('#say-note').textContent = found.length
    ? `Each clip is ${who}, saying the word with a word or two around it. Tap again for another clip. ${found.length} of ${words.length} found so far.`
    : `None of these words are in the ${S.speaker === 'vinh' ? 'Vinh videos' : 'American lessons'} prepared so far. More appear as the booth prepares videos in the background (${n} ready).`;
}
function openHit(hit, back) {
  if (!findVideo(hit.videoId)) S.known[hit.videoId] = { title: hit.title, author: hit.author };
  openTarget({ type: 'yt', videoId: hit.videoId, clipId: null, start: hit.start, end: hit.end, text: hit.text, videoTitle: hit.title, untouched: false }, { back });
}
async function runFind(q) {
  q = q.trim();
  if (!q) return;
  S.find = { q, status: 'loading', hits: [] };
  renderFind();
  try {
    const res = await fetchHits([q], 12);
    S.find = { q, status: 'done', hits: res[q] || [] };
  } catch {
    S.find = { q, status: 'offline', hits: [] };
  }
  renderFind();
}
function renderFind() {
  const f = S.find, el = $('#find-results');
  if (!f) { el.innerHTML = ''; return; }
  const n = preparedCount();
  const status = f.status === 'loading' ? 'Searching Vinh’s videos…'
    : f.status === 'offline' ? 'Search needs the local server. Start the booth with Start Shadow Booth.command.'
    : f.hits.length ? `${f.hits.length} clip${f.hits.length > 1 ? 's' : ''} of ${S.speaker === 'vinh' ? 'Vinh' : 'a native American speaker'} saying “${f.q}”. Pick one to practise.`
    : `“${f.q}” doesn’t come up in the ${n} video${n === 1 ? '' : 's'} prepared so far. Try a more common word, or check back as more videos are prepared.`;
  el.innerHTML = `<p class="find-status" role="status">${esc(status)}</p>` + (f.hits.length ? `<ul class="list">${f.hits.map((h, i) => `
    <li><button class="row" type="button" data-find="${i}">
      <span class="t">${renderScript(h.text)}</span><span class="m">${fmtTime(h.start, 0)} · ${esc(h.title || 'Vinh Giang')}</span></button></li>`).join('')}</ul>` : '');
}

// ---------------------------------------------------------------- American accent path
const unitState = id => { const n = takesFor('drill:' + id).length; return n >= 3 ? 'solid' : n ? 'started' : 'new'; };
function pathProgress() {
  const byId = Object.fromEntries(window.SB_SOUNDS.map(d => [d.id, d]));
  const levels = window.SB_PATH.levels.map(L => {
    const states = L.units.map(unitState);
    const solid = states.filter(x => x === 'solid').length;
    return { ...L, states, solid, started: states.some(x => x !== 'new'), done: solid === L.units.length };
  });
  const current = levels.find(L => !L.done) || levels[levels.length - 1];
  const nextId = current.units.find((u, i) => current.states[i] !== 'solid') || current.units[0];
  return { levels, current, next: byId[nextId], byId };
}
const STATE_LABEL = { new: 'Not started', started: 'Practised', solid: 'Three or more takes' };
function renderPath() {
  const P = window.SB_PATH, prog = pathProgress();
  const solid = prog.levels.reduce((a, L) => a + L.solid, 0);
  $('#path-row-meta').textContent = `American accent · Level ${prog.current.n} of ${P.levels.length} · ${solid} of ${window.SB_SOUNDS.length} units with 3+ takes`;
  if ($('#path-view').hidden) return;
  $('#path-routine').innerHTML = P.routine.map(([t, x]) => `<li><b>${esc(t)}</b>${esc(x)}</li>`).join('');
  $('#path-weekly').textContent = `${P.weekly} Dots on each unit: grey not started, blue practised, green three or more takes.`;
  $('#path-next').textContent = prog.levels.some(L => L.started) ? `Continue: ${prog.next.title}` : 'Start Level 1';
  $('#path-next').dataset.unit = prog.next.id;
  $('#path-levels').innerHTML = prog.levels.map(L => {
    const state = L.done ? 'done' : L === prog.current ? 'current' : 'later';
    const check = L.doneWhen[0].toLowerCase() + L.doneWhen.slice(1);
    return `<li class="level" data-state="${state}">
      <span class="level-n" aria-hidden="true">${L.n}</span>
      <div class="level-body">
        <div class="level-title"><h3>Level ${L.n}: ${esc(L.name)}</h3><span class="label">${esc(L.weeks)}</span>${L.done ? '<span class="chip good">Done</span>' : state === 'current' ? '<span class="chip model">You are here</span>' : ''}</div>
        <p>${esc(L.goal)}</p>
        <p class="level-check"><b>Move on when</b> ${esc(check)}</p>
        <div class="level-bar" aria-hidden="true"><span style="width:${Math.round((L.solid / L.units.length) * 100)}%"></span></div>
        <div class="unit-chips">${L.units.map((id, i) => `<button class="unit-chip" type="button" data-unit="${esc(id)}" data-state="${L.states[i]}" title="${STATE_LABEL[L.states[i]]}"><i></i>${esc(prog.byId[id].title)}</button>`).join('')}</div>
      </div></li>`;
  }).join('');
}
function openPath() {
  if (S.busy) { toast('Finish the round first.'); return; }
  stopPlayback();
  S.view = 'path';
  Prefs.set('view', 'path');
  $('#booth').classList.add('path-mode');
  $('#path-view').hidden = false;
  $('#path-row').setAttribute('aria-current', 'true');
  renderPath();
  renderLibrary();
  window.scrollTo({ top: 0 });
}
function openUnit(id) {
  const d = window.SB_SOUNDS.find(x => x.id === id);
  if (d) { setTab('sounds'); openTarget({ type: 'drill', drill: d }); }
}
async function loadUnitLessons(drill) {
  const q = drill.search;
  const list = $('#unit-lesson-list'), note = $('#unit-lesson-note');
  const render = () => {
    if (S.target?.drill !== drill) return;
    const vids = S.unitLessons[q] || [];
    list.innerHTML = vids.slice(0, 3).map(v => {
      const meta = [v.duration ? (v.duration < 90 ? `${v.duration} s` : `${Math.round(v.duration / 60)} min`) : '', S.ready[v.videoId] ? `${S.ready[v.videoId]} lines ready` : ''].filter(Boolean).join(' · ');
      return `<li><button class="row" type="button" data-lesson="${esc(v.videoId)}"><span class="t">${esc(v.title)}</span>${meta ? `<span class="m">${esc(meta)}</span>` : ''}</button></li>`;
    }).join('');
    note.textContent = vids.length ? 'Open one to shadow it line by line. The back button returns you here.' : 'No lessons found for this topic.';
  };
  if (S.unitLessons[q]) { render(); return; }
  list.innerHTML = '';
  note.textContent = 'Finding Rachel’s lessons on this. The first search takes about a minute.';
  try {
    const r = await fetch(`/api/search?channel=rachel&q=${encodeURIComponent(q)}`, { cache: 'no-store' });
    if (!r.ok) throw new Error();
    S.unitLessons[q] = (await r.json()).videos || [];
    render();
  } catch {
    if (S.target?.drill === drill) note.textContent = 'Lessons need the local server. Start the booth with Start Shadow Booth.command.';
  }
}

// ---------------------------------------------------------------- library
function mergeVideos() {
  const base = S.feed || window.SB_VIDEOS;
  const custom = S.items.filter(i => i.kind === 'video').sort((a, b) => b.createdAt - a.createdAt);
  const customIds = new Set(custom.map(v => v.videoId));
  const map = new Map();
  for (const v of [...base, ...window.SB_VIDEOS]) if (!map.has(v.videoId)) map.set(v.videoId, { ...v });
  const american = S.american.filter(v => !customIds.has(v.videoId)).map(v => ({ ...v, author: 'Rachel’s English' }));
  const americanIds = new Set(american.map(v => v.videoId));
  const lessons = S.lessons.filter(v => !customIds.has(v.videoId) && !map.has(v.videoId) && !americanIds.has(v.videoId));
  const lessonIds = new Set(lessons.map(v => v.videoId));
  for (const it of S.items) {
    if (it.kind !== 'clip' || it.source !== 'yt' || map.has(it.videoId) || lessonIds.has(it.videoId) || americanIds.has(it.videoId) || customIds.has(it.videoId)) continue;
    const v = { videoId: it.videoId, title: it.videoTitle || 'YouTube video', date: '', author: S.known[it.videoId]?.author };
    if (/rachel.s english/i.test(v.author || '')) { american.push(v); americanIds.add(v.videoId); } else map.set(it.videoId, v);
  }
  S.videos = {
    custom,
    american,
    lessons,
    channel: [...map.values()].filter(v => !customIds.has(v.videoId)).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
  };
}
function clipRows(clips) {
  if (!clips.length) return '';
  const cur = S.target?.clipId;
  return `<ul class="sublist">${clips.sort((a, b) => a.start - b.start).map(c => {
    const n = takesFor(c.id).length;
    return `<li><button class="row" type="button" data-open="clip" data-id="${c.id}" aria-current="${c.id === cur}">
      <span class="t">${esc(clipLabel(c))}</span>
      <span class="m">${fmtTime(c.start)}–${fmtTime(c.end)} · ${n} take${n === 1 ? '' : 's'}</span></button></li>`;
  }).join('')}</ul>`;
}
function videoRow(v) {
  const clips = S.items.filter(i => i.kind === 'clip' && i.source === 'yt' && i.videoId === v.videoId);
  const cur = S.target?.type === 'yt' && !S.target.clipId && S.target.videoId === v.videoId;
  const length = v.duration ? (v.duration < 90 ? `${v.duration} s` : `${Math.round(v.duration / 60)} min`) : '';
  const meta = [fmtDate(v.date), length, v.author && !/vinh|rachel/i.test(v.author) ? v.author : '', S.ready[v.videoId] ? `${S.ready[v.videoId]} lines ready` : '', clips.length ? `${clips.length} clip${clips.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
  return `<li><button class="row" type="button" data-open="yt" data-id="${esc(v.videoId)}" aria-current="${cur}">
    <span class="t">${esc(v.title)}</span>${meta ? `<span class="m">${esc(meta)}</span>` : ''}</button>${clipRows(clips)}</li>`;
}
function renderLibrary() {
  const vids = S.videos;
  const lessonsHead = vids.lessons.length || S.lessonsPending
    ? `<li class="group-h label">Vinh’s lessons on clear speech</li>${vids.lessons.length ? vids.lessons.map(videoRow).join('') : '<li class="note group-h">Finding Vinh’s lessons on articulation and pronunciation…</li>'}`
    : '';
  $('#video-list').innerHTML =
    (vids.custom.length ? `<li class="group-h label">Your links</li>${vids.custom.map(videoRow).join('')}` : '') +
    (vids.american.length ? `<li class="group-h label">American accent · Rachel’s English</li>${vids.american.map(videoRow).join('')}` : '') +
    lessonsHead +
    (vids.custom.length || lessonsHead ? '<li class="group-h label">Latest from Vinh Giang · @askvinh</li>' : '') +
    vids.channel.map(videoRow).join('');

  const curSound = S.view === 'target' && S.target?.type === 'drill' ? S.target.drill.id : null;
  const byId = Object.fromEntries((window.SB_SOUNDS || []).map(d => [d.id, d]));
  $('#sound-list').innerHTML = window.SB_PATH.levels.map(L => `
    <div class="group-h label">Level ${L.n} · ${esc(L.name)}</div>
    <ul class="list">${L.units.map(id => byId[id]).filter(Boolean).map(d => {
      const tk = takesFor('drill:' + d.id).length;
      const meta = [d.skill, `${d.lines.length} lines`, tk ? `${tk} take${tk > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
      return `<li><button class="row" type="button" data-open="drill" data-id="${esc(d.id)}" aria-current="${d.id === curSound}">
        <span class="t">${esc(d.title)}</span><span class="m">${esc(meta)}</span></button></li>`;
    }).join('')}</ul>`).join('');
  renderPath();

  const order = ['Melody', 'Pause', 'Pace', 'Stress', 'Face', 'Conversation', 'My script'];
  const all = [...window.SB_DRILLS, ...customDrills()];
  const groups = [...new Set([...order, ...all.map(d => d.skill)])].filter(s => all.some(d => d.skill === s));
  const curDrill = S.target?.type === 'drill' ? S.target.drill.id : null;
  $('#drill-list').innerHTML = groups.map(skill => `
    <div class="group-h label">${esc(skill)}</div>
    <ul class="list">${all.filter(d => d.skill === skill).map(d => {
      const tk = takesFor('drill:' + d.id);
      const best = tk.length ? Math.max(...tk.map(t => t.metrics.rangeSt)) : null;
      const meta = [`${d.lines.length} line${d.lines.length > 1 ? 's' : ''}`, d.audio ? 'voiced' : '', tk.length ? `${tk.length} take${tk.length > 1 ? 's' : ''}` : '', best != null ? `best ${best.toFixed(1)} st` : ''].filter(Boolean).join(' · ');
      return `<li><button class="row" type="button" data-open="drill" data-id="${esc(d.id)}" aria-current="${d.id === curDrill}">
        <span class="t">${esc(d.title)}</span><span class="m">${esc(meta)}</span></button></li>`;
    }).join('')}</ul>`).join('');

  $('#file-list').innerHTML = S.files.slice().sort((a, b) => b.createdAt - a.createdAt).map(f => {
    const clips = S.items.filter(i => i.kind === 'clip' && i.source === 'file' && i.fileId === f.id);
    const cur = S.target?.type === 'file' && !S.target.clipId && S.target.fileId === f.id;
    const meta = [`${(f.size / 1048576).toFixed(1)} MB`, clips.length ? `${clips.length} clip${clips.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
    return `<li><button class="row" type="button" data-open="file" data-id="${f.id}" aria-current="${cur}">
      <span class="t">${esc(f.name)}</span><span class="m">${esc(meta)}</span></button>${clipRows(clips)}</li>`;
  }).join('') || '<li class="note">No files yet. A short clip of one speaker, without music, works best.</li>';
}
function setTab(tab) {
  S.tab = tab;
  Prefs.set('tab', tab);
  for (const name of ['videos', 'sounds', 'drills', 'files']) {
    $(`#tab-${name}`).setAttribute('aria-selected', String(name === tab));
    $(`#pane-${name}`).hidden = name !== tab;
  }
}

// ---------------------------------------------------------------- targets
function rememberTarget() {
  const t = S.target;
  if (!t) return;
  if (t.type === 'drill') Prefs.set('last', { type: 'drill', id: t.drill.id });
  else if (t.clipId) Prefs.set('last', { type: 'clip', id: t.clipId });
  else Prefs.set('last', { type: t.type, id: t.type === 'yt' ? t.videoId : t.fileId });
}
function renderSay() {
  const t = S.target;
  const el = $('#say');
  if (!t) { el.innerHTML = ''; return; }
  const text = targetText(t).trim();
  el.innerHTML = text
    ? text.split('\n').map(l => `<div>${renderScript(l)}</div>`).join('')
    : '<div class="dir">Type the line in the box above to see it here while you practise.</div>';
}
async function openTarget(spec, { back = null } = {}) {
  if (S.busy) { toast('Finish the round first.'); return; }
  S.view = 'target';
  Prefs.set('view', 'target');
  $('#booth').classList.remove('path-mode');
  $('#path-view').hidden = true;
  $('#path-row').setAttribute('aria-current', 'false');
  S.backTo = back;
  $('#back-to').hidden = !back;
  if (back) $('#back-to').textContent = `← Back to ${back.title}`;
  stopPlayback();
  clearTimeout(saveTimer);
  S.review = null;
  if (spec.type === 'drill') {
    S.target = { type: 'drill', drill: spec.drill, start: 0, end: 0 };
    Player.pause();
    if (spec.drill.audio) showDrillAudio(spec.drill);
    else { ++showTok; Player.kind = null; }
    $('#source-view').hidden = true;
    $('#drill-view').hidden = false;
    const d = spec.drill, custom = d.id.startsWith('d:');
    $('#drill-skill').textContent = d.skill;
    $('#drill-title').textContent = d.title;
    $('#drill-cue').textContent = d.cue || '';
    $('#drill-cue').hidden = !d.cue;
    $('#drill-meta').textContent = `${countWords(d.lines.join(' '))} words · ${expectedPauses(d.lines.join('\n')) ?? 0} marked pauses${d.audio ? ` · model voice: ${window.SB_DRILL_VOICE || 'ElevenLabs'}` : ''}`;
    $('#drill-transport').hidden = !d.audio;
    $('#drill-len').textContent = '';
    if (d.audio && Player.fileId === 'drill:' + d.id && Player.duration()) {
      S.target.end = Player.duration();
      $('#drill-len').textContent = `${S.target.end.toFixed(1)} s`;
    }
    $('#edit-drill').hidden = !custom;
    $('#delete-drill').hidden = !custom;
    $('#mode').hidden = !d.audio;
    $('#mode-help').textContent = d.audio ? MODE_HELP[S.mode] : MODE_HELP.drill;
    $('#vinh-says').hidden = !d.words?.length;
    if (d.words?.length) { if (d.words.some(w => S.wordHits[hitKey(w)])) renderSayChips(d); loadWordHits(d); }
    $('#unit-lessons').hidden = !d.search;
    if (d.search) loadUnitLessons(d);
  } else {
    S.target = { ...spec };
    $('#source-view').hidden = false;
    $('#drill-view').hidden = true;
    $('#mode').hidden = false;
    $('#mode-help').textContent = MODE_HELP[S.mode];
    const t = S.target;
    $('#src-title').textContent = sourceTitle(t);
    if (t.type === 'yt') {
      const v = findVideo(t.videoId);
      $('#src-kind').textContent = 'YouTube';
      $('#src-sub').textContent = isVinhVideo(t.videoId) ? 'Vinh Giang' : isRachelVideo(t.videoId) ? 'Rachel’s English · American' : (v?.author || 'Your link');
      $('#src-link').hidden = false;
      $('#src-link').href = `https://www.youtube.com/watch?v=${t.videoId}&t=${Math.floor(t.start)}s`;
      $('#line-text').placeholder = 'Type the words you hear. Mark pauses with | and stressed words with *word*.';
      TL.samples = null;
      TL.samplesFor = null;
      showYouTube(t.videoId, t.start);
      loadLines(t.videoId);
    } else {
      const f = S.files.find(x => x.id === t.fileId);
      $('#src-kind').textContent = 'Local file';
      $('#src-sub').textContent = String(f.type).startsWith('video') ? 'Video' : 'Audio';
      $('#src-link').hidden = true;
      $('#line-text').placeholder = 'Type the words in this line. Mark pauses with | and stressed words with *word*.';
      showFile(f);
      if (TL.samplesFor !== f.id) {
        TL.samples = null;
        TL.samplesFor = f.id;
        fileSamplesFor(f).then(x => { if (TL.samplesFor === f.id) { TL.samples = x; TL.waveKey = ''; drawTimeline(true); } })
          .catch(() => toast('This file’s audio couldn’t be read, so the waveform and melody comparison are off.'));
      }
    }
    $('#line-text').value = t.text || '';
    setSegment(t.start, t.end, { save: false });
    updateClipState();
    TL.drawKey = '';
  }
  rememberTarget();
  renderSay();
  renderLibrary();
  renderLines();
  renderTakes();
  setRound('idle', 'Ready', idleSub());
  const tk = takesFor(targetKey(S.target));
  if (tk.length) openTakeReview(tk[tk.length - 1]); else renderReview();
}
function videoTarget(videoId, start = 0) {
  return { type: 'yt', videoId, clipId: null, start, end: start + 8, text: '', videoTitle: findVideo(videoId)?.title, untouched: true };
}
function clipTarget(c) {
  return { type: c.source, videoId: c.videoId, fileId: c.fileId, clipId: c.id, start: c.start, end: c.end, text: c.text || '', videoTitle: c.videoTitle };
}
function openRef(ref) {
  if (!ref) return false;
  if (ref.type === 'clip') { const c = S.items.find(i => i.id === ref.id); if (c && (c.source === 'yt' || S.files.some(f => f.id === c.fileId))) { openTarget(clipTarget(c)); return true; } }
  if (ref.type === 'yt' && findVideo(ref.id)) { openTarget(videoTarget(ref.id)); return true; }
  if (ref.type === 'file' && S.files.some(f => f.id === ref.id)) { openTarget({ type: 'file', fileId: ref.id, clipId: null, start: 0, end: 8, text: '' }); return true; }
  if (ref.type === 'drill') { const d = drills().find(x => x.id === ref.id); if (d) { openTarget({ type: 'drill', drill: d }); return true; } }
  return false;
}

async function deleteTakes(key) {
  for (const t of S.takes.filter(x => x.targetId === key)) await Store.del('takes', t.id);
  S.takes = S.takes.filter(x => x.targetId !== key);
}

// ---------------------------------------------------------------- youtube links + files
function ytParse(s) {
  s = String(s).trim();
  if (/^[\w-]{11}$/.test(s)) return { id: s, t: 0 };
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1, 12);
    else if (host.endsWith('youtube.com')) id = u.searchParams.get('v') || (u.pathname.match(/\/(shorts|embed|live|v)\/([\w-]{11})/) || [])[2];
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    const tp = u.searchParams.get('t') || u.searchParams.get('start') || '';
    const m = tp.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    const t = m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
    return { id, t };
  } catch {
    return null;
  }
}
async function addYouTube(raw) {
  const p = ytParse(raw);
  if (!p) { toast('That doesn’t look like a YouTube video link.'); return; }
  $('#yt-url').value = '';
  if (!findVideo(p.id)) {
    let title = 'YouTube video', author = '';
    try {
      const r = await fetch(`/api/oembed?id=${encodeURIComponent(p.id)}`);
      if (r.ok) { const j = await r.json(); title = j.title || title; author = j.author || ''; }
    } catch { /* title stays generic when the local server isn't running */ }
    const v = { id: 'v:' + p.id, kind: 'video', videoId: p.id, title, author, date: '', createdAt: Date.now() };
    S.items.push(v);
    await Store.put('items', v);
    mergeVideos();
  }
  setTab('videos');
  openTarget(videoTarget(p.id, p.t));
}
async function addFile(file) {
  if (!file) return;
  if (!/^(audio|video)\//.test(file.type) && !/\.(mp3|m4a|wav|aac|ogg|oga|flac|mp4|mov|webm|m4v)$/i.test(file.name)) {
    toast('Add an audio or video file, such as MP3, M4A, WAV or MP4.');
    return;
  }
  const rec = { id: 'f:' + uid(), name: file.name, type: file.type || 'audio/*', size: file.size, blob: file, createdAt: Date.now() };
  S.files.push(rec);
  await Store.put('files', rec);
  setTab('files');
  openTarget({ type: 'file', fileId: rec.id, clipId: null, start: 0, end: 8, text: '' });
}
async function refreshFeed() {
  try {
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), 9000);
    const r = await fetch('/api/feed', { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error();
    const j = await r.json();
    if (!j.videos?.length) throw new Error();
    S.feed = j.videos;
    mergeVideos();
    renderLibrary();
    if (S.target?.type === 'yt') $('#src-title').textContent = sourceTitle(S.target);
    $('#feed-note').textContent = 'Rachel’s English for American sounds, Vinh Giang for delivery. Updated just now. Each video is split into lines from its captions, ready to shadow.';
    fetch('/api/feed?channel=rachel', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => {
      if (j?.videos?.length) { S.american = j.videos; mergeVideos(); renderLibrary(); }
    }).catch(() => {});
  } catch {
    $('#feed-note').textContent = 'Saved list of Vinh Giang’s uploads (19 Oct 2026). Start the booth with serve.py to load the newest ones.';
  }
}

// ---------------------------------------------------------------- drill editor
const dlg = $('#drill-dlg');
let editing = null;
function openDrillEditor(d) {
  editing = d || null;
  $('#drill-dlg-h').textContent = d ? 'Edit drill' : 'New drill';
  $('#d-title').value = d?.title || '';
  $('#d-skill').value = d?.skill || 'My script';
  $('#d-cue').value = d?.cue || '';
  $('#d-lines').value = d ? d.lines.join('\n') : '';
  dlg.showModal();
  $('#d-title').focus();
}
$('#drill-form').addEventListener('submit', async e => {
  e.preventDefault();
  const lines = $('#d-lines').value.split('\n').map(l => l.trim()).filter(Boolean);
  const title = $('#d-title').value.trim();
  if (!title || !lines.length) return;
  const d = editing || { id: 'd:' + uid(), kind: 'drill', createdAt: Date.now() };
  Object.assign(d, { title, skill: $('#d-skill').value, cue: $('#d-cue').value.trim(), lines, updatedAt: Date.now() });
  if (!editing) S.items.push(d);
  await Store.put('items', d);
  dlg.close();
  setTab('drills');
  openTarget({ type: 'drill', drill: d });
});
$('#d-cancel').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => {
  const b = e.target.closest('[data-ins]');
  if (!b) return;
  const ta = $('#d-lines'), ins = b.dataset.ins;
  const [a, z] = [ta.selectionStart, ta.selectionEnd];
  const sel = ta.value.slice(a, z);
  const text = ins === '**' ? `*${sel || 'word'}*` : ` ${ins} `;
  ta.setRangeText(text, a, z, 'end');
  ta.focus();
});

// ---------------------------------------------------------------- events
function syncSpeaker() {
  [...$('#speaker').children].forEach(x => x.setAttribute('aria-pressed', String(x.dataset.speaker === S.speaker)));
  $('#find-q').placeholder = S.speaker === 'vinh' ? 'Hear Vinh say a word or phrase' : 'Hear a native American speaker say a word';
}
function syncSpeed() {
  for (const id of ['#speed', '#drill-speed']) [...$(id).children].forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.speed === S.speed)));
}
function bind() {
  $('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
  $('.library').addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    const { open, id } = b.dataset;
    if (open === 'path') openPath();
    else if (open === 'yt') openTarget(videoTarget(id));
    else if (open === 'clip') { const c = S.items.find(i => i.id === id); if (c) openTarget(clipTarget(c)); }
    else if (open === 'drill') { const d = drills().find(x => x.id === id); if (d) openTarget({ type: 'drill', drill: d }); }
    else if (open === 'file') openTarget({ type: 'file', fileId: id, clipId: null, start: 0, end: 8, text: '' });
  });
  $('#add-yt').addEventListener('submit', e => { e.preventDefault(); addYouTube($('#yt-url').value); });
  $('#file-input').addEventListener('change', e => { addFile(e.target.files[0]); e.target.value = ''; });
  const drop = $('#file-drop');
  drop.addEventListener('dragover', e => { e.preventDefault(); });
  drop.addEventListener('drop', e => { e.preventDefault(); addFile(e.dataTransfer.files[0]); });
  $('#new-drill').addEventListener('click', () => openDrillEditor(null));
  $('#edit-drill').addEventListener('click', () => openDrillEditor(S.target.drill));
  $('#delete-drill').addEventListener('click', e => armed(e.currentTarget, 'Delete drill and its takes', async () => {
    const d = S.target.drill;
    await deleteTakes('drill:' + d.id);
    S.items = S.items.filter(i => i.id !== d.id);
    await Store.del('items', d.id);
    openTarget({ type: 'drill', drill: window.SB_DRILLS[0] });
    renderStats();
  }));

  $('#play-line').addEventListener('click', playLine);
  $('#drill-play').addEventListener('click', playLine);
  $('#say-chips').addEventListener('click', e => {
    const b = e.target.closest('[data-word]');
    const drill = S.target?.drill;
    if (!b || !drill) return;
    const w = b.dataset.word, hits = S.wordHits[w] || [];
    if (!hits.length) return;
    S.hitCursor[w] = ((S.hitCursor[w] ?? -1) + 1) % hits.length;
    openHit(hits[S.hitCursor[w]], drill);
  });
  $('#back-to').addEventListener('click', () => { if (S.backTo) openTarget({ type: 'drill', drill: S.backTo }); });
  $('#path-levels').addEventListener('click', e => { const b = e.target.closest('[data-unit]'); if (b) openUnit(b.dataset.unit); });
  $('#path-next').addEventListener('click', e => openUnit(e.currentTarget.dataset.unit));
  $('#unit-lesson-list').addEventListener('click', e => {
    const b = e.target.closest('[data-lesson]');
    const drill = S.target?.drill;
    if (!b || !drill) return;
    const v = (S.unitLessons[drill.search] || []).find(x => x.videoId === b.dataset.lesson);
    if (!v) return;
    S.known[v.videoId] = { title: v.title, author: 'Rachel’s English' };
    openTarget(videoTarget(v.videoId), { back: drill });
  });
  $('#speaker').addEventListener('click', e => {
    const b = e.target.closest('[data-speaker]');
    if (!b) return;
    S.speaker = b.dataset.speaker;
    Prefs.set('speaker', S.speaker);
    syncSpeaker();
    if (S.target?.type === 'drill' && S.target.drill.words?.length) loadWordHits(S.target.drill);
    if (S.find?.q) runFind(S.find.q);
  });
  $('#find-form').addEventListener('submit', e => { e.preventDefault(); runFind($('#find-q').value); });
  $('#find-results').addEventListener('click', e => {
    const b = e.target.closest('[data-find]');
    if (b && S.find?.hits[+b.dataset.find]) openHit(S.find.hits[+b.dataset.find]);
  });
  $('#line-list').addEventListener('click', e => { const b = e.target.closest('[data-line]'); if (b) selectLine(+b.dataset.line); });
  $('#prev-line').addEventListener('click', () => stepLine(-1));
  $('#next-line').addEventListener('click', () => stepLine(1));
  $('#lines-retry').addEventListener('click', () => { if (S.target?.type === 'yt') loadLines(S.target.videoId, { retry: true }); });
  const toggleLoop = () => {
    S.loop = !S.loop;
    for (const id of ['#loop', '#drill-loop']) $(id).setAttribute('aria-pressed', String(S.loop));
  };
  $('#loop').addEventListener('click', toggleLoop);
  $('#drill-loop').addEventListener('click', toggleLoop);
  const pickSpeed = e => {
    const b = e.target.closest('[data-speed]');
    if (!b || S.busy) return;
    S.speed = +b.dataset.speed;
    Prefs.set('speed', S.speed);
    syncSpeed();
    if (S.playing) Player.setRate(S.speed);
    setRound('idle', 'Ready', idleSub());
  };
  $('#speed').addEventListener('click', pickSpeed);
  $('#drill-speed').addEventListener('click', pickSpeed);
  $('#mode').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]');
    if (!b || S.busy) return;
    S.mode = b.dataset.mode;
    Prefs.set('mode', S.mode);
    [...$('#mode').children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('#mode-help').textContent = MODE_HELP[S.mode];
    setRound('idle', 'Ready', idleSub());
  });
  $('#zoom').addEventListener('click', e => {
    S.zoom = !S.zoom;
    e.currentTarget.setAttribute('aria-pressed', String(S.zoom));
    drawTimeline(true);
  });
  for (const id of ['seg-a', 'seg-b']) {
    const el = $('#' + id);
    el.addEventListener('change', () => {
      const v = parseTime(el.value), t = S.target;
      if (isNaN(v)) { setSegment(t.start, t.end, { save: false }); return; }
      if (id === 'seg-a') setSegment(v, t.end); else setSegment(t.start, v);
    });
    el.addEventListener('keydown', e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 1 : 0.1), t = S.target;
      if (id === 'seg-a') setSegment(t.start + d, t.end); else setSegment(t.start, t.end + d);
    });
  }
  $('#set-a').addEventListener('click', () => {
    const t = S.target, p = Player.time();
    setSegment(p, t.end > p + 0.4 ? t.end : p + (t.end - t.start));
  });
  $('#set-b').addEventListener('click', () => {
    const t = S.target, p = Player.time();
    setSegment(t.start < p - 0.4 ? t.start : Math.max(0, p - (t.end - t.start)), p);
  });
  $('#line-text').addEventListener('input', e => {
    S.target.untouched = false;
    S.target.text = e.target.value;
    renderSay();
    scheduleSave();
  });
  $('#save-clip').addEventListener('click', () => saveClip(false));
  $('#new-clip').addEventListener('click', () => {
    const t = S.target, p = Player.time();
    const spec = { ...t, clipId: null, start: p, end: p + 6, text: '' };
    openTarget(spec);
  });
  $('#delete-clip').addEventListener('click', e => armed(e.currentTarget, 'Delete clip and its takes', async () => {
    const t = S.target;
    await deleteTakes(t.clipId);
    S.items = S.items.filter(i => i.id !== t.clipId);
    await Store.del('items', t.clipId);
    const spec = { ...t, clipId: null };
    openTarget(spec);
    renderStats();
  }));

  $('#rec').addEventListener('click', startRound);
  $('#play-me').addEventListener('click', () => {
    const R = S.review;
    if (!R) return;
    stopPlayback();
    playBlob(R.take.blob, ++playTok).catch(() => {});
  });
  $('#play-model').addEventListener('click', () => {
    const R = S.review;
    if (!R?.take.seg || S.busy) return;
    stopPlayback();
    playSegment(R.take.seg.start, R.take.seg.end, R.take.speed, ++playTok).catch(e => { if (!e.cancelled) toast(e.message); });
  });
  $('#play-both').addEventListener('click', async () => {
    const R = S.review;
    if (!R?.take.seg || S.busy) return;
    stopPlayback();
    const tok = ++playTok;
    try {
      await playSegment(R.take.seg.start, R.take.seg.end, R.take.speed, tok);
      await sleep(350, tok);
      await playBlob(R.take.blob, tok);
    } catch (e) {
      if (!e.cancelled) toast(e.message);
    }
  });
  $('#checks').addEventListener('click', async e => {
    const b = e.target.closest('[data-check]');
    const R = S.review;
    if (!b || !R) return;
    const k = b.dataset.check, v = +b.dataset.v;
    R.take.ratings[k] = R.take.ratings[k] === v ? 0 : v;
    [...b.parentElement.children].forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v === R.take.ratings[k])));
    await Store.put('takes', R.take);
    renderTakes();
  });
  let noteTimer;
  $('#take-note').addEventListener('input', e => {
    const R = S.review;
    if (!R) return;
    R.take.note = e.target.value;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => Store.put('takes', R.take), 500);
  });
  $('#take-list').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const take = S.takes.find(t => t.id === b.dataset.id);
    if (!take) return;
    if (b.dataset.act === 'review') openTakeReview(take);
    else if (b.dataset.act === 'play') { stopPlayback(); playBlob(take.blob, ++playTok).catch(() => {}); }
    else if (b.dataset.act === 'del') {
      armed(b, 'Confirm', async () => {
        S.takes = S.takes.filter(t => t.id !== take.id);
        await Store.del('takes', take.id);
        if (S.review?.take.id === take.id) { S.review = null; renderReview(); }
        renderTakes();
        renderStats();
        renderLibrary();
      });
    }
  });

  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey || S.view === 'path') return;
    if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); playLine(); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); startRound(); }
    else if (e.key === 'l' || e.key === 'L') { $('#loop').click(); }
    else if (e.key === 'n' || e.key === 'N') { stepLine(1); }
    else if (e.key === 'p' || e.key === 'P') { stepLine(-1); }
    else if (e.key === 'Escape') { if (S.busy) cancelRound(); else stopPlayback(); }
  });
  Player.el.addEventListener('loadedmetadata', () => {
    const t = S.target;
    if (t && t.type === 'drill' && Player.kind === 'drill') {
      t.end = Player.duration();
      $('#drill-len').textContent = `${t.end.toFixed(1)} s`;
      if (!S.busy) setRound('idle', 'Ready', idleSub());
      return;
    }
    if (t && t.type === 'file') {
      const D = Player.duration();
      if (!t.clipId && t.end > D) setSegment(0, Math.min(8, D), { save: false });
      Player.seek(t.start);
      drawTimeline(true);
    }
  });
  const redraw = () => { TL.waveKey = ''; drawTimeline(true); drawContour(); if (S.target) renderTakes(); if (!S.rec) drawLive(null); };
  new ResizeObserver(() => redraw()).observe($('#booth'));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', redraw);
}

let lastPh = '';
function tick() {
  const t = S.target;
  if (t && t.type !== 'drill') {
    const txt = fmtTime(Player.time());
    if (txt !== lastPh) { $('#playhead').textContent = txt; lastPh = txt; }
    drawTimeline();
  }
  requestAnimationFrame(tick);
}

async function boot() {
  buildMeter();
  const [items, files, takes] = await Promise.all([Store.all('items'), Store.all('files'), Store.all('takes')]);
  S.items = items;
  S.files = files;
  S.takes = takes;
  S.speed = Prefs.get('speed', 1);
  S.mode = Prefs.get('mode', 'echo');
  syncSpeed();
  S.speaker = Prefs.get('speaker', 'american');
  syncSpeaker();
  [...$('#mode').children].forEach(x => x.setAttribute('aria-pressed', String(x.dataset.mode === S.mode)));
  mergeVideos();
  bind();
  setTab(Prefs.get('tab', 'videos'));
  renderStats();
  if (!openRef(Prefs.get('last', null))) openTarget(videoTarget(window.SB_VIDEOS[0].videoId));
  if (Prefs.get('view', 'target') === 'path' || !Prefs.get('pathSeen', false)) {
    Prefs.set('pathSeen', true);
    setTab('sounds');
    openPath();
  }
  requestAnimationFrame(tick);
  refreshFeed();
  refreshReady();
  setInterval(refreshReady, 30000);
  if (!Store.persistent) toast('This browser is blocking storage, so takes disappear when you close the tab.');
}
boot();
})();
