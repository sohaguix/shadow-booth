// Word check: the browser's own speech recognition turns a take into text, and we compare it with the script.
// It tells you whether an English listener's software understood each word. It does not grade single sounds.
import { wordsOf } from './script.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechSupported = !!SR;

export function startSpeech() {
  if (!SR) return null;
  const finals = [];
  let interim = '', closed = false, error = null, r, resolve;
  const ended = new Promise(res => { resolve = res; });
  const begin = () => {
    r = new SR();
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = e => {
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finals.push(e.results[i][0].transcript); else interim += e.results[i][0].transcript;
      }
    };
    r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') error = e.error; };
    r.onend = () => {
      if (interim) { finals.push(interim); interim = ''; }
      if (closed || error) resolve(); else try { begin(); } catch { resolve(); } // browsers end early after a pause
    };
    r.start();
  };
  try { begin(); } catch { return null; }
  return {
    cancel() { closed = true; try { r.abort(); } catch { /* already ended */ } },
    async finish() {
      closed = true;
      try { r.stop(); } catch { /* already ended */ }
      await Promise.race([ended, new Promise(res => setTimeout(res, 2500))]);
      const text = [...finals, interim].join(' ').replace(/\s+/g, ' ').trim();
      return { text, error: text ? null : error };
    },
  };
}
export const SPEECH_ERRORS = {
  'network': 'Word check couldn’t reach the browser’s speech service. Your take is saved.',
  'not-allowed': 'The browser blocked speech recognition, so this take has no word check.',
  'service-not-allowed': 'This browser doesn’t allow speech recognition, so this take has no word check.',
};

// ---------------------------------------------------------------- comparing words
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const SMALL = Object.fromEntries([...ONES.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, 20 + i * 10])]);
const SAME = ['see sea c', 'two to too 2', 'four for 4', 'right write', 'there their', 'know no', 'way weigh', 'be bee b', 'by buy', 'here hear', 'week weak',
  'wood would', 'meet meat', 'read red', 'road rode', 'son sun', 'new knew', 'great grate', 'whole hole', 'one won 1', 'eight ate 8', 'wear where', 'our hour',
  'sell cell', 'sort sought', 'feet feat', 'mail male', 'ok okay', 'lorry lorrie', 'you u', 'why y', 'tea t', 'are r', 'sew so', 'practice practise', 'center centre'];
const CANON = new Map(SAME.flatMap(g => { const w = g.split(' '); return w.map(x => [x, w[0]]); }));
const SPLIT = { gonna: 'going to', wanna: 'want to', gotta: 'got to', hafta: 'have to', kinda: 'kind of', dunno: "don't know", "can't": 'can not', cannot: 'can not', "won't": 'will not' };
const TAILS = [["n't", 'not'], ["'m", 'am'], ["'re", 'are'], ["'ve", 'have'], ["'ll", 'will'], ["'d", 'would'], ["'s", 'is']];

function tokens(word) {
  const w = word.toLowerCase().replace(/’/g, "'");
  if (SPLIT[w]) return SPLIT[w].split(' ').flatMap(tokens);
  for (const [tail, full] of TAILS) if (w.endsWith(tail) && w.length > tail.length) return [...tokens(w.slice(0, -tail.length)), full];
  return [w.replace(/'/g, '')];
}
// "two hundred" and "200" become the same token, which belongs to every word it came from.
function units(text) {
  const src = wordsOf(text).flatMap((w, i) => tokens(w).map(t => ({ t, from: [i] })));
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const big = /^(hundred|thousand)$/;
    if (!(src[i].t in SMALL) || !(src[i + 1] && (big.test(src[i + 1].t) || (SMALL[src[i].t] >= 20 && SMALL[src[i + 1].t] > 0 && SMALL[src[i + 1].t] < 10)))) {
      out.push({ t: src[i].t in SMALL ? String(SMALL[src[i].t]) : src[i].t, from: src[i].from });
      continue;
    }
    let v = SMALL[src[i].t];
    const from = [...src[i].from];
    while (src[i + 1]) {
      const n = src[i + 1].t;
      if (n === 'hundred') v *= 100; else if (n === 'thousand') v *= 1000;
      else if (n in SMALL && v % 10 === 0 && v % 100 >= 20 && SMALL[n] > 0 && SMALL[n] < 10) v += SMALL[n];
      else break;
      from.push(...src[++i].from);
    }
    out.push({ t: String(v), from });
  }
  return out.map(u => ({ ...u, t: CANON.get(u.t) || u.t }));
}
const LETTER = /^[b-hj-z]$/i; // lone letters are spelling, which recognisers rewrite

export function compareWords(expected, heard) {
  const shown = wordsOf(expected), A = units(expected), B = units(heard), n = A.length, m = B.length;
  const D = Array.from({ length: n + 1 }, (_, i) => { const row = new Uint16Array(m + 1); row[0] = i; return row; });
  for (let j = 0; j <= m; j++) D[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + (A[i - 1].t === B[j - 1].t ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const said = wordsOf(heard), bad = new Map();
  for (let i = n, j = m; i > 0;) {
    const hit = j > 0 && A[i - 1].t === B[j - 1].t;
    if (j > 0 && D[i][j] === D[i - 1][j - 1] + (hit ? 0 : 1)) {
      if (!hit) for (const k of A[i - 1].from) bad.set(k, said[B[j - 1].from[0]]);
      i--; j--;
    } else if (D[i][j] === D[i - 1][j] + 1) { for (const k of A[i - 1].from) if (!bad.has(k)) bad.set(k, null); i--; } else j--;
  }
  const letter = k => LETTER.test(shown[k] || ''), lone = k => shown[k]?.length === 1 && (letter(k - 1) || letter(k + 1));
  const list = shown.map((w, k) => ({ w, ok: !bad.has(k), heard: bad.get(k) || null, skip: letter(k) || lone(k) }));
  // A run of unheard words at the end usually means the take stopped early, so those words aren't mistakes to practise.
  let tail = list.length;
  while (tail > 0 && !list[tail - 1].ok && !list[tail - 1].heard) tail--;
  if (list.length - tail >= 3) for (const x of list.slice(tail)) x.cut = true;
  const counted = list.filter(x => !x.skip);
  return { list, ok: counted.filter(x => x.ok).length, total: counted.length, heard };
}
// Nonsense syllables and spelled letters can't be checked by a recogniser that expects real words.
export const canCheck = text => { const w = wordsOf(text); return w.length > 0 && w.filter(x => LETTER.test(x)).length / w.length < 0.5; };
