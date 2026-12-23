// The coach: turns voice and body readings into gaps. Each gap has a value, a target, the moments it happened, why it
// matters and what to do. Targets are coaching rules of thumb for clear talks, not scientific limits.
import { HOP_S } from './analysis.js';
import { clamp } from './util.js';

export const COACH_V = 1;
const pick = (l, p) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const mean = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const sd = l => { const m = mean(l); return Math.sqrt(mean(l.map(v => (v - m) ** 2))); };
const up = (v, zero, full) => clamp((v - zero) / (full - zero), 0, 1) * 100; // more is better
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

// ---------------------------------------------------------------- voice
// Speech between silences of a quarter second or more.
export function phrasesOf(a) {
  const cuts = [...a.pauses], out = [];
  let from = a.first * HOP_S;
  for (const [x, y] of [...cuts, [(a.last + 1) * HOP_S, null]]) { if (x - from > 0.05) out.push([from, x]); from = y; }
  return out;
}
// Syllables are counted as peaks in loudness, so pace works even when speech recognition is off.
function syllables(a, i0, i1) {
  const s = i => (a.db[i - 2] + a.db[i - 1] + a.db[i] + a.db[i + 1] + a.db[i + 2]) / 5;
  let n = 0, low = -Infinity, top = -Infinity, rising = true;
  for (let i = Math.max(2, i0); i < Math.min(i1, a.n - 2); i++) {
    const v = s(i);
    if (rising) { if (v > top) top = v; else if (v < top - 2) { if (top > a.thr + 6) n++; rising = false; low = v; } }
    else if (v < low) low = v; else if (v > low + 2) { rising = true; top = v; }
  }
  return n + (rising && top > a.thr + 6 ? 1 : 0);
}
export function voiceReadings(a) {
  const P = phrasesOf(a), st = i => 12 * Math.log2(a.hz[i] / a.medianHz), rows = [];
  for (const [x, y] of P) {
    const i0 = Math.round(x / HOP_S), i1 = Math.round(y / HOP_S), voiced = [], loud = [];
    for (let i = i0; i < i1; i++) if (a.hz[i] > 0) { voiced.push(i); loud.push(a.db[i]); }
    const row = { a: r2(x), b: r2(y), rate: null, fade: null, rise: null, flat: null };
    if (y - x >= 0.8) row.rate = r1(syllables(a, i0, i1) / (y - x));
    if (y - x >= 1.2 && voiced.length > 40) {
      const tail = voiced.filter(i => i > voiced.at(-1) - 30), before = voiced.filter(i => i <= voiced.at(-1) - 20 && i > voiced.at(-1) - 80);
      row.fade = r1(pick(loud, 0.6) - mean(tail.map(i => a.db[i])));
      if (before.length > 12) row.rise = r1(pick(voiced.slice(-12).map(st), 0.5) - pick(before.map(st), 0.5));
      row.flat = r1(sd(voiced.map(st)));
    }
    rows.push(row);
  }
  // Long, level sounds next to a silence are often “um” or “aah”.
  const held = [];
  for (let i = a.first; i <= a.last;) {
    if (!a.hz[i]) { i++; continue; }
    let j = i, lo = st(i), hi = lo;
    while (j + 1 <= a.last && a.hz[j + 1] > 0) { const v = st(j + 1); if (Math.max(hi, v) - Math.min(lo, v) > 1.1) break; lo = Math.min(lo, v); hi = Math.max(hi, v); j++; }
    const x = i * HOP_S, y = j * HOP_S, db = Array.from(a.db.slice(i, j + 1));
    if (y - x >= 0.38 && sd(db) < 2.6 && a.pauses.some(([p, q]) => Math.abs(p - y) < 0.12 || Math.abs(q - x) < 0.12)) held.push([r2(x), r2(y)]);
    i = j + 1;
  }
  return { phrases: rows, held };
}

// ---------------------------------------------------------------- body
const SKIP = { ex: 0, ey: 0 };
// Turns raw positions into plain readings: looking away, hands moving, swaying. `speaking` says whether a moment is speech.
export function bodyReadings(track, speaking = () => true, dur = 0) {
  const T = track.filter(s => s.t >= 0 && (!dur || s.t <= dur + 0.5)), seen = T.filter(s => s.fh), posed = T.filter(s => s.ls && s.ls[2] > 0.5 && s.rs[2] > 0.5);
  if (T.length < 12 || seen.length < T.length * 0.3) return null;
  const step = pick(T.slice(1).map((s, i) => s.t - T[i].t), 0.5) || 0.2;
  const open = seen.filter(s => s.blink < 0.45), base = open.length ? { ex: pick(open.map(s => s.ex), 0.5), ey: pick(open.map(s => s.ey), 0.5) } : SKIP;
  const sw = pick(posed.map(s => Math.hypot(s.ls[0] - s.rs[0], s.ls[1] - s.rs[1])), 0.5) || 0.4;
  // Where the head and eyes point, from the camera's side.
  const gaze = s => {
    if (!s.fh) return s.nose ? 'away' : null;
    if (s.blink > 0.5 && s.pitch < 12) return 'lens';
    const x = s.yaw + 28 * (s.ex - base.ex), y = s.pitch + 24 * (s.ey - base.ey);
    return y > 15 ? 'down' : y < -20 ? 'up' : Math.abs(x) > 17 ? 'side' : 'lens';
  };
  const g = T.map(gaze), runs = (test, min) => { const out = []; let a = -1; for (let i = 0; i <= T.length; i++) { const hit = i < T.length && test(i); if (hit && a < 0) a = i; if (!hit && a >= 0) { const x = T[a].t, y = (T[i] || T.at(-1)).t; if (y - x >= min) out.push([r2(x), r2(y), a, i]); a = -1; } } return out; };
  const talk = T.map((s, i) => i).filter(i => g[i] && speaking(T[i].t)), lens = talk.filter(i => g[i] === 'lens').length / (talk.length || 1);
  const away = runs(i => g[i] && g[i] !== 'lens', 0.9).map(([x, y, a, b]) => { const n = {}; for (let i = a; i < b; i++) n[g[i]] = (n[g[i]] || 0) + 1; return [x, y, Object.entries(n).sort((p, q) => q[1] - p[1])[0][0]]; });
  // Hands: speed of each wrist in shoulder widths a second, measured over a third of a second to steady it.
  const vis = (s, k) => s[k] && s[k][2] > 0.35, speed = T.map((s, i) => { const p = T[Math.max(0, i - 2)], dt = s.t - p.t; if (!dt || dt > 1.2) return 0; return Math.max(...['lw', 'rw'].map(k => (vis(s, k) && vis(p, k) ? Math.hypot(s[k][0] - p[k][0], s[k][1] - p[k][1]) / sw / dt : 0))); });
  const inView = posed.filter(s => vis(s, 'lw') || vis(s, 'rw')).length / (posed.length || 1);
  const moves = []; for (const [x, y, a, b] of runs(i => speed[i] > 0.55, 0.15)) { if (Math.max(...speed.slice(a, b)) < 0.8) continue; const last = moves.at(-1); if (last && x - last[1] < 0.5) last[1] = y; else moves.push([x, y]); }
  const busy = T.filter((_, i) => speed[i] > 0.55).length / T.length;
  const near = (s, k) => s[k] && s[k][2] > 0.4 && s.fh && Math.hypot(s[k][0] - s.fx, s[k][1] - s.fy) < s.fh * 0.62, touch = runs(i => near(T[i], 'li') || near(T[i], 'ri'), 0.3).map(r => r.slice(0, 2));
  const crossed = runs(i => { const s = T[i]; if (!vis(s, 'lw') || !vis(s, 'rw') || !s.ls || !s.le) return false; const mid = (s.ls[0] + s.rs[0]) / 2, side = Math.sign(s.ls[0] - s.rs[0]); return (s.lw[0] - mid) * side < -0.16 * sw && (s.rw[0] - mid) * side > 0.16 * sw && s.lw[1] > s.ls[1] + 0.2 * sw && s.rw[1] > s.rs[1] + 0.2 * sw; }, 1.2).map(r => r.slice(0, 2));
  // Swaying: slow side-to-side movement of the shoulders once any walking is taken out.
  const cx = posed.map(s => (s.ls[0] + s.rs[0]) / 2), win = Math.max(3, Math.round(4 / step)), sway = posed.length > win * 2 ? pick(cx.map((v, i) => { const w = cx.slice(Math.max(0, i - win / 2), i + win / 2); return Math.max(...w) - Math.min(...w); }), 0.6) / sw : 0;
  const tilt = pick(posed.map(s => Math.atan2(s.ls[1] - s.rs[1], Math.abs(s.ls[0] - s.rs[0])) * 57.3), 0.5) || 0;
  const said = seen.filter(s => speaking(s.t)), mouth = pick(said.map(s => s.mouth), 0.9), smile = seen.filter(s => s.smile > 0.3).length / seen.length, face = sd(seen.map(s => s.smile)) + sd(seen.map(s => s.brow));
  return { step: r2(step), seen: r2(seen.length / T.length), lens: r2(lens), away, inView: r2(inView), moves, busy: r2(busy), touch, crossed, sway: r2(sway), tilt: r1(tilt), mouth: r2(mouth * 100) / 100, smile: r2(smile), face: r2(face) };
}

// ---------------------------------------------------------------- gaps
const DIR = { down: 'You looked down', side: 'You looked to the side', up: 'You looked up', away: 'You turned away' };
const S = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// What each measure means. `why` is the reason, `fix` is what to do on the next take.
export const SKILLS = {
  pauses: { area: 'Voice', name: 'Pauses', title: 'Stop between your ideas', why: 'A pause gives people time to take in what you said. It gives you time to breathe and find the next line, so you need fewer fillers.', fix: ['Say one idea, then close your mouth.', 'Count “one, two” in your head.', 'Breathe in, then start the next idea.'], lesson: 'why-pause', drill: 'pause-power' },
  flow: { area: 'Voice', name: 'Flow', title: 'Keep each thought in one piece', why: 'When a sentence stops in the middle, people have to hold half an idea and wait. A pause works at the end of a thought, not inside it.', fix: ['Know your next line before you start it.', 'Say the whole thought in one breath.', 'If you lose the word, use a simpler one and go on.'], lesson: 'thought-groups' },
  held: { area: 'Voice', name: 'Drawn-out sounds', title: 'Swap “um” for silence', why: 'A drawn-out “um” or “aah” fills the space where a pause should be. Silence sounds sure. “Um” sounds like searching.', fix: ['Notice when you feel one coming.', 'Close your lips. You can’t say “um” with your mouth shut.', 'Breathe, then carry on.'], lesson: 'fillers' },
  fillers: { area: 'Voice', name: 'Filler words', title: 'Cut the filler words', why: 'One or two are normal. Many of them hide your message, because people start to hear the habit and not the point.', fix: ['Pick the one you use most and listen for only that.', 'End the sentence instead of joining it with “so” or “like”.', 'Pause where the filler would go.'], lesson: 'fillers' },
  pace: { area: 'Voice', name: 'Pace', title: 'Slow down on what matters', why: 'People need time to decode your words, above all when your accent or your topic is new to them.', fix: ['Say the key word at half speed.', 'Give every word its last sound.', 'Move quickly only through the small words.'], lesson: 'pace' },
  slow: { area: 'Voice', name: 'Pace', title: 'Pick up the pace a little', why: 'Too much space between words makes people drift, and it hides which words are important.', fix: ['Think in phrases, not single words.', 'Say each phrase in one breath.', 'Keep the pause for the end of the phrase.'], lesson: 'pace' },
  melody: { area: 'Voice', name: 'Melody', title: 'Lift the important word', why: 'A voice that stays on one note gives no clue about what matters, so people have to work it out themselves.', fix: ['Choose one word in each sentence.', 'Say it higher, longer and a little louder.', 'Come back down straight after it.'], lesson: 'monotone', drill: 'melody-story' },
  ends: { area: 'Voice', name: 'Line endings', title: 'Carry your voice to the last word', why: 'In English the new information often comes last. If your voice fades there, people miss the most useful word.', fix: ['Take a full breath before a long sentence.', 'Aim your voice at the last word.', 'Say the last word as clearly as the first.'], lesson: 'end-strong' },
  rise: { area: 'Voice', name: 'Falling endings', title: 'Finish statements on a low note', why: 'A rise at the end sounds like a question. A fall tells people that you mean it and the thought is finished.', fix: ['Say the last word one step lower.', 'Nod slightly as you land it.', 'Hold the silence after it.'], lesson: 'falling' },
  length: { area: 'Voice', name: 'Length', title: 'Fit the time', why: 'Ending on time shows respect for the listener, and it forces you to keep only what matters.', fix: ['Say your point first.', 'Give one example, not three.', 'Know your last line before you start.'], lesson: 'ending' },
  mouth: { area: 'Voice', name: 'Mouth opening', title: 'Open your mouth more', why: 'Vowels need space. A nearly closed mouth makes words run together, and that is what mumbling is.', fix: ['Drop your jaw on the main vowel of each key word.', 'Practise in front of a mirror for one minute.', 'Do it too much in practice. It looks normal on film.'], lesson: 'jaw', drill: 'art-lips' },
  eyes: { area: 'Body', name: 'Eye contact', title: 'Look at the camera', why: 'Eyes on the listener tell them the words are for them. Looking away in the middle of a thought looks unsure.', fix: ['Put a small sticker next to your lens and talk to it.', 'Finish the whole sentence before your eyes move.', 'Look at your notes only in a pause.'], lesson: 'eyes' },
  hands: { area: 'Body', name: 'Hand gestures', title: 'Let your hands help', why: 'A gesture that shows a size, a number or a direction makes the idea easier to picture. It also helps you find the words.', fix: ['Rest your hands together at your waist.', 'Show the number, the size or the direction as you say it.', 'Bring your hands home and be still.'], lesson: 'gestures' },
  view: { area: 'Body', name: 'Hands in view', title: 'Bring your hands into the picture', why: 'People read your hands as well as your words. If they can’t see them, you lose half of your body language.', fix: ['Move back until your waist is in the frame.', 'Put the camera at eye level.', 'Keep your hands between your waist and your chest.'], lesson: 'camera' },
  busy: { area: 'Body', name: 'Still moments', title: 'Rest your hands between gestures', why: 'When your hands never stop, no single gesture stands out. Stillness makes the next one count.', fix: ['Make one gesture for one idea.', 'Hold it until the phrase ends.', 'Return to your waist and wait.'], lesson: 'hands' },
  touch: { area: 'Body', name: 'Face touching', title: 'Keep your hands off your face', why: 'Touching your face, hair or neck is a habit that shows nerves, and it can cover your mouth as you speak.', fix: ['Give your hands a home at your waist.', 'When you feel the urge, press your fingertips together.', 'Turn the energy into a gesture.'], lesson: 'leaks' },
  crossed: { area: 'Body', name: 'Open arms', title: 'Uncross your arms', why: 'Crossed arms can look closed even when you only feel cold. Open arms also leave you free to gesture.', fix: ['Drop your shoulders.', 'Let your elbows sit a little away from your body.', 'Show your palms when you offer an idea.'], lesson: 'palms' },
  sway: { area: 'Body', name: 'Steady stance', title: 'Plant your feet', why: 'Rocking from side to side pulls attention from your words. A still body makes your voice sound surer.', fix: ['Put your feet as wide as your hips.', 'Spread your weight over both feet.', 'Move only when you change to a new point.'], lesson: 'stance' },
  face: { area: 'Body', name: 'Expression', title: 'Let your face join in', why: 'People believe your face before your words. If it stays still, good news sounds like any other news.', fix: ['Think of the feeling before you say the line.', 'Smile at the start and at the end.', 'Lift your eyebrows on the surprise.'], lesson: 'smile' },
};
const WEIGHT = { pauses: 20, flow: 14, held: 10, fillers: 16, pace: 16, slow: 14, melody: 16, ends: 12, rise: 8, length: 8, mouth: 12, eyes: 20, hands: 12, view: 10, busy: 8, touch: 9, crossed: 9, sway: 10, face: 8 };

// The usual length of a phrase, weighted by time, so a few one-word phrases don't hide the long ones.
function usual(list) { const s = [...list].sort((a, b) => a - b), half = s.reduce((a, b) => a + b, 0) / 2; let n = 0; for (const d of s) { n += d; if (n >= half) return d; } return 0; }
// take: what was recorded. skip: measures that don't fit this exercise. demo: the same readings from the demo.
export function coach({ a, voice, body, words = 0, wpm = null, fillers = [], secs, skip = [], demo = null }) {
  const out = [], min = Math.max(0.3, a.span / 60), V = voice, P = V.phrases, off = new Set(skip);
  const add = (k, score, you, target, moments = [], extra = {}) => { if (!off.has(k)) out.push({ k, score: Math.round(clamp(score, 0, 100)), you, target, moments: moments.slice(0, 4), ...extra }); };
  const full = a.pauses.filter(p => p[1] - p[0] >= 0.5), perMin = full.length / min;
  // Longest stretches without a real stop.
  const stretches = []; { let from = a.firstS; for (const [x, y] of [...a.pauses.filter(p => p[1] - p[0] >= 0.4), [a.firstS + a.span, 0]]) { if (x - from > 9) stretches.push([r2(from), r2(x), `${Math.round(x - from)} seconds without a pause`]); from = y; } }
  add('pauses', Math.min(up(perMin, 0, 6), 100 - 18 * stretches.length), `${r1(perMin)} a minute`, '6 or more a minute', stretches, { n: r1(perMin) });
  if (a.span > 8) {
    const lost = a.pauses.filter(p => p[1] - p[0] > 2.4).map(([x, y]) => [r2(x), r2(y), `A gap of ${r1(y - x)} seconds`]);
    const long = P.map(p => p.b - p.a).filter(d => d > 0.25), typical = usual(long), bits = P.filter((p, i) => i && i < P.length - 1 && p.b - p.a < 0.9 && p.b - p.a > 0.25).map(p => [p.a, p.b, 'A phrase that broke off']);
    add('flow', Math.min(up(typical, 0.6, 1.5), 100 - 12 * Math.max(0, lost.length / min - 1)), `About ${r1(typical)} ${r1(typical) === 1 ? 'second' : 'seconds'} in one go`, '1.5 seconds or more in one go', [...lost, ...bits], { n: r1(typical) });
    add('held', 100 - 14 * Math.max(0, V.held.length / min - 1), S(V.held.length, 'time'), 'One a minute or fewer', V.held.map(([x, y]) => [x, y, 'Listen: is this an “um”?']), { n: V.held.length });
  }
  if (words) { const n = {}; for (const f of fillers) n[f.w] = (n[f.w] || 0) + 1; const top = Object.entries(n).sort((x, y) => y[1] - x[1])[0]; add('fillers', 100 * clamp(1 - (fillers.length / min - 1) / 7, 0, 1), top ? `${fillers.length}, mostly “${top[0]}”` : 'None heard', 'One a minute or fewer', [], { n: fillers.length }); }
  const rates = P.filter(p => p.rate), med = pick(rates.map(p => p.rate), 0.5), quick = rates.filter(p => p.rate > 5.6 && p.rate > med * 1.12).map(p => [p.a, p.b, `${p.rate} syllables a second`]);
  // Speech recognition can miss words. If it heard far fewer than the syllables suggest, count syllables instead.
  const beats = rates.reduce((n, p) => n + p.rate * (p.b - p.a), 0);
  if (wpm && words > beats / 2.6) add(wpm < 115 ? 'slow' : 'pace', wpm < 115 ? up(wpm, 50, 115) : 100 - Math.max(0, wpm - 165) * 1.5 - quick.length * 3, `${Math.round(wpm)} words a minute`, '115 to 165', wpm < 115 ? [] : quick, { n: Math.round(wpm) });
  else if (rates.length) add('pace', 100 - Math.max(0, med - 5) * 55 - quick.length * 3, `${med} syllables a second`, '5 or fewer', quick, { n: med });
  const flat = P.filter(p => p.flat != null && p.flat < 1.3 && p.b - p.a > 1.5).map(p => [p.a, p.b, 'Stayed on one note']);
  add('melody', up(a.rangeSt, 1.5, 6), `${r1(a.rangeSt)} semitones`, '6 or more', flat, { n: r1(a.rangeSt) });
  const F = P.filter(p => p.fade != null), weak = F.filter(p => p.fade > 11), R = P.filter(p => p.rise != null), rises = R.filter(p => p.rise > 2.5);
  if (F.length > 2) add('ends', 100 - 130 * Math.max(0, weak.length / F.length - 0.15), `${weak.length} of ${F.length} lines faded`, 'One line in six or fewer', weak.map(p => [r2(Math.max(p.a, p.b - 1.6)), p.b, 'The last words got quiet']), { n: Math.round((weak.length / F.length) * 100) });
  if (R.length > 2) add('rise', 100 - 130 * Math.max(0, rises.length / R.length - 0.25), `${rises.length} of ${R.length} lines went up`, 'One line in four or fewer', rises.map(p => [r2(Math.max(p.a, p.b - 1.6)), p.b, 'Went up at the end']), { n: Math.round((rises.length / R.length) * 100) });
  if (secs) { const d = a.dur; add('length', d < secs[0] ? up(d, 0, secs[0]) : 100 - Math.max(0, d - secs[1]) * 2, `${Math.round(d)} seconds`, `${secs[0]} to ${secs[1]} seconds`, [], { n: Math.round(d) }); }
  const B = body;
  if (B) {
    add('mouth', up(B.mouth, 0.02, 0.08), `${Math.round(B.mouth * 100)}% of face height`, '8% or more on open vowels', [], { n: Math.round(B.mouth * 100) });
    add('eyes', up(B.lens, 0.3, 0.8), `${Math.round(B.lens * 100)}% of the time`, '80% or more', [...B.away].sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).map(([x, y, d]) => [x, y, DIR[d]]), { n: Math.round(B.lens * 100) });
    const g = B.moves.length / min;
    if (B.inView < 0.35) add('view', up(B.inView, 0, 0.35) * 0.6, `In view ${Math.round(B.inView * 100)}% of the time`, 'Most of the time', [], { n: Math.round(B.inView * 100) });
    else {
      const still = []; { let from = a.firstS; for (const [x, y] of [...B.moves, [a.firstS + a.span, 0]]) { if (x - from > 9) still.push([r2(from), r2(x), `Hands still for ${Math.round(x - from)} seconds`]); from = y; } }
      add('hands', B.busy > 0.6 ? 100 : up(g, 0, 6), S(B.moves.length, 'gesture'), 'About six a minute', still, { n: r1(g) });
      add('busy', 100 - Math.max(0, B.busy - 0.45) * 250, `Moving ${Math.round(B.busy * 100)}% of the time`, 'Less than half', [], { n: Math.round(B.busy * 100) });
    }
    add('touch', 100 - 30 * B.touch.length, S(B.touch.length, 'time'), 'None', B.touch.map(([x, y]) => [x, y, 'Hand on your face']), { n: B.touch.length });
    const shut = B.crossed.reduce((n, [x, y]) => n + y - x, 0) / a.span; add('crossed', 100 - shut * 200, shut ? `Crossed ${Math.round(shut * 100)}% of the time` : 'Open', 'Open', B.crossed.map(([x, y]) => [x, y, 'Arms crossed']), { n: Math.round(shut * 100) });
    add('sway', 100 - Math.max(0, B.sway - 0.22) * 260, `${Math.round(B.sway * 100)}% of shoulder width`, 'Under 22%', [], { n: Math.round(B.sway * 100) });
    add('face', up(Math.max(B.face / 0.22, B.smile / 0.15), 0.15, 1), B.smile > 0.02 ? `Smiling ${Math.round(B.smile * 100)}% of the time` : 'Mostly still', 'Changes with the feeling', [], { n: Math.round(B.smile * 100) });
  }
  for (const x of out) { x.demo = demo?.[x.k] ?? (x.k === 'slow' ? demo?.pace : null) ?? null; }
  return { v: COACH_V, all: out, film: !!B };
}
const cost = x => (100 - x.score) * (WEIGHT[x.k] || 8);
// One score from the same measures: the average, pulled down by the three weakest, so a real gap always shows.
export function coachScore(c) {
  const w = x => WEIGHT[x.k] || 8, avg = l => l.reduce((n, x) => n + x.score * w(x), 0) / (l.reduce((n, x) => n + w(x), 0) || 1), worst = [...c.all].sort((x, y) => cost(y) - cost(x)).slice(0, 3);
  return Math.round(avg(c.all) * 0.5 + avg(worst) * 0.5);
}
// Gaps that keep coming back over the latest talks.
export function habits(takes, n = 6) {
  const last = takes.filter(t => t.coach).slice(-n), by = new Map();
  for (const t of last) for (const g of gapsOf(t.coach).slice(0, 4)) { const e = by.get(g.k) || { k: g.k, n: 0, last: null }; e.n++; e.last = g; by.set(g.k, e); }
  return { talks: last.length, list: [...by.values()].filter(e => e.n >= 2).sort((a, b) => b.n - a.n || cost(b.last) - cost(a.last)).slice(0, 3) };
}
export const gapsOf = c => [...c.all].filter(x => x.score < 80).sort((x, y) => cost(y) - cost(x));
export const goodOf = c => [...c.all].filter(x => x.score >= 90 && !(x.k === 'pauses' && c.all.some(y => y.k === 'flow' && y.score < 80)) && !['touch', 'crossed', 'length', 'busy', 'held'].includes(x.k)).sort((x, y) => WEIGHT[y.k] - WEIGHT[x.k]);
