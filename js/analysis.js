// Voice measurements: pitch, pauses, volume and pace, all computed in the browser.
import { countWords } from './script.js';

// ---------------------------------------------------------------- analysis
// Everything is analysed as 16 kHz mono: 10 ms hops, a YIN pitch tracker for 70–450 Hz.
export const SR = 16000, HOP = 160, WIN = 384, FMIN = 70, FMAX = 450;
export const HOP_S = HOP / SR;

export function yin(x, off, W, sr, d) {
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

export function analyzeSamples(x, text = '') {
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
export function melodyMatch(a, b) {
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

// Where your tune is furthest from the model's: a stretch of the line, as shares of its length.
export function tuneGap(you, model) {
  if (!you?.spoke || !model?.spoke) return null;
  const NB = 24, A = contourBins(you, NB), B = contourBins(model, NB), both = A.map((v, i) => (isFinite(v) && isFinite(B[i]) ? v - B[i] : null));
  let best = null;
  for (let i = 0; i + 3 < NB; i++) { const w = both.slice(i, i + 4).filter(v => v != null); if (w.length < 3) continue; const m = w.reduce((a, b) => a + b, 0) / w.length; if (!best || Math.abs(m) > Math.abs(best.by)) best = { from: i / NB, to: (i + 4) / NB, by: m }; }
  return best && Math.abs(best.by) >= 3 ? best : null;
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
export const samplesOf = async blob => to16k(await decodeBlob(blob));
