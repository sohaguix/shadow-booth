// Progress: totals, two small charts, the words to work on and every take.
import { $, esc, icon, daysBack, dayStart, fmtDay, fmtAgo, plural } from '../util.js';
import { S, pathProgress, weakWords } from '../state.js';
import { TRACKS } from '../catalog.js';
import { takeScore, grade } from '../scoring.js';
import { linkFor } from '../studio.js';
import { habits, SKILLS } from '../coach.js';
import { milestones, thenAndNow, doneCount } from '../program.js';
import { newToken, stopAll, playBlob } from '../player.js';
import { wordButtons } from './home.js';

export const title = 'Progress';
const PAGE = 20;
let range = 30, shown = PAGE, q = '';
const avg = l => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null);

function chart(el, days, values, { max, line, label }) {
  const w = el.clientWidth, h = 160, L = 30, B = 22, T = 8, n = days.length, slot = (w - L) / n, X = i => L + slot * (i + 0.5), Y = v => T + (1 - v / max) * (h - T - B);
  const ticks = [0, max / 2, max], every = Math.ceil(n / (w < 420 ? 3 : 5)), css = 'var(--act)';
  const grid = ticks.map(t => `<line x1="${L}" x2="${w}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${Math.round(t)}</text>`).join('');
  const names = days.map((d, i) => (i % every === 0 && X(i) < w - 24 ? `<text x="${X(i)}" y="${h - 5}" text-anchor="middle">${new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short' })}</text>` : '')).join('');
  const bw = Math.min(22, Math.max(2, slot - 2));
  const pts = values.map((v, i) => [X(i), v]).filter(p => p[1] != null);
  const marks = line ? `<polyline fill="none" stroke="${css}" stroke-width="2" stroke-linejoin="round" points="${pts.map(([x, v]) => `${x},${Y(v)}`).join(' ')}"/>${pts.map(([x, v]) => `<circle cx="${x}" cy="${Y(v)}" r="4" fill="${css}" stroke="var(--raise)" stroke-width="2"/>`).join('')}`
    : values.map((v, i) => { if (!v) return ''; const r = Math.min(4, bw / 2, Y(0) - Y(v)), x = X(i) - bw / 2, y = Y(v), b = Y(0); return `<path fill="${css}" d="M${x},${b}V${y + r}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}V${b}z"/>`; }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${grid}${names}${marks}</svg><div class="tip" hidden></div>`;
  const tip = $('.tip', el);
  el.onpointermove = e => { const i = Math.floor((e.clientX - el.getBoundingClientRect().left - L) / slot); if (i < 0 || i >= n || values[i] == null) { tip.hidden = true; return; } tip.hidden = false; tip.textContent = `${fmtDay(days[i])}: ${line ? values[i] : plural(values[i], 'take')}`; tip.style.left = `${Math.min(w - 70, Math.max(70, X(i)))}px`; };
  el.onpointerleave = () => { tip.hidden = true; };
}
function history() {
  const words = q.toLowerCase().trim(), list = [...S.takes].reverse().filter(t => !words || (t.targetTitle || '').toLowerCase().includes(words));
  if (!list.length) return '<div class="empty"><p>No takes match.</p></div>';
  return `<table class="table"><thead><tr><th>Practised</th><th class="hide-m">When</th><th class="r hide-m">Words</th><th class="r">Score</th></tr></thead><tbody>${list.slice(0, shown).map(t => { const s = takeScore(t), href = linkFor(t.targetId); return `<tr><td>${href ? `<a href="${esc(href)}">${esc(t.targetTitle)}</a>` : esc(t.targetTitle)}</td><td class="hide-m muted">${fmtAgo(t.createdAt)}</td><td class="r num hide-m muted">${t.talk?.words ? `${Math.round(t.metrics.wpm)} wpm, ${t.talk.fillers} filler${t.talk.fillers === 1 ? '' : 's'}` : t.words ? `${t.words.ok} of ${t.words.total}` : 'Not checked'}</td><td class="r"><span class="tag ${grade(s)}">${s}</span></td></tr>`; }).join('')}</tbody></table>${list.length > shown ? `<div class="more"><button class="btn" data-act="more">Show more</button></div>` : ''}`;
}
export const leave = () => stopAll();
export function render(el, _, rerender) {
  if (!S.takes.length) {
    el.innerHTML = `<header class="page-head"><h1>Progress</h1></header><div class="rows"><div class="empty"><p>Finish today’s first task and your scores, milestones and tricky words will show here.</p><a class="btn primary" href="#/home">Go to today</a></div></div>`;
    return;
  }
  const days = daysBack(range), from = days[0], span = range * 86400000, now = S.takes.filter(t => t.createdAt >= from), prev = S.takes.filter(t => t.createdAt < from && t.createdAt >= from - span);
  const by = new Map(days.map(d => [d, []]));
  for (const t of now) by.get(dayStart(t.createdAt))?.push(t);
  const counts = days.map(d => by.get(d).length), scores = days.map(d => avg(by.get(d).map(takeScore))), a = avg(now.map(takeScore)), b = avg(prev.map(takeScore)), solid = TRACKS.reduce((n, t) => n + pathProgress(t).solid, 0), weak = weakWords(16), hab = habits(S.takes), pair = thenAndNow(), marks = milestones();
  const mins = now.reduce((s, t) => s + (t.metrics?.span || 0), 0) / 60;
  el.innerHTML = `<header class="page-head"><h1>Progress</h1><div class="seg" role="group" aria-label="Period">${[7, 30, 90].map(n => `<button type="button" data-range="${n}" aria-pressed="${n === range}">${n} days</button>`).join('')}</div></header>
    <dl class="kpis"><div><dt>Average score</dt><dd>${a ?? '–'}<small>${a != null && b != null ? `${a >= b ? 'Up' : 'Down'} ${Math.abs(a - b)} on the ${range} days before` : 'Out of 100'}</small></dd></div><div><dt>Takes</dt><dd>${now.length}<small>On ${plural(counts.filter(Boolean).length, 'day')}</small></dd></div><div><dt>Time speaking</dt><dd>${mins < 10 ? mins.toFixed(1) : Math.round(mins)} min<small>Recorded speech only</small></dd></div><div><dt>Plan</dt><dd>${doneCount()} of 30<small>Days done, with ${plural(solid, 'solid unit')}</small></dd></div></dl>
    <div class="section charts"><figure class="panel"><figcaption>Average score<span>Per day, out of 100</span></figcaption><div class="plot" id="c-score"></div></figure><figure class="panel"><figcaption>Takes<span>Per day</span></figcaption><div class="plot" id="c-takes"></div></figure></div>
    ${hab.list.length ? `<section class="section" aria-labelledby="hb-h"><div><h2 id="hb-h">What keeps coming back</h2><p class="small muted">Gaps from your last ${hab.talks} talks.</p></div><div class="rows">${hab.list.map(h => `<a class="row" href="#/learn/${SKILLS[h.k].lesson}"><span class="gap-n">${h.n}</span><span><span class="t">${SKILLS[h.k].title}</span><span class="s">In ${h.n} of ${hab.talks} talks. Last time: ${esc(h.last.you.toLowerCase())}</span></span>${icon('learn')}</a>`).join('')}</div></section>` : ''}
    ${pair ? `<section class="section" aria-labelledby="tn-h"><div><h2 id="tn-h">Then and now</h2><p class="small muted">The same introduction, your first and your latest.</p></div><div class="pair">${pair.map((t, i) => `<div class="panel"><span class="tag ${grade(takeScore(t))}">${takeScore(t)}</span><div><b>${i ? 'Now' : 'Then'}</b><p class="small muted">${fmtDay(t.createdAt)}</p></div><button class="btn" data-pair="${i}">${icon('play')}Play</button></div>`).join('')}</div></section>` : ''}
    <section class="section" aria-labelledby="ms-h"><div class="section-h"><h2 id="ms-h">Milestones</h2><span class="small muted">${marks.filter(m => m.got).length} of ${marks.length}</span></div><ul class="marks">${marks.map(m => `<li class="${m.got ? 'got' : ''}"><span class="seal">${icon(m.got ? 'star' : 'lock')}</span><div><b>${m.title}</b><p class="small muted">${m.how}</p>${!m.got && m.target > 1 ? `<div class="bar"><i style="width:${(m.value / m.target) * 100}%"></i></div><p class="small muted num">${m.value} of ${m.target}</p>` : ''}</div></li>`).join('')}</ul></section>
    ${weak.length ? `<section class="section"><div><h2>Words to work on</h2><p class="small muted">A word leaves this list after it’s understood twice in a row.</p></div>${wordButtons(weak)}</section>` : ''}
    <section class="section"><div class="section-h"><h2>All takes</h2><input class="input" id="hq" type="search" placeholder="Filter takes" aria-label="Filter takes" value="${esc(q)}" style="width:220px"></div><div class="rows" id="history">${history()}</div></section>`;
  const top = Math.max(4, Math.ceil(Math.max(...counts) / 4) * 4);
  chart($('#c-score'), days, scores, { max: 100, line: true, label: `Average score per day for ${range} days` });
  chart($('#c-takes'), days, counts, { max: top, label: `Takes per day for ${range} days` });
  $('#hq').oninput = e => { q = e.target.value; shown = PAGE; $('#history').innerHTML = history(); };
  el.onclick = e => { const b = e.target.closest('[data-pair]'); if (b) { stopAll(); playBlob(pair[+b.dataset.pair].blob, newToken()).catch(() => {}); } const r = e.target.closest('[data-range]'); if (r) { range = +r.dataset.range; rerender(); } if (e.target.closest('[data-act="more"]')) { shown += PAGE; $('#history').innerHTML = history(); } };
}
