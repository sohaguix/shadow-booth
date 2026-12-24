// Today: the day's tasks, what unlocks next, and how you're doing.
import { $, esc, icon, daysBack, plural } from '../util.js';
import { settings, takesOn, weakWords } from '../state.js';
import { lessonById, COURSES, LESSONS, GREAT_TALKS, getVideo } from '../catalog.js';
import { lessonRead, nextLesson, openCourse, courseStarted } from '../course.js';
import { scene } from '../presenter.js';
import { castOf } from '../../data/cast.js';
import { SCRIPTS } from '../../data/demos/scripts.js';
import { paper, courseCard, talkCard } from '../cards.js';
import { DAYS, FOCUS, MINUTES, startProgram, goAhead, today, rank, dayDone } from '../program.js';

export const title = 'Today';
export const wordButtons = list => `<div class="words">${list.map(w => `<a class="btn" href="#/practice/word/${encodeURIComponent(w.word)}">${esc(w.word)}${w.heard ? ` <small>heard “${esc(w.heard)}”</small>` : ''}</a>`).join('')}</div>`;

const LINE = [['daniel', 'open'], ['priya', 'one'], ['maya', 'wave'], ['kofi', 'heart'], ['amina', 'compare'], ['leo', 'up'], ['grace', 'offer']];
const POSES = ['open', 'one', 'offer', 'heart', 'compare', 'up', 'wave'];
export function setup(el, rerender) {
  el.innerHTML = `<form id="setup" class="setup"><header><h1>Become a clear, confident speaker</h1><p>${LESSONS.length} lessons, ${Object.keys(SCRIPTS).length} demos and feedback on your own voice and body language. Start with a 30-day plan: a few short tasks each day.</p>
      <div class="lineup" aria-hidden="true">${LINE.map(([w, p]) => scene(w, p)).join('')}</div></header>
    <fieldset><legend>What do you want to work on?</legend><div class="choices">${Object.entries(FOCUS).map(([k, [t, s]], i) => `<label class="choice"><input type="radio" name="focus" value="${k}" ${i === 0 ? 'checked' : ''}><span><b>${t}</b><span>${s}</span></span></label>`).join('')}</div></fieldset>
    <fieldset><legend>How much time do you have each day?</legend><div class="choices three">${MINUTES.map(m => `<label class="choice"><input type="radio" name="minutes" value="${m}" ${m === 20 ? 'checked' : ''}><span><b>${m} minutes</b><span>${{ 10: '3 tasks', 20: 'A lesson and 4 tasks', 30: 'A lesson and 6 tasks' }[m]}</span></span></label>`).join('')}</div></fieldset>
    <div class="acts"><button class="btn primary big">Start day 1</button><a class="btn quiet" href="#/learn">Browse the courses first</a></div></form>`;
  $('#setup').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); startProgram(f.get('focus'), +f.get('minutes')); if (location.hash === '#/home' || !location.hash) { rerender(); scrollTo(0, 0); } else location.hash = '#/home'; };
}
// What to open next in the courses: the one in progress first, then ones not started.
function courseRow() {
  const open = openCourse(), rest = COURSES.filter(c => c !== open && nextLesson(c)).sort((a, b) => courseStarted(b) - courseStarted(a));
  return [open, ...rest].filter(Boolean).slice(0, 4);
}
export function render(el, _, rerender) {
  if (!settings.program) { setup(el, rerender); return; }
  const T = today(), { day, tasks, closed, finished } = T, next = tasks.find(t => !t.done), r = rank(), over = closed || finished, who = castOf(day.talk), n = tasks.filter(t => t.done).length;
  const days = daysBack(7), counts = days.map(d => takesOn(d).length), top = Math.max(6, ...counts), weak = weakWords(6), week = DAYS.filter(d => d.week === day.week), left = tasks.filter(t => !t.done).reduce((s, t) => s + t.min, 0);
  const talks = [0, 1, 2, 3].map(i => GREAT_TALKS[(day.n * 4 + i) % GREAT_TALKS.length]);
  el.innerHTML = `<header class="cover hero" style="${paper(who)}"><div>
        <p>Day ${day.n} of 30. Week ${day.week}: ${esc(day.weekName)}</p><h1>${over ? (finished ? 'You finished all 30 days' : 'That’s today done') : esc(day.title)}</h1>
        <p class="lead">${finished ? 'Keep your voice in shape with a quick talk each day, and hear how far you’ve come.' : closed ? `Day ${T.next.n} is unlocked: ${esc(T.next.title)}. It will be here tomorrow, or start it now.` : `${n ? 'Next' : 'First'}: ${esc(next.title)}, ${next.min} min`}</p>
        <div class="acts">${over ? `${finished ? '<a class="btn primary big" href="#/progress">Hear then and now</a>' : `<button class="btn primary big" id="ahead">Start day ${T.next.n}</button>`}<a class="btn big" href="#/talk/quick">${icon('mic')}Quick talk</a>` : `<a class="btn primary big" href="${esc(next.href)}">${icon(next.key === 'learn' ? 'learn' : 'mic')}${n ? 'Continue' : 'Start'}</a>`}</div>
        <ol class="days" aria-label="Week ${day.week}">${week.map(d => { const ok = dayDone(d.n), now = d.n === day.n; return `<li class="${ok ? 'ok' : now ? 'now' : ''}"><span>${ok ? icon('check') : d.challenge ? icon('flag') : now ? d.n : icon('lock')}</span><span class="sr">Day ${d.n}, ${ok ? 'done' : now ? 'today' : 'locked'}</span></li>`; }).join('')}</ol></div>${scene(who, POSES[day.n % POSES.length])}</header>
    <div class="two"><section class="tasks" aria-labelledby="tasks-h"><div class="section-h"><h2 id="tasks-h">${over ? 'What you did' : 'Today’s tasks'}</h2><span class="small muted">${over ? '<a href="#/plan">See the plan</a>' : `${n} of ${tasks.length} done. About ${left} min left`}</span></div>
        <ol class="rows">${tasks.map((t, i) => `<li class="${t.done ? 'done' : ''}"><a class="row ${t === next && !over ? 'is-next' : ''}" href="${esc(t.href)}"><span class="step-n">${t.done ? icon('check') : i + 1}</span><span><span class="t">${esc(t.title)}</span><span class="s">${t.label}</span></span><span class="small muted">${t.done ? 'Again' : `${t.min} min`}</span></a></li>`).join('')}</ol>
      ${over || day.n === 30 ? '' : `<p class="unlock">${icon('lock')}Finish these to unlock day ${day.n + 1}: ${esc(DAYS[day.n].title)}</p>`}
      ${settings.program.minutes === 10 && !lessonRead(day.lesson) ? `<p class="unlock">${icon('learn')}<span>Got 3 more minutes? <a href="#/learn/${day.lesson}">${esc(lessonById(day.lesson).title)}</a></span></p>` : ''}
    </section><div class="rail">
      <section class="rank" aria-labelledby="rank-h"><div class="section-h"><h2 id="rank-h">${r.name} speaker</h2><span class="small muted num">${r.points} points</span></div><div class="bar good"><i style="width:${r.part * 100}%"></i></div><p class="small muted">${r.next ? `${r.left} points to ${r.next}.` : 'Top rank.'} Takes, talks, lessons and finished days all count.</p></section>
      <section aria-labelledby="week-h"><div class="section-h"><h2 id="week-h">Last 7 days</h2><span class="small muted">${plural(counts.reduce((a, b) => a + b, 0), 'take')}</span></div>
        <div class="week">${days.map((d, i) => `<div class="${i === 6 ? 'today' : ''}" title="${plural(counts[i], 'take')}"><div class="box"><i style="height:${(counts[i] / top) * 100}%"></i></div>${new Date(d).toLocaleDateString([], { weekday: 'narrow' })}<span class="sr">: ${plural(counts[i], 'take')}</span></div>`).join('')}</div></section>
      ${weak.length ? `<section aria-labelledby="weak-h"><h2 id="weak-h">Words to work on</h2>${wordButtons(weak)}</section>` : ''}
    </div></div>
    <section class="section" aria-labelledby="c-h"><div class="section-h"><h2 id="c-h">Courses</h2><a href="#/learn">All ${COURSES.length} courses</a></div><div class="grid-c four">${courseRow().map(c => courseCard(c)).join('')}</div></section>
    <section class="section" aria-labelledby="g-h"><div class="section-h"><h2 id="g-h">Talks to study</h2><a href="#/speakers/talks">All ${GREAT_TALKS.length} talks</a></div><div class="grid-v four">${talks.map(t => talkCard(t, getVideo(t.id))).join('')}</div></section>`;
  if ($('#ahead')) $('#ahead').onclick = () => { goAhead(); rerender(); scrollTo(0, 0); };
}
