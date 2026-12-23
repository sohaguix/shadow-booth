// "Hear the difference": one script read two ways by the browser's own voice, so there is nothing to download.
import { plainText } from './script.js';
import { stopAll } from './player.js';

const synth = window.speechSynthesis;
export const canSpeak = () => !!synth && 'SpeechSynthesisUtterance' in window;
export const HEAR = { pause: ['Without pauses', 'With pauses'], pace: ['One speed', 'Changing speed'], ends: ['Rising at the end', 'Falling at the end'] };
let now = null;
synth?.getVoices(); // the list loads in the background, so ask early
function voice() {
  const en = (synth.getVoices() || []).filter(v => /^en[-_]/i.test(v.lang)), us = en.filter(v => /US/i.test(v.lang)), pool = us.length ? us : en;
  return pool.find(v => /natural|premium|enhanced|samantha|google us/i.test(v.name)) || pool.find(v => v.default) || pool[0] || null;
}
// → [{ text, rate }] or a number of silent milliseconds
export function plan(kind, script, better) {
  const ideas = script.split('||').map(s => s.trim()).filter(Boolean), flat = s => plainText(s);
  if (kind === 'ends') return ideas.flatMap(s => [{ text: better ? flat(s) : flat(s).replace(/[.!]$/, '?'), rate: 0.95 }, 450]);
  if (kind === 'pace') return better ? ideas.flatMap(s => [{ text: flat(s), rate: s.includes('*') ? 0.62 : 1.2 }, 800]) : [{ text: flat(script), rate: 1 }];
  if (!better) return [{ text: flat(script).replace(/[.,?!:]/g, ''), rate: 1.2 }];
  return ideas.flatMap(s => [...s.split('|').flatMap(x => [{ text: flat(x), rate: 0.95 }, 380]).slice(0, -1), 1000]);
}
const sayOne = (part, token) => new Promise(res => {
  const u = new SpeechSynthesisUtterance(part.text), v = voice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
  u.rate = part.rate;
  let watch = 0, limit = 0;
  const end = ok => { clearInterval(watch); clearTimeout(limit); res(ok); };
  u.onend = () => end(true);
  u.onerror = () => end(false);
  watch = setInterval(() => { if (token.stopped) { synth.cancel(); end(false); } }, 80);
  limit = setTimeout(() => { synth.cancel(); end(false); }, 4000 + part.text.length * 160); // some browsers never report the end
  synth.speak(u);
});
export async function hear(kind, script, better) {
  hush();
  stopAll();
  const token = now = { stopped: false };
  for (const p of plan(kind, script, better)) {
    if (token.stopped) return true;
    if (typeof p === 'number') await new Promise(r => setTimeout(r, p)); else if (!(await sayOne(p, token)) && !token.stopped) return false;
  }
  return true;
}
export function hush() { if (now) now.stopped = true; now = null; synth?.cancel(); }
