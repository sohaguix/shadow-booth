// The voice library: 14 voices, 12 everyday moments. Hear a line, see how a real person moves with it, then say it.
import { $, $$, esc, icon, toast } from '../util.js';
import { CAST } from '../../data/cast.js';
import { MOMENTS, VOICE_LINES, LINES } from '../../data/voices.js';
import { takesFor } from '../state.js';
import { takeScore, grade } from '../scoring.js';
import { mini, initial } from '../pictures.js';
import { mountDemo, stopDemo, loadDemo, tune } from '../demo.js';
import { mountMoments, momentById, stopMoments } from '../moments.js';
import { FOR } from '../../data/moments.js';
import { renderScript } from '../script.js';

export let title = 'Voices';
export const leave = () => { stopDemo(); stopMoments(); sample.pause(); };
const sample = new Audio(); // the line you hear from the list
const realFor = m => (FOR[{ persuade: 'persuade-line', question: 'question-line' }[m.id] || m.id] || []).map(momentById);
const people = Object.entries(CAST), idOf = (who, m) => `vl-${who}-${m}`;
const best = id => { const l = takesFor('drill:' + id); return l.length ? Math.max(...l.map(takeScore)) : null; };
const mark = id => { const b = best(id); return b != null ? `<span class="tag ${grade(b)}">${b}</span>` : icon('right'); };
const said = () => new Set(VOICE_LINES.filter(l => takesFor('drill:' + l.id).length).map(l => l.id));
const pick = (who, m) => `#/voices/${who}/${m}`;

function list(el) {
  title = 'Voices';
  const done = said();
  el.innerHTML = `<header class="page-head"><div><h1>Voices</h1><p>${people.length} computer voices, each with ${MOMENTS.length} short lines for real moments. Find one you’d like to sound like, copy it, then record yours.${done.size ? ` You’ve practised ${done.size} of ${VOICE_LINES.length}.` : ''}</p></div></header>
    <section aria-labelledby="p-h"><h2 id="p-h" class="group-h">Choose a voice</h2><ul class="v-cards">${people.map(([id, c]) => { const n = MOMENTS.filter(m => done.has(idOf(id, m.id))).length; return `<li><button type="button" class="v-hear" data-hear="${id}" aria-label="Hear ${c.name}">${icon('play')}</button><a href="${pick(id, 'hello')}"><span class="t">${c.name}</span><span class="s">${c.style}. ${c.accent}${n ? `. ${n} of ${MOMENTS.length} done` : ''}</span><svg viewBox="0 0 1000 74" preserveAspectRatio="none" aria-hidden="true" data-tune="${id}"></svg></a></li>`; }).join('')}</ul></section>
    <section class="section" aria-labelledby="m-h"><h2 id="m-h" class="group-h">Or choose a moment</h2><div class="rows cols">${MOMENTS.map((m, i) => `<a class="row" href="${pick(people[(i * 5) % people.length][0], m.id)}">${mini(realFor(m)[0].video)}<span><span class="t">${esc(m.name)}</span><span class="s">${esc(m.how)}</span></span>${icon('right')}</a>`).join('')}</div></section>`;
  for (const p of $$('[data-tune]', el)) loadDemo(idOf(p.dataset.tune, 'hello')).then(d => { p.innerHTML = `<path d="${tune(d.mel, d.dur)}" vector-effect="non-scaling-stroke"/>`; }).catch(() => {});
  let on = null;
  const rest = () => { if (on?.isConnected) on.innerHTML = icon('play'); on = null; };
  sample.onended = sample.onpause = rest;
  el.onclick = e => {
    const b = e.target.closest('[data-hear]'); if (!b) return;
    const was = on; sample.pause(); rest(); if (was === b) return;
    sample.src = `audio/lines/${b.dataset.hear}-hello.mp3`; on = b; b.innerHTML = icon('pause');
    sample.play().catch(err => { if (err.name !== 'AbortError') { rest(); toast('The voice didn’t load. Check your connection.'); } });
  };
}
function one(el, who, m) {
  const c = CAST[who], id = idOf(who, m.id), i = MOMENTS.indexOf(m), prev = MOMENTS[i - 1], next = MOMENTS[i + 1];
  title = `${c.name}: ${m.name}`;
  el.innerHTML = `<a class="back" href="#/voices">${icon('left')}Voices</a>
    <header class="page-head"><div><h1>${esc(m.name)}</h1><p>${esc(m.how)}</p></div></header>
    <div class="voice"><div class="demo" id="line"></div>
      <aside><p class="small muted">The line</p><p class="script">${renderScript(LINES[who][m.id])}</p><a class="btn primary big" href="#/practice/drill/${id}">${icon('mic')}Say it yourself</a>
        <h2>Same moment, other voices</h2><ul class="faces">${people.map(([k, p]) => `<li><a href="${pick(k, m.id)}" ${k === who ? 'aria-current="true"' : ''} aria-label="${p.name}, ${p.accent} accent" title="${p.name}">${initial(k)}<span aria-hidden="true">${p.name}</span></a></li>`).join('')}</ul></aside></div>
    <section class="section" aria-labelledby="r-h"><h2 id="r-h">Move like a real speaker</h2><div id="real"></div></section>
    <section class="section" aria-labelledby="o-h"><h2 id="o-h">More from ${c.name}</h2><div class="rows cols">${MOMENTS.map(x => `<a class="row" href="${pick(who, x.id)}" ${x === m ? 'aria-current="true"' : ''}>${icon('play')}<span><span class="t">${esc(x.name)}</span><span class="s">${esc(plain(LINES[who][x.id]))}</span></span>${mark(idOf(who, x.id))}</a>`).join('')}</div></section>
    <nav class="pager section" aria-label="Moments">${prev ? `<a class="btn" href="${pick(who, prev.id)}">${icon('left')}Previous</a>` : '<span></span>'}${next ? `<a class="btn" href="${pick(who, next.id)}"><span>Next: ${esc(next.name)}</span>${icon('right')}</a>` : ''}</nav>`;
  mountDemo($('#line'), id);
  mountMoments($('#real'), realFor(m), { heading: 'h3' });
}
const plain = l => l.replace(/[|↘↗→*]/g, ' ').replace(/\s+/g, ' ').trim();
export function render(el, [who, m]) {
  if (CAST[who]) one(el, who, MOMENTS.find(x => x.id === m) || MOMENTS[0]); else list(el);
}
