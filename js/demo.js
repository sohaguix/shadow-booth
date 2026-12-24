// The demo player: a voice, its words as they are said, the melody and the pauses, what the body does, and what to notice.
import { SCRIPTS } from '../data/demos/scripts.js';
import { $, $$, esc, icon, toast } from './util.js';
import { mmss } from './scoring.js';
import { initial } from './pictures.js';
import { CAST, castOf } from '../data/cast.js';
import { pauseMoments } from './moments.js';
import { VOICE_LINES, lineRows } from '../data/voices.js';

const LINES = new Map(VOICE_LINES.map(l => [l.id, l])), isLine = id => LINES.has(id);
const files = {}, get = url => (files[url] ||= fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete files[url]; throw e; }));
let stopNow = null, playing = null;
export const hasDemo = id => !!SCRIPTS[id] || isLine(id);
export const loadDemos = () => get('data/demos/demos.json');
// How a recording sounds, moment by moment: { dur, at: [[start, end] of each row], w: word times of each row, lev: loudness, stats }
export const loadDemo = id => get(isLine(id) ? 'data/demos/lines.json' : 'data/demos/demos.json').then(all => all[id]);
export const demoStats = async id => (SCRIPTS[id] ? (await loadDemos().catch(() => ({})))[id]?.stats || null : null);
export function parseDemo(id) {
  let look = 'c', x = 'c';
  if (isLine(id)) return lineRows(LINES.get(id));
  return SCRIPTS[id].split('\n').map(row => {
    const [act, text, gap, note] = row.split('|').map(s => s.trim()), [, pose, l, w] = /^(\w+)(?:@(\w))?(?:>(\w))?$/.exec(act);
    look = l || 'c'; x = w || x;
    return { pose, look, x, text, gap: +gap, note };
  });
}
export const stopDemo = () => stopNow?.();
export const pauseDemo = () => playing?.pause();
// ---------------------------------------------------------------- what a recording looks like
// What the hands and the face do on each line, and the real person who shows it (data/moments.js).
const BODY = {
  home: ['Hands together, at your waist', 'b-home'], stand: ['Feet under your shoulders, hands loose', 'b-tall'], look: ['Still, eyes on one person', 'e-three'], breathe: ['Breathe out, shoulders down', 'v-breathe'], mic: ['Microphone a hand away from your mouth'],
  open: ['Palms up and open', 'g-open'], offer: ['One open hand, towards them', 'g-open'], wave: ['A smile and a small wave', 'e-four'], heart: ['A hand on your chest', 'g-thanks'], one: ['One finger, one point', 'g-count'], two: ['Two fingers', 'g-count'], three: ['Three fingers', 'g-count'],
  small: ['Finger and thumb close together', 'g-small'], big: ['Both arms wide', 'g-grow'], up: ['One hand climbs', 'g-up'], down: ['Palms down, slowly', 'g-firm'], stop: ['A flat palm, held still', 'g-stop'], left: ['Point to one side', 'g-time'], right: ['Point to the other side', 'g-time'],
};
const H = 74, y = c => H - 8 - ((c.charCodeAt(0) - 97) / 24) * (H - 16);
// The melody as smooth pieces of line, one for each stretch of voice. A gap of one step is joined.
export function tune(mel, dur) {
  const seg = []; let cur = null, gap = 0;
  [...mel].forEach((c, i) => { if (c === ' ') { if (++gap > 2) cur = null; return; } gap = 0; if (!cur) seg.push(cur = []); cur.push([((i * 0.1 + 0.05) / dur) * 1000, y(c)]); });
  return seg.filter(p => p.length > 1).map(p => { const q = p.map(([x, v], i) => [x, ((p[i - 1]?.[1] ?? v) + 2 * v + (p[i + 1]?.[1] ?? v)) / 4]); return q.reduce((d, [x, v], i) => { if (!i) return `M${x.toFixed(1)} ${v.toFixed(1)}`; const [a, b] = q[i - 1], m = ((a + x) / 2).toFixed(1); return `${d}C${m} ${b.toFixed(1)} ${m} ${v.toFixed(1)} ${x.toFixed(1)} ${v.toFixed(1)}`; }, ''); }).join('');
}
const tuneSvg = D => `<svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${tune(D.mel || '', D.dur)}" vector-effect="non-scaling-stroke"/></svg>`;

// Shows a recording while it plays. clock() → { t: seconds into the recording, on: is it playing }. onFrame(t, row) runs every frame.
export function perform(host, id, { clock, onFrame = () => {}, onSeek = null } = {}) {
  const who = castOf(id), rows = parseDemo(id), all = rows.map(r => { let open = false; return r.text.split(/\s+/).filter(Boolean).map(w => { const n = (w.match(/\*/g) || []).length, hot = open || n > 0; if (n === 1) open = !open; return { t: w.replace(/\*/g, ''), hot, word: /[a-z0-9]/i.test(w) }; }); });
  host.insertAdjacentHTML('afterbegin', `<div class="v-body" id="v-body"></div><p class="cap" id="cap" aria-live="off"></p><div class="v-tune"><div class="v-line"></div><i class="v-head"></i></div>`);
  const cap = $('#cap', host), body = $('#v-body', host), line = $('.v-line', host), head = $('.v-head', host);
  let D = null, raf = 0, dead = false, now = -1, spans = [];
  const row = t => { const i = D.at.findLastIndex(p => t >= p[0] - 0.15); return i < 0 ? 0 : i; };
  function show(i) {
    now = i;
    const [text, moment] = BODY[rows[i].pose] || BODY.home;
    cap.innerHTML = all[i].length ? all[i].map(w => `<span class="${w.hot ? 'hot' : ''}">${esc(w.t)}</span>`).join(' ') : '<i>Silence</i>';
    spans = $$('span', cap).filter((_, k) => all[i][k].word);
    body.innerHTML = `${initial(who)}<span><b>Your hands</b> ${esc(text)}</span>${moment ? `<a href="#/watch/${moment}">See a real person do it</a>` : ''}`;
  }
  const draw = (now2 = clock()) => {
    if (!D) return;
    const { t, on } = now2, i = row(t), [, b] = D.at[i], rest = !on && t < 0.05;
    if (i !== now) show(i);
    spans.forEach((s, k) => { const w = D.w?.[i]?.[k]; s.classList.toggle('said', rest || !w || t >= w[0] - 0.04); s.classList.toggle('now', !rest && !!w && t >= w[0] - 0.04 && t < w[1]); });
    cap.classList.toggle('wait', t > b && rows[i].gap >= 0.6); cap.style.setProperty('--wait', t > b && rows[i].gap >= 0.6 ? Math.min(1, (t - b) / rows[i].gap) : 0);
    const at = `${Math.min(100, (t / D.dur) * 100)}%`;
    head.style.left = at; line.style.setProperty('--at', at);
    onFrame(t, i);
  };
  const loop = () => { raf = 0; if (dead) return; draw(); if (clock().on) raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
  show(0); spans.forEach(s => s.classList.add('said'));
  const ready = loadDemo(id).then(d => {
    if (dead || !d) return d;
    D = d;
    line.innerHTML = tuneSvg(d) + `<div class="v-done">${tuneSvg(d)}</div>` + d.at.slice(0, -1).map((p, i) => { const a = p[1], b = d.at[i + 1][0]; return b - a >= 0.55 ? `<b style="left:${(a / d.dur) * 100}%;width:${((b - a) / d.dur) * 100}%"><span>${(b - a).toFixed(1)} s</span></b>` : ''; }).join('');
    draw({ t: 0, on: false });
    return d;
  });
  if (onSeek) $('.v-tune', host).onclick = e => { const r = e.currentTarget.getBoundingClientRect(); if (D) onSeek(((e.clientX - r.left) / r.width) * D.dur); };
  return { ready, wake, draw, rows, get data() { return D; }, leave() { dead = true; cancelAnimationFrame(raf); } };
}

export function mountDemo(el, id, { onEnd = () => {} } = {}) {
  stopDemo();
  const who = castOf(id), C = CAST[who], line = isLine(id), notes = parseDemo(id).map((r, i) => ({ ...r, i })).filter(r => r.note);
  el.innerHTML = `<div class="demo-main"><div class="stage"></div>
      <div class="demo-bar"><button type="button" class="stage-play" id="d-play" aria-label="Play">${icon('play')}</button><input type="range" id="d-seek" min="0" max="100" step="0.1" value="0" aria-label="Position in the demo"><span class="num small" id="d-time"></span><div class="seg" role="group" aria-label="Demo speed">${[0.75, 1].map(v => `<button type="button" data-rate="${v}" aria-pressed="${v === 1}">${v}×</button>`).join('')}</div></div>
      <p class="small muted">The line is the melody of the voice. The gaps are pauses. ${C.name} is a computer voice, ${/^[AEIOU]/.test(C.accent) ? 'with an' : 'with a'} ${C.accent} accent.</p></div>
    <div class="demo-notes">${line ? '' : `<h2>What to notice</h2><ol>${notes.map(r => `<li><button type="button" data-i="${r.i}"><span>${esc(r.note)}</span></button></li>`).join('')}</ol>`}</div>`;
  const audio = new Audio(), stage = $('.stage', el), seek = $('#d-seek', el);
  let now = -1, dead = false;
  playing = audio;
  audio.preload = 'none'; audio.src = line ? LINES.get(id).audio : `audio/demos/${id}.mp3`; audio.preservesPitch = true;
  const P = perform(stage, id, {
    clock: () => ({ t: audio.currentTime, on: !audio.paused && !audio.ended }), onSeek: t => jump(t),
    onFrame(t, i) {
      const D = P?.data;
      if (i !== now) { now = i; $$('[data-i]', el).forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === i))); }
      if (!D) return;
      seek.value = (t / D.dur) * 100; $('#d-time', el).textContent = `${mmss(t)} / ${mmss(D.dur)}`;
    },
  });
  P.ready.then(() => { if (!dead) P.draw({ t: 0, on: false }); }).catch(() => { if (!dead) $('#cap', el).textContent = 'The demo didn’t load. Check your connection, then reload the page.'; });
  const ui = on => { $('#d-play', el).innerHTML = icon(on ? 'pause' : 'play'); $('#d-play', el).setAttribute('aria-label', on ? 'Pause' : 'Play'); };
  const start = async () => { try { await P.ready; if (P.data && !dead) await audio.play(); } catch (e) { if (e.name !== 'AbortError') toast('The demo didn’t load. Check your connection.'); } };
  audio.onplay = () => { pauseMoments(); ui(true); P.wake(); };
  audio.onpause = () => ui(false);
  audio.onended = () => { ui(false); onEnd(); };
  const jump = t => { if (!P.data) return; audio.currentTime = t; P.draw({ t, on: false }); P.wake(); };
  const click = e => {
    const i = e.target.closest('[data-i]'), r = e.target.closest('[data-rate]');
    if (e.target.closest('#d-play')) { if (audio.paused) start(); else audio.pause(); }
    if (i && P.data) { jump(Math.max(0, P.data.at[+i.dataset.i][0] - 0.1)); start(); }
    if (r) { audio.playbackRate = +r.dataset.rate; $$('[data-rate]', el).forEach(b => b.setAttribute('aria-pressed', String(b === r))); }
  };
  el.addEventListener('click', click);
  seek.oninput = e => { if (P.data) jump((e.target.value / 100) * P.data.dur); };
  stopNow = () => { dead = true; audio.pause(); audio.removeAttribute('src'); el.removeEventListener('click', click); P.leave(); stopNow = playing = null; };
  return { start };
}
