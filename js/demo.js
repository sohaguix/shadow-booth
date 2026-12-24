// The demo player: the drawn speaker, the voice, captions that show the stressed words and pauses, and what to notice.
import { SCRIPTS } from '../data/demos/scripts.js';
import { $, $$, esc, icon, toast } from './util.js';
import { mmss } from './scoring.js';
import { Presenter } from './presenter.js';
import { CAST, castOf } from '../data/cast.js';

const FULL = new Set(['l-stance', 'l-move']), PLACE = { l: -330, c: 0, r: 330 };
let info = null, stopNow = null, playing = null;
export const hasDemo = id => !!SCRIPTS[id];
export const loadDemos = () => (info ||= fetch('data/demos/demos.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { info = null; throw e; }));
export const demoStats = async id => (hasDemo(id) ? (await loadDemos().catch(() => ({})))[id]?.stats || null : null);
export function parseDemo(id) {
  let look = 'c', x = 'c';
  return SCRIPTS[id].split('\n').map(row => {
    const [act, text, gap, note] = row.split('|').map(s => s.trim()), [, pose, l, w] = /^(\w+)(?:@(\w))?(?:>(\w))?$/.exec(act);
    look = l || 'c'; x = w || x;
    return { pose, look, x, text, gap: +gap, note };
  });
}
export const stopDemo = () => stopNow?.();
export const pauseDemo = () => playing?.pause();
const say = t => esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>');

export function mountDemo(el, id, { onEnd = () => {} } = {}) {
  stopDemo();
  const who = castOf(id), C = CAST[who], rows = parseDemo(id), notes = rows.map((r, i) => ({ ...r, i })).filter(r => r.note), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.innerHTML = `<div class="demo-main"><div class="stage" style="background:${C.back}"><svg class="presenter" role="img" aria-label="${C.name}, a drawn speaker, giving the demo talk"></svg><button type="button" class="stage-play" aria-label="Play the demo">${icon('play')}</button></div>
      <p class="cap" id="cap"></p>
      <div class="demo-bar"><button type="button" class="btn icon" id="d-play" aria-label="Play">${icon('play')}</button><input type="range" id="d-seek" min="0" max="100" step="0.1" value="0" aria-label="Position in the demo"><span class="num small" id="d-time"></span><div class="seg" role="group" aria-label="Demo speed">${[0.75, 1].map(v => `<button type="button" data-rate="${v}" aria-pressed="${v === 1}">${v}×</button>`).join('')}</div></div></div>
    <div class="demo-notes"><p class="by"><b>${C.name}</b><span>${C.job}. ${C.style}${C.accent === 'American' ? '' : `, ${C.accent} accent`}.</span></p><h2>What to notice</h2><ol>${notes.map(r => `<li><button type="button" data-i="${r.i}"><span>${esc(r.note)}</span></button></li>`).join('')}</ol></div>`;
  const P = new Presenter($('.presenter', el), { full: FULL.has(id), who }), audio = new Audio(), words = rows.map(r => { const w = r.text.split(/\s+/).filter(Boolean); let hot = false, at = 0; const len = r.text.replace(/\*/g, '').length || 1; return w.map(x => { const on = hot || x.startsWith('*'); hot = (x.match(/\*/g) || []).length === 1 ? !hot : hot; const a = at / len; at += x.replace(/\*/g, '').length + 1; return { on, a, b: at / len }; }); });
  playing = audio;
  let D = null, raf = 0, last = 0, row = -1, dead = false;
  audio.preload = 'none'; audio.src = `audio/demos/${id}.mp3`; audio.preservesPitch = true;
  const cap = i => { const r = rows[i]; $('#cap', el).innerHTML = r.text ? say(r.text) : '<i>Silence</i>'; $$('[data-i]', el).forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === i))); };
  const place = (t, dt) => {
    let i = D.at.findLastIndex(p => t >= p[0] - 0.22); if (i < 0) i = 0; // hands start just before the words, as people's do
    const r = rows[i], [a, b] = D.at[i], silent = t > b || t < a, q = (t - a) / Math.max(0.01, b - a), w = !silent && words[i].find(x => q >= x.a && q < x.b);
    if (i !== row) { row = i; cap(i); }
    const wait = silent && t > b ? Math.min(1, (t - b) / r.gap) : 0; $('#cap', el).style.setProperty('--wait', r.gap >= 0.6 ? wait : 0);
    P.step({ pose: r.pose, look: r.look, x: PLACE[r.x], level: +(D.lev[Math.floor(t / 0.05)] || 0) / 9, stress: !!w?.on, silent }, dt, still);
    $('#d-seek', el).value = (t / D.dur) * 100; $('#d-time', el).textContent = `${mmss(t)} / ${mmss(D.dur)}`;
  };
  const ui = on => { $('#d-play', el).innerHTML = icon(on ? 'pause' : 'play'); $('#d-play', el).setAttribute('aria-label', on ? 'Pause' : 'Play'); $('.stage-play', el).hidden = on; };
  const loop = now => { if (dead) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; place(audio.currentTime, dt); raf = audio.paused ? 0 : requestAnimationFrame(loop); };
  const start = async () => { try { await ready; if (D && !dead) await audio.play(); } catch (e) { if (e.name !== 'AbortError') toast('The demo didn’t load. Check your connection.'); } };
  audio.onplay = () => { ui(true); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  audio.onpause = () => ui(false);
  audio.onended = () => { ui(false); $('.stage-play', el).setAttribute('aria-label', 'Play the demo again'); onEnd(); };
  const ready = loadDemos().then(all => { if (dead) return; D = all[id]; place(0, 1); }).catch(() => { if (!dead) $('#cap', el).textContent = 'The demo didn’t load. Check your connection, then reload the page.'; });
  const jump = t => { if (!D) return; audio.currentTime = t; place(t, 1); };
  el.onclick = e => {
    const i = e.target.closest('[data-i]'), r = e.target.closest('[data-rate]');
    if (e.target.closest('#d-play, .stage')) { if (audio.paused) start(); else audio.pause(); }
    if (i && D) { jump(Math.max(0, D.at[+i.dataset.i][0] - 0.1)); start(); }
    if (r) { audio.playbackRate = +r.dataset.rate; $$('[data-rate]', el).forEach(b => b.setAttribute('aria-pressed', String(b === r))); }
  };
  $('#d-seek', el).oninput = e => { if (D) jump((e.target.value / 100) * D.dur); };
  stopNow = () => { dead = true; audio.pause(); audio.removeAttribute('src'); cancelAnimationFrame(raf); stopNow = playing = null; };
}
