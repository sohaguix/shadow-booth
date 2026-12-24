// The courses: a catalogue, a page for each course and each lesson, and a printable checklist.
import { $, $$, esc, icon, toast } from '../util.js';
import { COURSES, LESSONS, courseById, lessonById, drillById, talkById, getVideo, nameOf } from '../catalog.js';
import { SOURCES, COURSE_GROUPS } from '../../data/course/index.js';
import { lessonState, lessonDone, lessonRead, markRead, practised, practiceLink, nextLesson, moduleDone, courseDone, courseStarted, courseMinutes, openCourse, readMinutes } from '../course.js';
import { renderScript } from '../script.js';
import { figure } from '../figures.js';
import { photo, mini } from '../pictures.js';
import { COURSE_PICS } from '../../data/pictures.js';
import { mountMoments, momentsFor, stopMoments } from '../moments.js';
import { paper, courseCard, videoCard } from '../cards.js';
import { hasDemo } from '../demo.js';
import { HEAR, canSpeak, hear, hush } from '../hear.js';

export let title = 'Courses';
export const leave = () => { hush(); stopMoments(); };
const dot = (l, n) => `<span class="unit-n">${lessonDone(l) ? icon('check') : n}</span>`;
const STATE = { solid: 'Done', started: l => (lessonRead(l.id) ? 'Read. Practice left' : 'Practised. Question left'), new: '' };
const stateText = l => { const s = STATE[lessonState(l)]; return typeof s === 'function' ? s(l) : s; };

// ---------------------------------------------------------------- the catalogue
function catalogue(el) {
  title = 'Courses';
  const open = openCourse(), next = open && nextLesson(open), [first, ...rest] = COURSES;
  el.innerHTML = `<header class="page-head"><div><h1>Courses</h1><p>${LESSONS.length} short lessons. Read one, watch a real speaker, then record your own.</p></div></header>
    ${next ? `<a class="resume" href="#/learn/${next.id}" style="${paper(open.who)}">${mini(COURSE_PICS[open.id][0])}<span><span class="small">Continue ${esc(open.name)}</span><b>${esc(next.title)}</b></span><span class="btn primary">Continue</span></a>` : ''}
    <div class="grid-c three solo">${courseCard(first, true)}</div>
    ${COURSE_GROUPS.map(([k, name, goal]) => `<section class="section" aria-labelledby="g-${k}"><h2 id="g-${k}">${name}</h2><p class="muted group-p">${goal}</p><div class="grid-c ${rest.filter(c => c.group === k).length % 3 ? 'four' : 'three'}">${rest.filter(c => c.group === k).map(c => courseCard(c)).join('')}</div></section>`).join('')}`;
}
function overview(el, c) {
  title = c.title;
  const done = courseDone(c), next = nextLesson(c), openAt = next?.module.n || 1, begun = courseStarted(c), all = c.lessons.length;
  el.innerHTML = `<a class="back" href="#/learn">${icon('left')}Courses</a><header class="cover" style="${paper(c.who)}"><div><h1>${esc(c.title)}</h1><p class="lead">${esc(c.goal)}</p><p>${all} lessons in ${c.modules.length} modules, about ${courseMinutes(c)} min of reading.</p>
        <div class="acts">${next ? `<a class="btn primary big" href="#/learn/${next.id}">${begun ? 'Continue' : 'Start the course'}</a>` : '<a class="btn primary big" href="#/talk/full">Give your talk</a>'}<a class="btn big" href="#/learn/checklist/${c.id}">${icon('print')}Checklist</a></div>
        ${begun ? `<p class="cover-bar"><span class="bar" aria-hidden="true"><i style="width:${(done / all) * 100}%"></i></span>${next ? `${done} of ${all} lessons done` : 'Course finished'}</p>` : ''}</div>${photo(COURSE_PICS[c.id], { big: true })}</header>
    <div class="modules">${c.modules.map(m => { const n = moduleDone(m), full = n === m.lessons.length; return `<details class="module" ${m.n === openAt || c.modules.length < 3 ? 'open' : ''}><summary><span class="mod-n ${full ? 'ok' : ''}">${full ? icon('check') : m.n}</span><span><b>${esc(m.name)}</b><span>${esc(m.goal)}</span></span><span class="small muted num">${n} of ${m.lessons.length}</span>${icon('right', 'chev')}</summary>
      <ol class="rows units">${m.lessons.map(l => `<li data-state="${lessonState(l)}"><a class="row ${l === next ? 'is-next' : ''}" href="#/learn/${l.id}">${dot(l, l.n)}<span><span class="t">${esc(l.title)}</span><span class="s">${stateText(l) || esc(l.key)}</span></span><span class="small muted">${readMinutes(l)} min</span></a></li>`).join('')}</ol></details>`; }).join('')}</div>`;
}
function checklist(el, c) {
  title = 'Speaker checklist';
  el.innerHTML = `<header class="page-head"><div><a class="back" href="#/learn/course/${c.id}">${icon('left')}${esc(c.name)}</a><h1>${esc(c.name)} checklist</h1><p>The one line to remember from every lesson. Read it before you speak.</p></div><button class="btn" id="print">${icon('print')}Print</button></header>
    <div class="cheat">${c.modules.map(m => `<section><h2>${esc(m.name)}</h2><ul>${m.lessons.map(l => `<li><a href="#/learn/${l.id}">${esc(l.key)}</a></li>`).join('')}</ul></section>`).join('')}</div>`;
  $('#print').onclick = () => print();
}

// ---------------------------------------------------------------- one lesson
// The options are written in any order, so mix them the same way every time for a lesson.
function shuffled(l) {
  let h = [...l.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const list = l.quiz[1].map((text, i) => ({ text, right: i === l.quiz[2] }));
  for (let i = list.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
function practiceCard(l) {
  const d = l.do.drill && drillById(l.do.drill), t = !d && talkById(l.do.talk || 'l-' + l.id), ok = practised(l), demo = t && hasDemo(t.id);
  return `<div class="do"><div><p class="small muted">${d ? 'Drill' : t.film ? 'Filmed exercise' : 'Short talk'}</p><h3>${esc(d ? d.title : l.do.say ? 'Try it yourself' : t.title)}</h3><p>${esc(d ? d.cue : t.prompt)}</p>${ok ? `<p class="verdict ok">${icon('check')}Recorded</p>` : ''}</div><a class="btn ${ok ? '' : 'primary'}" href="${practiceLink(l)}">${icon(ok || !demo ? 'mic' : 'sound')}${ok ? 'Practise again' : demo ? 'Hear one, then try it' : 'Practise'}</a></div>`;
}
function outline(l) {
  return `<ol>${l.module.lessons.map(x => `<li data-state="${lessonState(x)}"><a href="#/learn/${x.id}" ${x === l ? 'aria-current="page"' : ''}>${dot(x, x.n)}<span>${esc(x.title)}</span></a></li>`).join('')}</ol>`;
}
function lesson(el, l) {
  title = l.title;
  const m = l.module, opts = shuffled(l), read = lessonRead(l.id), vids = (l.vids || []).map(getVideo).filter(Boolean), src = (l.src || []).map(s => SOURCES[s]), real = momentsFor('l-' + l.id, 3);
  el.innerHTML = `<div class="lesson"><aside class="outline" aria-label="Lessons in this module"><a class="back" href="#/learn/course/${l.course.id}">${icon('left')}${esc(l.course.name)}</a><h2>${m.n}. ${esc(m.name)}</h2><p class="small muted">${moduleDone(m)} of ${m.lessons.length} done</p>${outline(l)}</aside>
    <article><a class="back only-m" href="#/learn/course/${l.course.id}">${icon('left')}${esc(l.course.name)}</a><p class="small muted">Module ${m.n}, lesson ${l.n} of ${m.lessons.length}. ${readMinutes(l)} min</p><h1>${esc(l.title)}</h1><p class="key">${esc(l.key)}</p>
      <section><h2>Why it matters</h2>${l.why.map(p => `<p>${esc(p)}</p>`).join('')}</section>
      ${real.length ? '<section aria-labelledby="real-h"><h2 id="real-h">See it done</h2><div id="real"></div></section>' : ''}
      ${l.fig ? figure(l.fig) : ''}
      ${l.hear && canSpeak() ? `<section class="hear" aria-labelledby="hear-h"><h2 id="hear-h">Hear the difference</h2><p class="script">${renderScript(l.hear[1])}</p><div class="acts">${HEAR[l.hear[0]].map((t, i) => `<button class="btn" type="button" data-hear="${i}">${icon('play')}${t}</button>`).join('')}</div><p class="small muted">Read by your browser’s computer voice.</p></section>` : ''}
      <section><h2>How to do it</h2><ol class="steps">${l.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>
      ${l.swap ? `<section><h2>Swap this for that</h2><div class="swap"><div class="swap-h" aria-hidden="true"><span>Instead of</span><span>Try</span></div>${l.swap.map(([a, b]) => `<div><p><span class="sr">Instead of: </span>${esc(a)}</p><p><span class="sr">Try: </span>${esc(b)}</p></div>`).join('')}</div></section>` : ''}
      <section aria-labelledby="quiz-h"><h2 id="quiz-h">Check yourself</h2><form id="quiz" class="quiz"><fieldset><legend>${esc(l.quiz[0])}</legend>${opts.map((o, i) => `<label class="choice"><input type="radio" name="a" value="${i}" ${read && o.right ? 'checked' : ''}><span>${esc(o.text)}</span></label>`).join('')}</fieldset><div id="answer" role="status">${read ? answer(true, l) : ''}</div></form></section>
      <section id="practise"><h2>Now practise it</h2>${practiceCard(l)}</section>
      ${vids.length ? `<section><h2>Watch an expert</h2><div class="grid-v two-up">${vids.map(v => videoCard(v, '').replace(/href="([^"]+)"/, `href="$1?lesson=${l.id}"`)).join('')}</div></section>` : ''}
      ${src.length ? `<section class="sources"><h2>Where this comes from</h2><ul>${src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></section>` : ''}
      <nav class="pager" aria-label="Lessons">${l.prev ? `<a class="btn" href="#/learn/${l.prev.id}">${icon('left')}Previous</a>` : '<span></span>'}${l.next ? `<a class="btn ${lessonDone(l) ? 'primary' : ''}" href="#/learn/${l.next.id}"><span>Next: ${esc(l.next.title)}</span>${icon('right')}</a>` : `<a class="btn" href="#/learn/checklist/${l.course.id}">See the checklist${icon('right')}</a>`}</nav>
    </article></div>`;
  if (real.length) mountMoments($('#real'), real, { heading: 'h3' });
  $('#quiz').onsubmit = e => e.preventDefault();
  $('#quiz').onchange = e => {
    const ok = opts[+e.target.value].right;
    $$('#quiz .choice').forEach((c, i) => { c.dataset.mark = i === +e.target.value ? (ok ? 'ok' : 'no') : ''; });
    $('#answer').innerHTML = answer(ok, l);
    if (!ok || lessonRead(l.id)) return;
    markRead(l);
    $('.outline ol').outerHTML = outline(l);
  };
  if (read) $('#quiz .choice:has(:checked)').dataset.mark = 'ok';
  if ($('.hear')) $('.hear').onclick = async e => {
    const b = e.target.closest('[data-hear]');
    if (!b) return;
    const on = b.getAttribute('aria-pressed') === 'true';
    const reset = () => $$('[data-hear]', el).forEach((x, i) => { x.setAttribute('aria-pressed', 'false'); x.innerHTML = icon('play') + HEAR[l.hear[0]][i]; });
    hush(); reset();
    if (on) return;
    b.setAttribute('aria-pressed', 'true');
    b.innerHTML = icon('stop') + HEAR[l.hear[0]][+b.dataset.hear];
    const mine = playing = {};
    if (!(await hear(l.hear[0], l.hear[1], b.dataset.hear === '1'))) toast('This browser couldn’t read it aloud.');
    if (playing === mine) reset();
  };
}
let playing = null;
const answer = (ok, l) => (ok ? `<div class="notice good">${icon('check')}<div><p><b>Right.</b> ${esc(l.quiz[3])}</p></div></div>` : `<div class="notice">${icon('info')}<div><p><b>Not quite.</b> Have another look and choose again.</p></div></div>`);

export function render(el, [id, of]) {
  if (id === 'checklist') checklist(el, courseById(of) || COURSES[0]);
  else if (id === 'course' && courseById(of)) overview(el, courseById(of));
  else if (id && lessonById(id)) lesson(el, lessonById(id));
  else catalogue(el);
}
