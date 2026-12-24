// Measures the finished recordings with the booth's own analysis, so the numbers on screen describe what people hear.
//   node scripts/measure.mjs <the voice folder>
// Reads row and word times from <folder>/done.json (made by voice.py) and writes data/demos/demos.json and data/demos/lines.json.
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { jobs } from './jobs.mjs';
import { analyzeSamples } from '../js/analysis.js';
import { voiceReadings, coach } from '../js/coach.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), state = JSON.parse(fs.readFileSync(path.join(process.argv[2], 'done.json')));
const read = file => new Promise(res => { const p = spawn('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-']), parts = []; p.stdout.on('data', d => parts.push(d)); p.on('close', () => { const b = Buffer.concat(parts); res(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); }); });
const out = { demos: {}, lines: {} }, odd = [], paces = [], short = n => +n.toFixed(2);
async function one(j) {
  const s = state[j.id], file = path.join(root, j.file);
  if (!s || !fs.existsSync(file)) { odd.push([j.id, 'missing']); return; }
  const x = await read(file), said = j.rows.map(r => r.text.replace(/\*/g, '')), words = said.join(' ').split(/\s+/).filter(w => /[a-z0-9]/i.test(w)).length;
  const a = analyzeSamples(x, 'word '.repeat(words)), all = coach({ a, voice: voiceReadings(a), words, wpm: a.wpm, fillers: [] }).all, peak = 0.24;
  let lev = '';
  for (let i = 0; i < x.length; i += 800) { let e = 0; const n = Math.min(800, x.length - i); for (let k = i; k < i + n; k++) e += x[k] ** 2; lev += Math.min(9, Math.round((Math.sqrt(e / n) / peak) * 9)); }
  // The melody, ten times a second. k is the middle of the voice, a is 8 semitones under it, y is 12 over it, a space is no voice.
  let mel = '';
  for (let i = 0; i < a.n; i += 10) { const st = []; for (let k = i; k < Math.min(a.n, i + 10); k++) if (a.hz[k] > 0) st.push(12 * Math.log2(a.hz[k] / a.medianHz)); st.sort((m, n) => m - n); mel += st.length > 2 ? String.fromCharCode(97 + Math.max(0, Math.min(24, Math.round(st[st.length >> 1] * 1.2) + 10))) : ' '; }
  const row = { dur: s.dur, at: s.at, w: s.w.map(r => r.map(t => t.map(short))), lev, mel };
  if (j.kind === 'demos') {
    const got = Object.fromEntries(all.filter(g => ['pauses', 'pace', 'slow', 'melody', 'flow'].includes(g.k)).map(g => [g.k === 'slow' ? 'pace' : g.k, g.you]));
    row.stats = { ...got, fillers: 'None' };
    paces.push([j.id, Math.round(a.wpm)]);
    if (a.wpm < 95 || a.wpm > 185) odd.push([j.id, Math.round(a.wpm) + ' words a minute']);
  }
  out[j.kind][j.id] = row;
}
const queue = jobs(), all = queue.length;
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await one(queue.shift()); }));
for (const k of ['demos', 'lines']) fs.writeFileSync(path.join(root, `data/demos/${k}.json`), JSON.stringify(Object.fromEntries(Object.entries(out[k]).sort())));
const mid = paces.map(p => p[1]).sort((a, b) => a - b);
console.log(`${Object.keys(out.demos).length} demos and ${Object.keys(out.lines).length} lines of ${all}. Pace: ${mid[0]} to ${mid.at(-1)}, middle ${mid[mid.length >> 1]} words a minute`);
if (odd.length) console.log(odd.map(o => o.join(': ')).join('\n'));
