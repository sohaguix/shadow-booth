// Real people to study: teachers, great talks, and the drawn presenters who give the demos.
import { $, esc, icon, fmtLength } from '../util.js';
import { TEACHERS, GREAT_TALKS, videosOf, getVideo, greatTalk, talkById, LESSONS } from '../catalog.js';
import { TALK_TOPICS, WATCH } from '../../data/speakers.js';
import { CAST, castOf } from '../../data/cast.js';
import { SCRIPTS } from '../../data/demos/scripts.js';
import { scene } from '../presenter.js';
import { paper, thumb, videoCard, talkCard } from '../cards.js';

export let title = 'Speakers';
const TABS = [['teachers', 'Teachers'], ['talks', 'Great talks'], ['demos', 'Demo speakers']];
let topic = 'All';
const cover = id => TEACHERS[id].cover || videosOf(id)[0]?.id || '';
const back = (to, name) => `<a class="back" href="#/speakers/${to}">${icon('left')}${name}</a>`;
const lessonsWith = ids => LESSONS.filter(l => (l.vids || []).some(v => ids.has(v)));
const lessonRows = list => `<div class="rows">${list.map(l => `<a class="row" href="#/learn/${l.id}">${icon('learn')}<span><span class="t">${esc(l.title)}</span><span class="s">${esc(l.course.name)}</span></span>${icon('right')}</a>`).join('')}</div>`;
const watchList = `<ol class="watch">${WATCH.map(([t, s]) => `<li><b>${t}</b><span>${s}</span></li>`).join('')}</ol>`;

function list(el, tab) {
  title = 'Speakers';
  const group = g => Object.entries(TEACHERS).filter(([, t]) => t.group === g).map(([id, t]) => { const n = videosOf(id).length; return `<a class="vid tutor" href="#/speakers/${id}">${thumb(cover(id))}<span class="t">${esc(t.name)}</span><span class="s">${esc(t.learn.slice(0, 2).join('. '))}</span><span class="small muted">${n} videos. ${esc(t.accent)}</span></a>`; }).join('');
  const talks = GREAT_TALKS.filter(t => topic === 'All' || t.topic === topic);
  el.innerHTML = `<header class="page-head"><div><h1>Speakers</h1><p>${{ teachers: 'Pick someone you’d like to sound like, then shadow them one line at a time.', talks: 'Talks worth watching twice, with what to look for in each one.', demos: 'The drawn presenters who show you every exercise before you try it.' }[tab]}</p></div><nav class="seg scroll" aria-label="Speakers">${TABS.map(([k, n]) => `<a href="#/speakers/${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>${{
    teachers: `<section aria-labelledby="g1"><h2 id="g1" class="group-h">Speaking and presence</h2><div class="grid-v three">${group('voice')}<a class="vid tutor" href="#/speakers/talks">${thumb('D9Ihs241zeg')}<span class="t">${GREAT_TALKS.length} great talks</span><span class="s">Chimamanda Ngozi Adichie, Steve Jobs, Brené Brown, Hans Rosling and others</span><span class="small muted">With what to look for in each</span></a></div></section><section class="section" aria-labelledby="g2"><h2 id="g2" class="group-h">Pronunciation and fluency</h2><div class="grid-v three">${group('english')}</div></section>`,
    talks: `<div class="chips" role="group" aria-label="What to study">${['All', ...TALK_TOPICS].map(t => `<button type="button" class="chip" data-topic="${t}" aria-pressed="${t === topic}">${t}</button>`).join('')}</div><div class="grid-v">${talks.map(t => talkCard(t, getVideo(t.id))).join('')}</div>`,
    demos: `<div class="grid-c">${Object.entries(CAST).map(([id, c]) => `<a class="course" href="#/speakers/demo/${id}">${scene(id, 'open')}<span class="c-body"><span class="t">${c.name}</span><span class="s">${c.job}. ${c.style}.</span><span class="c-foot small"><span>${Object.keys(SCRIPTS).filter(k => castOf(k) === id).length} demos. ${c.accent} accent</span></span></span></a>`).join('')}</div>`,
  }[tab]}`;
  if (tab === 'talks') el.onclick = e => { const b = e.target.closest('[data-topic]'); if (b) { topic = b.dataset.topic; list(el, tab); $(`[data-topic="${topic}"]`).focus(); } };
}
function teacher(el, id) {
  const t = TEACHERS[id], vids = videosOf(id), withLines = vids.filter(v => v.lines).length, less = lessonsWith(new Set(vids.map(v => v.id))).slice(0, 6);
  title = t.name;
  const row = v => videoCard(v, `sp:${id}`, v.lines ? `${v.lines} lines to shadow` : 'Mark lines yourself');
  el.innerHTML = `${back('teachers', 'Speakers')}<header class="who"><a class="who-pic" href="#/practice/yt/${encodeURIComponent(cover(id))}?from=sp:${id}" aria-label="Practise with ${esc(getVideo(cover(id))?.title || t.name)}">${thumb(cover(id))}<span class="who-play">${icon('play')}</span></a>
      <div><h1>${esc(t.name)}</h1><p class="lead">${esc(t.about)}</p><p class="muted">${vids.length} videos${withLines ? `, ${withLines} already split into lines` : ''}. ${esc(t.accent)}${/accent/i.test(t.accent) ? '' : ' accent'}.</p>
        <div class="acts"><a class="btn primary big" href="#/practice/yt/${encodeURIComponent(vids[0].id)}?from=sp:${id}">${icon('mic')}Shadow a line</a><a class="btn big" href="https://www.youtube.com/${t.handle}" target="_blank" rel="noopener">${icon('external')}Channel</a></div></div></header>
    <div class="study"><section><h2>What to copy</h2><ul class="ticks">${t.learn.map(x => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></section><section><h2>How to study</h2><p>${esc(t.how)}</p></section></div>
    <section class="section" aria-labelledby="v-h"><h2 id="v-h">Videos</h2><div class="grid-v">${vids.slice(0, 12).map(row).join('')}</div>${vids.length > 12 ? `<div class="more"><button class="btn" id="all">Show all ${vids.length} videos</button></div>` : ''}</section>
    ${less.length ? `<section class="section" aria-labelledby="l-h"><h2 id="l-h">Lessons that use these videos</h2>${lessonRows(less)}</section>` : ''}`;
  if ($('#all')) $('#all').onclick = () => { $('.grid-v', el).innerHTML = vids.map(row).join(''); $('#all').parentElement.remove(); $$focus(el, 12); };
}
const $$focus = (el, i) => el.querySelectorAll('.grid-v .vid')[i]?.focus();
function talk(el, t) {
  title = t.title;
  const v = getVideo(t.id), i = GREAT_TALKS.indexOf(t), next = GREAT_TALKS[(i + 1) % GREAT_TALKS.length], less = lessonsWith(new Set([t.id]));
  el.innerHTML = `${back('talks', 'Great talks')}<header class="who"><a class="who-pic" href="#/practice/yt/${t.id}?from=sp:talks" aria-label="Watch and shadow ${esc(t.title)}">${thumb(t.id, v?.duration)}<span class="who-play">${icon('play')}</span></a>
      <div><p class="muted">${esc(t.topic)}</p><h1>${esc(t.title)}</h1><p class="lead">${esc(t.who)}${v?.duration ? `, ${fmtLength(v.duration)}` : ''}</p>
        <div class="acts"><a class="btn primary big" href="#/practice/yt/${t.id}?from=sp:talks">${icon('play')}Watch and shadow</a></div></div></header>
    <div class="study"><section><h2>What to look for</h2><ul class="ticks">${t.study.map(x => `<li>${icon('eye')}${esc(x)}</li>`).join('')}</ul></section><section><h2>Three ways to watch</h2>${watchList}</section></div>
    ${less.length ? `<section class="section" aria-labelledby="l-h"><h2 id="l-h">Lessons that use this talk</h2>${lessonRows(less)}</section>` : ''}
    <nav class="pager section" aria-label="Talks"><span></span><a class="btn" href="#/speakers/talk/${next.id}"><span>Next: ${esc(next.who)}</span>${icon('right')}</a></nav>`;
}
function demo(el, id) {
  const c = CAST[id], ids = Object.keys(SCRIPTS).filter(k => castOf(k) === id && talkById(k));
  title = c.name;
  el.innerHTML = `${back('demos', 'Demo speakers')}<header class="cover" style="${paper(id)}"><div><h1>${c.name}</h1><p class="lead">${c.job}. ${c.style}.</p><p>${c.name} is drawn, and the voice is a stock computer voice with ${/^[AEIOU]/.test(c.accent) ? 'an' : 'a'} ${c.accent} accent. ${ids.length} demos.</p></div>${scene(id, 'wave')}</header>
    <section class="section" aria-labelledby="d-h"><h2 id="d-h">Watch ${c.name}, then try it</h2><div class="rows cols">${ids.map(k => { const t = talkById(k); return `<a class="row" href="#/talk/${k}">${icon('play')}<span><span class="t">${esc(t.title)}</span><span class="s">${esc(t.prompt)}</span></span>${icon('right')}</a>`; }).join('')}</div></section>`;
}
export function render(el, [a = 'teachers', b]) {
  if (a === 'talk' && greatTalk(b)) talk(el, greatTalk(b));
  else if (a === 'demo' && CAST[b]) demo(el, b);
  else if (TEACHERS[a]) teacher(el, a);
  else list(el, TABS.some(t => t[0] === a) ? a : 'teachers');
}
