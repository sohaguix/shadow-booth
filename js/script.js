// Script notation: *word* = stress, | = short pause, || = long pause, ↗ ↘ = pitch, [text] = a direction that isn't spoken.
import { esc } from './util.js';

export const plainText = s => String(s || '').replace(/\[[^\]]*\]/g, ' ').replace(/\*/g, '').replace(/[|↗↘]/g, ' ').replace(/\s+/g, ' ').trim();
export const wordsOf = s => plainText(s).match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) || [];
export const countWords = s => wordsOf(s).length;
export function expectedPauses(text) {
  const t = String(text || '').trim();
  if (!t.includes('|')) return null;
  const marks = (t.match(/\|+/g) || []).length;
  return /\|\s*$/.test(t) ? marks - 1 : marks;
}
// Word lists ("hot | got | stop") are meant to be slow, so pace only counts for real phrases.
export const isPhrase = text => countWords(text) / ((expectedPauses(text) ?? 0) + 1) >= 3;
// Filler words in a transcript. "Like" only counts when it isn't doing a real job ("I like", "looks like").
const FILLER = /\b(?:u+m+|u+h+|e+r+m*|hmm+|you know|i mean|kind of|sort of|basically|actually|literally|like)\b/gi;
const REAL_LIKE = /\b(?:i|you|we|they|to|would|i'd|you'd|we'd|they'd|don't|didn't|really|feel|feels|felt|look|looks|looked|sound|sounds|sounded|seem|seems|things|something|anything|nothing|is|was|it's|that's|are|were|people|more|not|just|much)\s$/i;
export function findFillers(text) {
  const t = String(text || '').replace(/’/g, "'"), out = [];
  for (const m of t.matchAll(FILLER)) {
    const w = m[0].toLowerCase();
    if (w === 'like' && REAL_LIKE.test(t.slice(0, m.index))) continue;
    if (w === 'you know' && /^\s+(?:what|how|why|who|where|when|that|if|the|this)\b/i.test(t.slice(m.index + m[0].length))) continue;
    if (/^(kind|sort) of$/.test(w) && /\b(?:a|the|this|that|what|some|any|one|every|each|same|right)\s$/i.test(t.slice(0, m.index))) continue;
    out.push({ w, at: m.index, len: m[0].length });
  }
  return out;
}
export function renderScript(text) {
  return esc(text)
    .replace(/\[([^\]]+)\]/g, '<span class="dir">$1</span>')
    .replace(/\*([^*]+)\*/g, '<strong class="stress">$1</strong>')
    .replace(/\|\|/g, '<span class="pz" title="Long pause">‖</span>')
    .replace(/\|/g, '<span class="pz" title="Short pause">|</span>')
    .replace(/↗/g, '<span class="pitch" title="Pitch rises">↗</span>')
    .replace(/↘/g, '<span class="pitch" title="Pitch falls">↘</span>')
    .replace(/ (<span class="(?:pz|pitch)")/g, '\u00a0$1'); // a mark never starts a line
}
