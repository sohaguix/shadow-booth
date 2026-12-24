// The skill library: every skill has real people who show it, signs that you have it, three steps, and the lessons, drills, lines and videos that train it.
import { $, esc, icon } from '../util.js';
import { AREAS, SKILLS } from '../../data/skills.js';
import { MOMENTS } from '../../data/voices.js';
import { CAST } from '../../data/cast.js';
import { AREA_PICS } from '../../data/pictures.js';
import { allVideos, drillById, lessonById, TEACHERS } from '../catalog.js';
import { lessonDone } from '../course.js';
import { unitStatus, takesFor } from '../state.js';
import { Prefs } from '../store.js';
import { photo, mini } from '../pictures.js';
import { videoCard } from '../cards.js';
import { mountMoments, momentsOfSkill, stopMoments } from '../moments.js';
import { mountDemo, stopDemo } from '../demo.js';

export let title = 'Skills';
export const leave = () => { stopDemo(); stopMoments(); };
const KEY = 'skill-steps', steps = () => Prefs.get(KEY, {});
const lessonsOf = s => s.lessons.map(lessonById).filter(Boolean), drillsOf = s => s.drills.map(drillById).filter(Boolean), lineOf = s => s.line && MOMENTS.find(m => m.id === s.line);
// How far along a skill is: lessons done, drills solid, and the three steps ticked.
export function progress(s) {
  const L = lessonsOf(s), D = drillsOf(s), tick = steps()[s.id] || [], n = L.filter(lessonDone).length + D.filter(d => unitStatus(d.id).state === 'solid' || (/^(wu|art-warmup)/.test(d.id) && takesFor('drill:' + d.id).length)).length + tick.filter(Boolean).length;
  return { n, of: L.length + D.length + 3 };
}
// Videos whose title fits, with as many different speakers as possible.
export function videosFor(s, most = 60) {
  const turn = {};
  return allVideos().filter(v => s.find.test(v.title)).sort((a, b) => (b.lines > 0) - (a.lines > 0)).map(v => [(turn[v.speaker] = (turn[v.speaker] || 0) + 1), v]).sort((a, b) => a[0] - b[0]).slice(0, most).map(x => x[1]);
}
const card = s => { const p = progress(s); return `<a class="skill" href="#/guide/${s.id}">${mini(momentsOfSkill(s.id)[0].video)}<span><span class="t">${esc(s.name)}</span><span class="s">${esc(s.what)}</span>${p.n ? `<span class="bar good" role="img" aria-label="${p.n} of ${p.of} steps done"><i style="width:${(p.n / p.of) * 100}%"></i></span>` : ''}</span></a>`; };

function list(el, area) {
  const now = AREAS.find(a => a.id === area);
  title = now ? now.name : 'Skills';
  el.innerHTML = `<header class="page-head"><div><h1>Skills</h1><p>${SKILLS.length} speaking skills. See real people do each one, check the signs, then train it.</p></div></header>
    <nav class="areas" aria-label="Areas">${AREAS.map(a => `<a href="#/guide/area/${a.id}" ${a === now ? 'aria-current="page"' : ''}>${photo(AREA_PICS[a.id], { credit: false })}<span><b>${esc(a.name)}</b><span>${SKILLS.filter(s => s.area === a.id).length} skills</span></span></a>`).join('')}</nav>
    ${(now ? [now] : AREAS).map(a => `<section class="section" aria-labelledby="a-${a.id}"><div class="section-h"><div><h2 id="a-${a.id}">${esc(a.name)}</h2><p class="muted">${esc(a.goal)}</p></div>${now ? '<a href="#/guide">All skills</a>' : ''}</div><div class="skills">${SKILLS.filter(s => s.area === a.id).map(card).join('')}</div></section>`).join('')}`;
}
function skill(el, s) {
  const area = AREAS.find(a => a.id === s.area), L = lessonsOf(s), D = drillsOf(s), m = lineOf(s), vids = videosFor(s), peers = SKILLS.filter(x => x.area === s.area), next = peers[(peers.indexOf(s) + 1) % peers.length], tick = steps()[s.id] || [];
  title = s.name;
  el.innerHTML = `<a class="back" href="#/guide/area/${area.id}">${icon('left')}${esc(area.name)}</a>
    <header class="page-head"><div><h1>${esc(s.name)}</h1><p>${esc(s.what)}</p></div></header>
    <div id="real"></div>
    <div class="study section"><section><h2>You have it when</h2><ul class="ticks">${s.signs.map(x => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></section>
      <section><h2>Three steps</h2><div class="ladder">${s.ladder.map((x, i) => `<label><input type="checkbox" data-step="${i}" ${tick[i] ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></section></div>
    <section class="section" aria-labelledby="h-h"><h2 id="h-h">Hear an example</h2><div class="demo" id="demo"></div></section>
    ${L.length ? `<section class="section" aria-labelledby="l-h"><h2 id="l-h">Learn it</h2><div class="rows cols">${L.map(l => `<a class="row" href="#/learn/${l.id}">${icon(lessonDone(l) ? 'check' : 'learn')}<span><span class="t">${esc(l.title)}</span><span class="s">${esc(l.key)}</span></span>${icon('right')}</a>`).join('')}</div></section>` : ''}
    <section class="section" aria-labelledby="d-h"><h2 id="d-h">Practise it</h2><div class="rows cols">${D.map(d => `<a class="row" href="#/practice/drill/${d.id}">${icon('mic')}<span><span class="t">${esc(d.title)}</span><span class="s">${esc(d.cue)}</span></span>${icon('right')}</a>`).join('')}
      ${m ? `<a class="row" href="#/voices/${s.who}/${m.id}">${icon('sound')}<span><span class="t">${esc(m.name)}</span><span class="s">A line to copy, in ${Object.keys(CAST).length} voices</span></span>${icon('right')}</a>` : ''}
      <a class="row" href="#/talk/${talkFor(s)}">${icon('chat')}<span><span class="t">${/^sk-/.test(s.demo) ? 'Quick talk' : 'Do what the example does'}</span><span class="s">${/^sk-/.test(s.demo) ? `One minute on any topic. Think only about ${esc(s.name.toLowerCase())}` : 'Record your own version and see the gaps'}</span></span>${icon('right')}</a></div></section>
    ${vids.length ? `<section class="section" aria-labelledby="v-h"><h2 id="v-h">Watch it</h2><div class="grid-v" id="vids">${vids.slice(0, 8).map(v => videoCard(v)).join('')}</div>${vids.length > 8 ? `<div class="more"><button class="btn" id="all">Show all ${vids.length} videos</button></div>` : ''}</section>` : ''}
    <nav class="pager section" aria-label="Skills"><span></span><a class="btn" href="#/guide/${next.id}"><span>Next: ${esc(next.name)}</span>${icon('right')}</a></nav>`;
  mountMoments($('#real'), momentsOfSkill(s.id));
  mountDemo($('#demo'), s.demo);
  $('.ladder').onchange = e => { const all = steps(), mine = [...(all[s.id] || [])]; mine[+e.target.dataset.step] = e.target.checked; Prefs.set(KEY, { ...all, [s.id]: [0, 1, 2].map(i => !!mine[i]) }); };
  if ($('#all')) $('#all').onclick = () => { $('#vids').innerHTML = vids.map(v => videoCard(v)).join(''); $('#all').parentElement.remove(); el.querySelectorAll('#vids .vid')[8]?.focus(); };
}
const talkFor = s => (/^sk-/.test(s.demo) ? 'quick' : s.demo);
export function render(el, [id, of]) {
  const s = SKILLS.find(x => x.id === id);
  if (s) skill(el, s); else list(el, id === 'area' ? of : null);
}
