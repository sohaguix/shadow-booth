// One score per take, 0 to 100, from whatever could be measured. Weights are renormalised over the parts present.
import { clamp } from './util.js';
import { expectedPauses, isPhrase } from './script.js';

export const SOLID_SCORE = 75, SOLID_TAKES = 3;
const band = (v, lo, hi, zeroLo, zeroHi) => (v < lo ? clamp((v - zeroLo) / (lo - zeroLo), 0, 1) : v > hi ? clamp((zeroHi - v) / (zeroHi - hi), 0, 1) : 1) * 100;
const near = (v, target, slack) => clamp(1 - Math.max(0, Math.abs(v / target - 1) - slack) / 0.6, 0, 1) * 100;

export function scoreParts({ metrics: m, model, text, speed = 1, words }) {
  const parts = [];
  if (words?.total) parts.push({ k: 'words', label: 'Words understood', w: 50, score: (words.ok / words.total) * 100, value: `${words.ok} of ${words.total}`, hint: 'What speech recognition made out' });
  if (m.match != null) parts.push({ k: 'match', label: 'Melody match', w: 15, score: clamp(m.match / 75, 0, 1) * 100, value: `${m.match}%`, hint: 'How closely your pitch follows the model' });
  parts.push(model
    ? { k: 'melody', label: 'Melody range', w: 20, score: clamp(m.rangeSt / (model.rangeSt * 0.85 || 1), 0, 1) * 100, value: `${m.rangeSt.toFixed(1)} st`, hint: `Model: ${model.rangeSt.toFixed(1)} semitones` }
    : { k: 'melody', label: 'Melody range', w: 20, score: clamp(m.rangeSt / 6, 0, 1) * 100, value: `${m.rangeSt.toFixed(1)} st`, hint: 'Lively speech: 6 semitones or more' });
  const want = model ? model.pauseCount : expectedPauses(text);
  if (want) parts.push({ k: 'pauses', label: 'Pauses', w: 15, score: clamp(m.pauseCount / want, 0, 1) * 100, value: `${m.pauseCount} of ${want}`, hint: m.pauseCount ? `Longest ${m.longestPause.toFixed(1)} s` : 'None longer than a quarter second' });
  if (model) { const t = model.span / speed; parts.push({ k: 'pace', label: 'Length', w: 15, score: near(m.span, t, 0.12), value: `${m.span.toFixed(1)} s`, hint: `Model: ${t.toFixed(1)} s at ${speed}×` }); }
  else if (m.wpm && isPhrase(text)) parts.push({ k: 'pace', label: 'Pace', w: 15, score: band(m.wpm, 115, 170, 40, 260), value: `${Math.round(m.wpm)} wpm`, hint: 'Clear speech: 130 to 160 words a minute' });
  return parts;
}
export function totalScore(parts) {
  const w = parts.reduce((s, p) => s + p.w, 0);
  return w ? Math.round(parts.reduce((s, p) => s + p.score * p.w, 0) / w) : null;
}
// Talks from before the coach were scored on pace, fillers, pauses, melody and length. New ones use coachScore.
function talkParts({ metrics: m, talk: k }) {
  const min = Math.max(0.25, m.span / 60), parts = [], [lo, hi] = k.secs;
  if (k.words) {
    parts.push({ k: 'pace', label: 'Pace', w: 25, score: band(m.wpm || 0, 115, 165, 50, 230), value: `${Math.round(m.wpm || 0)} wpm`, hint: 'Easy to follow: 115 to 165 words a minute, pauses included' });
    parts.push({ k: 'fillers', label: 'Fillers', w: 25, score: clamp(1 - (k.fillers / min - 1) / 7, 0, 1) * 100, value: `${k.fillers}`, hint: `${(k.fillers / min).toFixed(1)} a minute. Speech recognition often drops “um”, so listen for those` });
  }
  parts.push({ k: 'pauses', label: 'Pauses', w: 20, score: clamp(k.pauses / min / 5, 0, 1) * 100, value: `${k.pauses}`, hint: 'Half a second or longer. Aim for five or more a minute' });
  parts.push({ k: 'melody', label: 'Melody range', w: 15, score: clamp(m.rangeSt / 6, 0, 1) * 100, value: `${m.rangeSt.toFixed(1)} st`, hint: 'Lively speech: 6 semitones or more' });
  parts.push({ k: 'length', label: 'Length', w: 15, score: band(k.dur, lo, hi, 0, hi * 2), value: mmss(k.dur), hint: `Aim for ${mmss(lo)} to ${mmss(hi)}` });
  return parts;
}
export const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const takeParts = t => t.talk ? talkParts(t) : scoreParts({ metrics: t.metrics, model: t.model, text: t.text, speed: t.speed, words: t.words });
export function takeScore(t) { // takes from the first release have no stored score, so work it out once
  if (t.score == null) t.score = totalScore(takeParts(t));
  return t.score;
}
export const grade = s => (s >= SOLID_SCORE ? 'good' : s >= 50 ? 'ok' : 'low');
export const GRADE_WORD = { good: 'On target', ok: 'Close', low: 'Work on this' };
