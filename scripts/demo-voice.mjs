// Speaks the demo talks in data/demos/scripts.js and measures them with the booth's own analysis.
// Needs Node and ffmpeg. In a folder outside this repo: npm i kokoro-js, then
//   node <repo>/scripts/demo-voice.mjs <that folder> [id …]
//   node scripts/demo-voice.mjs --measure        (only measures the files again)
// The voices are stock voices from Kokoro-82M (Apache 2.0), listed in data/cast.js. None of them copies a teacher in the library.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { createRequire } from 'module';
import { pathToFileURL, fileURLToPath } from 'url';
import { SCRIPTS } from '../data/demos/scripts.js';
import { CAST, castOf } from '../data/cast.js';
import { analyzeSamples } from '../js/analysis.js';
import { voiceReadings, coach } from '../js/coach.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [work, ...only] = process.argv.slice(2), file = path.join(root, 'data/demos/demos.json');
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, RATE = 24000, mp3 = id => path.join(root, `audio/demos/${id}.mp3`);
const rowsOf = id => SCRIPTS[id].split('\n').map(l => l.split('|').map(s => s.trim())), said = t => t.replace(/\*/g, '');

// Reads the finished file back, so the numbers describe what people hear.
function measure(id) {
  const out = spawnSync('ffmpeg', ['-v', 'error', '-i', mp3(id), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }).stdout, x = new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + out.length));
  const rows = rowsOf(id), words = rows.reduce((n, r) => n + said(r[1]).split(/\s+/).filter(Boolean).length, 0), moves = rows.filter(r => !/^(home|stand|look|breathe|mic)/.test(r[0])).length;
  const a = analyzeSamples(x, 'word '.repeat(words)), all1 = coach({ a, voice: voiceReadings(a), words, wpm: a.wpm, fillers: [] }).all, peak = 0.22;
  let lev = '';
  for (let i = 0; i < x.length; i += 800) { let s = 0; const n = Math.min(800, x.length - i); for (let j = i; j < i + n; j++) s += x[j] ** 2; lev += Math.min(9, Math.round((Math.sqrt(s / n) / peak) * 9)); }
  const stats = Object.fromEntries(all1.filter(g => ['pauses', 'pace', 'slow', 'melody', 'flow'].includes(g.k)).map(g => [g.k === 'slow' ? 'pace' : g.k, g.you]));
  Object.assign(all[id], { lev, stats: { ...stats, hands: `${moves} gestures`, fillers: 'None' } });
  fs.writeFileSync(file, JSON.stringify(all));
  return { wpm: Math.round(a.wpm), weak: all1.filter(g => g.score < 80).map(g => `${g.k} ${g.score} ${g.you}`) };
}
if (work === '--measure') { for (const id of Object.keys(SCRIPTS)) if (all[id]) { const r = measure(id); console.log(id, r.wpm, r.weak.join('; ')); } process.exit(); }

const { KokoroTTS } = await import(pathToFileURL(createRequire(path.resolve(work, 'x.js')).resolve('kokoro-js')).href);
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
const trim = x => { const loud = v => Math.abs(v) > 0.008; let a = x.findIndex(loud), b = x.length - 1; while (b > a && !loud(x[b])) b--; return x.slice(Math.max(0, a - 480), Math.min(x.length, b + 960)); };
async function speak(id, speed) {
  const parts = [new Float32Array(RATE * 0.35)], times = [];
  let at = 0.35;
  for (const [, text, gap] of rowsOf(id)) {
    const x = text ? trim((await tts.generate(said(text), { voice: CAST[castOf(id)].voice, speed })).audio) : new Float32Array(0);
    times.push([+at.toFixed(2), +(at + x.length / RATE).toFixed(2)]);
    parts.push(x, new Float32Array(Math.round(RATE * gap)));
    at += x.length / RATE + +gap;
  }
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-17:TP=-2', '-ar', '24000', '-b:a', '48k', mp3(id)], { input: Buffer.concat(parts.map(p => Buffer.from(p.buffer, p.byteOffset, p.byteLength))) });
  all[id] = { dur: +at.toFixed(1), at: times };
  return measure(id);
}
for (const id of Object.keys(SCRIPTS)) {
  if (only.length && !only.includes(id)) continue;
  let r = await speak(id, 0.8);
  if (r.wpm > 160) r = await speak(id, Math.max(0.68, 0.8 * (150 / r.wpm))); // the course teaches 115 to 165 words a minute
  console.log(id, castOf(id), all[id].dur, 's', JSON.stringify(r));
}
