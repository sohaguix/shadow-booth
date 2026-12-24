// The 30-day speaker programme: today's tasks, what unlocks next, points, ranks and milestones.
// Only finished tasks are stored. Everything else is worked out from the takes, so it can't drift.
import { $, esc, icon, dayStart, plural, toast } from './util.js';
import { Prefs } from './store.js';
import { S, settings, onChange, pathProgress, unitStatus, streak, takesOn, takesFor } from './state.js';
import { TRACKS, WARM, PROGRAM, LESSONS, COURSES, CORE, DAY_LESSONS, unitById, placeOf, talkById, lessonById } from './catalog.js';
import { lessonRead, lessonDone, courseDone, nextLesson } from './course.js';
import { takeScore, SOLID_SCORE } from './scoring.js';
import { linkFor } from './studio.js';

export const DAYS = PROGRAM.flatMap((w, i) => w.days.map((d, j) => ({ ...d, n: i * 5 + j + 1, week: i + 1, weekName: w.name, lesson: DAY_LESSONS[i * 5 + j] })));
export const FOCUS = { all: ['Complete speaker', 'A bit of everything, balanced across the week'], articulation: ['Clear articulation', 'Stop mumbling and finish every word'], accent: ['American accent', 'Sounds, rhythm and intonation'], speaking: ['Public speaking', 'Structure, delivery and confidence'] };
export const MINUTES = [10, 20, 30];

// ---------------------------------------------------------------- state
export function cleanProgram(p) { // also guards imported backups
  if (!p || typeof p !== 'object') return null;
  const days = {};
  for (const [n, d] of Object.entries(p.days || {})) if (DAYS[n - 1] && d && typeof d === 'object') {
    const t = {};
    for (const k of ['warm', 'art', 'speak', 'accent', 'line', 'talk']) if (typeof d.t?.[k]?.target === 'string') t[k] = { target: d.t[k].target, at: +d.t[k].at || 0 };
    days[+n] = { t, at: +d.at || null };
  }
  return { focus: FOCUS[p.focus] ? p.focus : 'all', minutes: MINUTES.includes(+p.minutes) ? +p.minutes : 20, startedAt: +p.startedAt || Date.now(), days, ahead: +p.ahead || null };
}
export const load = () => { settings.program = cleanProgram(Prefs.get('program', null)); };
const save = () => Prefs.set('program', settings.program);
export function startProgram(focus, minutes) { settings.program = cleanProgram({ ...settings.program, focus, minutes }); save(); }
export function restartProgram() { settings.program = cleanProgram({ focus: settings.program.focus, minutes: settings.program.minutes }); save(); }
export const dayDone = n => !!settings.program?.days[n]?.at;

// Which tasks a day has depends on the focus and the time you have.
export function tasksFor(n) {
  const day = DAYS[n - 1], P = settings.program, rec = P.days[n]?.t || {}, warm = WARM[(n - 1) % WARM.length], art = unitById(day.art), speak = unitById(day.speak), talk = talkById(day.talk);
  const open = pathProgress().levels.flatMap(l => l.units).filter(u => u.id !== 'art-warmup' && u.state !== 'solid');
  // Move on after three takes even if the unit isn't solid yet, and come back to it once the others have been tried.
  const acc = open.find(u => u.takes < 3) || open.sort((a, b) => a.takes - b.takes)[0] || unitById('am-intro');
  const drill = (key, label, u, min) => ({ key, label, title: u.title, min, href: `#/practice/drill/${u.id}`, match: t => t.targetId === 'drill:' + u.id });
  const middle = {
    art: drill('art', 'Articulation', art, 5), speak: drill('speak', 'Delivery', speak, 5),
    accent: { ...drill('accent', 'Accent', acc, 5), match: t => t.targetId.startsWith('drill:') && t.targetId !== 'drill:art-warmup' && placeOf(t.targetId.slice(6))?.track.id === 'accent' },
  };
  const ORDER = { articulation: ['art', 'speak', 'accent'], accent: ['accent', 'art', 'speak'], speaking: ['speak', 'art', 'accent'] }, all = ['art', 'speak', 'accent'];
  const order = ORDER[P.focus] || all.map((_, i) => all[(i + n - 1) % 3]);
  const picked = order.slice(0, P.minutes / 10);
  const lesson = lessonById(day.lesson);
  const list = [
    ...(P.minutes > 10 ? [{ key: 'learn', label: 'Learn', title: lesson.title, min: 3, href: `#/learn/${lesson.id}`, match: () => false, read: lessonRead(lesson.id) || dayDone(n) }] : []),
    { ...drill('warm', 'Warm up', warm, 3), match: t => WARM.some(w => t.targetId === 'drill:' + w.id) },
    ...all.filter(k => picked.includes(k)).map(k => middle[k]),
    ...(P.minutes === 30 ? [{ key: 'line', label: 'Shadow', title: 'Shadow one line from a video', min: 5, href: '#/library/videos', match: t => t.targetId.startsWith('c:') }] : []),
    { key: 'talk', label: day.challenge ? 'Challenge talk' : 'Talk', title: talk.title, min: Math.ceil(talk.secs[1] / 30) + 1, href: `#/talk/${talk.id}`, match: t => t.targetId === 'talk:' + talk.id && t.talk?.dur >= talk.secs[0] * 0.8, talk },
  ];
  return list.map(t => { const r = rec[t.key]; return { ...t, done: t.key === 'learn' ? t.read : !!r, href: (r && linkFor(r.target)) || t.href, title: r && t.key === 'accent' ? unitById(r.target.slice(6))?.title || t.title : t.title }; });
}
// Finishing a day unlocks the next one straight away. It only becomes "today" tomorrow, or when you choose to go on.
export function today() {
  const P = settings.program;
  if (!P) return null;
  const next = DAYS.find(d => !dayDone(d.n)), start = dayStart(Date.now());
  const last = [...DAYS].reverse().find(d => dayDone(d.n)), closed = !!last && P.days[last.n].at >= start && P.ahead !== next?.n && !Object.keys(P.days[next?.n]?.t || {}).length;
  const day = closed || !next ? last : next, tasks = tasksFor(day.n);
  return { day, next, closed, finished: !next, tasks, done: tasks.filter(t => t.done || dayDone(day.n)).length };
}
export function goAhead() { settings.program.ahead = DAYS.find(d => !dayDone(d.n))?.n || null; save(); }
export const doneCount = () => DAYS.filter(d => dayDone(d.n)).length;

// ---------------------------------------------------------------- points, ranks, milestones
export const RANKS = [[0, 'Starter'], [300, 'Clear'], [900, 'Steady'], [2000, 'Confident'], [3500, 'Compelling'], [5500, 'Keynote']];
const solidUnits = () => TRACKS.flatMap(t => t.order).filter(id => unitStatus(id).state === 'solid').length;
const lessonsDone = () => LESSONS.filter(l => lessonDone(l)).length;
export function points() {
  return S.takes.reduce((s, t) => s + (t.talk ? 20 : 10) + (takeScore(t) >= SOLID_SCORE ? 5 : 0), 0) + doneCount() * 50 + solidUnits() * 30 + lessonsDone() * 15;
}
export function rank(p = points()) {
  const i = RANKS.findLastIndex(r => p >= r[0]), next = RANKS[i + 1];
  return { points: p, name: RANKS[i][1], next: next?.[1], left: next ? next[0] - p : 0, part: next ? (p - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 };
}
export function milestones() {
  const talks = S.takes.filter(t => t.talk), days = doneCount(), run = Math.max(streak(), settings.bestStreak || 0);
  const clean = talks.some(t => t.talk.words && t.talk.fillers === 0 && t.talk.dur >= 45);
  return [
    ['take', 'First take', 'Record anything', S.takes.length, 1], ['talk', 'First talk', 'Give a talk of any length', talks.length, 1],
    ['day', 'Day one', 'Finish the first day of the plan', days, 1], ['week', 'First week', 'Finish 5 days of the plan', days, 5],
    ['target', 'Ten on target', `Score ${SOLID_SCORE} or more ten times`, S.takes.filter(t => takeScore(t) >= SOLID_SCORE).length, 10], ['clean', 'Clean minute', 'Talk for 45 seconds with no fillers counted', clean ? 1 : 0, 1],
    ['streak7', 'Seven days', 'Practise seven days running', run, 7], ['solid', 'Ten solid units', 'Make ten units solid', solidUnits(), 10],
    ['lessons', 'Good student', 'Finish ten lessons', lessonsDone(), 10], ['course', 'Whole course', `Finish all ${CORE.lessons.length} lessons of ${CORE.name}`, courseDone(), CORE.lessons.length], ['special', 'Specialist', 'Finish any other course', COURSES.slice(1).some(c => !nextLesson(c)) ? 1 : 0, 1],
    ['half', 'Halfway', 'Finish 15 days of the plan', days, 15], ['talks', 'Ten talks', 'Give ten talks', talks.length, 10],
    ['long', 'Three-minute speaker', 'Give a talk of two and a half minutes or more', talks.some(t => t.talk.dur >= 150) ? 1 : 0, 1], ['full', 'Thirty days', 'Finish the whole plan', days, 30],
  ].map(([id, title, how, value, target]) => ({ id, title, how, value: Math.min(value, target), target, got: value >= target || !!settings.earned?.[id] }));
}
function newlyEarned() {
  const fresh = milestones().filter(m => m.got && !settings.earned[m.id]);
  for (const m of fresh) settings.earned[m.id] = Date.now();
  if (fresh.length) Prefs.set('earned', settings.earned);
  return fresh;
}

// ---------------------------------------------------------------- when a take is saved
function onTake(take) {
  const run = streak();
  if (run > (settings.bestStreak || 0)) Prefs.set('bestStreak', settings.bestStreak = run);
  const P = settings.program, now = today();
  let hit = null, finished = false;
  if (P && !now.closed && !now.finished) {
    hit = now.tasks.find(t => !t.done && t.match(take));
    if (hit) {
      const rec = P.days[now.day.n] ||= { t: {}, at: null };
      rec.t[hit.key] = { target: take.targetId, at: take.createdAt };
      finished = closeDay(now.day.n);
      save();
    } else if (take.talk && now.tasks.some(t => t.key === 'talk' && !t.done && take.targetId === 'talk:' + t.talk.id)) toast(`Good start. Talk for at least ${Math.ceil(take.talk.secs[0] * 0.8)} seconds to finish the task.`);
  }
  announce(now, hit, finished);
}
// A day closes when its last task is done, whether that was a take or a lesson.
function closeDay(n) {
  const P = settings.program;
  if (!tasksFor(n).every(t => t.done)) return false;
  (P.days[n] ||= { t: {}, at: null }).at = Date.now();
  P.ahead = null;
  return true;
}
function onLesson(lesson) {
  const now = today(), hit = now && !now.closed && !now.finished ? now.tasks.find(t => t.key === 'learn' && now.day.lesson === lesson.id) : null, finished = !!hit && closeDay(now.day.n);
  if (finished) save();
  announce(now, hit, finished);
}
function announce(now, hit, finished) {
  const fresh = newlyEarned();
  if (finished) setTimeout(() => celebrate(now.day, fresh), 1400);
  else if (hit) { const list = tasksFor(now.day.n), next = list.find(t => !t.done); toast(`${hit.label} done. ${list.filter(t => t.done).length} of ${list.length} today.`, next && { label: `Next: ${next.label.toLowerCase()}`, run: () => { location.hash = next.href; } }); }
  else if (fresh.length) toast(`Milestone: ${fresh[0].title}.`, { label: 'See all', run: () => { location.hash = '#/progress'; } });
}
function celebrate(day, fresh) {
  if ($('dialog[open]')) return;
  const next = DAYS[day.n], r = rank(), run = streak(), d = $('#done'), took = takesOn(dayStart(Date.now())).length;
  d.innerHTML = `<form method="dialog" class="dlg finish"><span class="seal">${icon(next ? 'check' : 'star')}</span>
    <h2 id="done-h">${next ? `Day ${day.n} done` : 'You finished all 30 days'}</h2>
    <p>${next ? `Day ${next.n} is unlocked: ${esc(next.title)}.` : 'Play your first introduction next to your last one and hear the difference.'}</p>
    <dl><div><dt>Takes today</dt><dd>${took}</dd></div><div><dt>Streak</dt><dd>${plural(run, 'day')}</dd></div><div><dt>Rank</dt><dd>${r.name}</dd></div></dl>
    <div class="rankbar"><div class="bar good"><i style="width:${r.part * 100}%"></i></div><span class="small muted">${r.next ? `${r.left} points to ${r.next}` : `${r.points} points`}</span></div>
    ${fresh.length ? `<p class="got">${fresh.map(m => `<span class="tag good">${icon('star')}${esc(m.title)}</span>`).join(' ')}</p>` : ''}
    <div class="acts">${next ? `<button class="btn" value="on">Start day ${next.n} now</button><button class="btn primary" value="home">Done for today</button>` : '<button class="btn primary" value="progress">Hear then and now</button>'}</div></form>`;
  d.returnValue = '';
  d.showModal();
  d.addEventListener('close', () => {
    if (d.returnValue === 'on') goAhead();
    if (d.returnValue) { const to = d.returnValue === 'progress' ? '#/progress' : '#/home'; if (location.hash === to) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = to; }
  }, { once: true });
}
export function initProgram() {
  load();
  settings.earned = { ...Prefs.get('earned', {}) };
  settings.bestStreak = +Prefs.get('bestStreak', 0) || 0;
  newlyEarned(); // practice from before milestones existed counts, without a pop-up for each
  onChange((what, data) => { if (what === 'take') onTake(data); if (what === 'lesson') onLesson(data); if (what === 'all') { load(); newlyEarned(); } });
}
// "Then and now": the first and latest recording of the same introduction.
export const thenAndNow = () => { const l = takesFor('talk:intro').filter(t => t.blob); return l.length > 1 ? [l[0], l.at(-1)] : null; };
