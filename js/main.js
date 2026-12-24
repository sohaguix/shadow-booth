// Start-up, routing and the shell around every screen. A new screen is one file in views/ plus one line in VIEWS.
import { $, esc, icon, plural, toast } from './util.js';
import { Store } from './store.js';
import { loadCatalog, connectServer, allVideos, UNITS, TALKS, LESSONS, placeOf, lessonById, COURSES, TEACHERS, GREAT_TALKS, PHRASES, nameOf } from './catalog.js';
import { S, settings, loadState, onChange, myDrills, streak } from './state.js';
import { openStudio, closeStudio, initStudio } from './studio.js';
import { initDrillEditor } from './drill-editor.js';
import * as home from './views/home.js';
import { initProgram, today } from './program.js';
import * as plan from './views/plan.js';
import * as learn from './views/learn.js';
import * as skills from './views/skills.js';
import * as talk from './views/talk.js';
import * as speakers from './views/speakers.js';
import * as voices from './views/voices.js';
import * as guide from './views/guide.js';
import * as watch from './views/watch.js';
import * as more from './views/more.js';
import { TEMPLATES } from '../data/templates.js';
import { SKILLS, AREAS } from '../data/skills.js';
import { MOMENTS } from '../data/voices.js';
import { MOMENTS_REAL } from '../data/moments.js';
import { CAST } from '../data/cast.js';
import * as library from './views/library.js';
import * as progress from './views/progress.js';
import * as settingsView from './views/settings.js';

const VIEWS = { home, plan, learn, guide, watch, voices, speakers, skills, talk, library, more, progress, settings: settingsView };
const NAV = [['home', 'Today', 'home'], ['plan', 'Plan', 'plan'], ['learn', 'Courses', 'learn'], ['guide', 'Skills', 'star'], ['watch', 'Watch and copy', 'eye'], ['skills', 'Practise', 'mic'], ['voices', 'Voices', 'sound'], ['speakers', 'Speakers', 'people'], ['library', 'Library', 'library'], ['progress', 'Progress', 'chart'], ['settings', 'Settings', 'settings']];
const nav = k => NAV.find(n => n[0] === k), TABS = [nav('home'), nav('learn'), nav('skills'), ['watch', 'Watch', 'eye'], ['more', 'More', 'more']], HIDDEN = NAV.map(n => n[0]).filter(k => !['home', 'learn', 'skills', 'watch'].includes(k));
let current = null, booted = false;

function parse() {
  const [p, query] = location.hash.replace(/^#\/?/, '').split('?');
  const safe = s => { try { return decodeURIComponent(s); } catch { return ''; } };
  return { parts: p.split('/').filter(Boolean).map(safe), query: new URLSearchParams(query || '') };
}
function shell(active) {
  const link = now => ([k, l, i]) => `<a href="#/${k}" ${k === now ? 'aria-current="page"' : ''}>${icon(i)}${l}</a>`;
  $('#nav').innerHTML = NAV.map(link(active)).join('');
  $('#tabbar').innerHTML = TABS.map(link(HIDDEN.includes(active) ? 'more' : active)).join('');
  const s = streak(), t = today(), n = t?.done, of = t?.tasks.length;
  $('#goal').innerHTML = t ? `<div class="row-b"><b>Day ${t.day.n}</b><span class="muted num">${n} of ${of} tasks</span></div><div class="bar ${n === of ? 'good' : ''}"><i style="width:${(n / of) * 100}%"></i></div>` : '';
  $('#streak').textContent = s ? `${s}-day streak` : '';
}
async function route(keepScroll) {
  if (!booted) return;
  const { parts: [name = 'home', ...rest], query } = parse();
  VIEWS[current]?.leave?.();
  if (name === 'practice') {
    const ok = await openStudio(rest[0], rest.slice(1).join('/'), { from: query.get('from'), lesson: query.get('lesson'), t: Math.max(0, +query.get('t') || 0) });
    if (!ok) { toast('That practice item isn’t in this browser.'); location.replace('#/home'); return; }
    current = 'practice';
    $('#view').hidden = true;
    $('#studio').hidden = false;
    shell(lessonById(query.get('lesson')) ? 'learn' : /^sp:/.test(query.get('from')) ? 'speakers' : rest[0] === 'drill' && placeOf(rest[1]) ? 'skills' : rest[0] === 'word' ? 'progress' : /^vl-/.test(rest[1]) ? 'voices' : /^wu-/.test(rest[1]) ? 'home' : 'library');
  } else {
    closeStudio();
    current = VIEWS[name] ? name : 'home';
    $('#studio').hidden = true;
    const v = $('#view');
    v.hidden = false;
    v.onclick = null;
    VIEWS[current].render(v, rest, () => route(true), query);
    document.title = `${VIEWS[current].title} · Shadow Booth`;
    shell(current === 'talk' ? (/^l-/.test(rest[0]) || lessonById(query.get('lesson')) ? 'learn' : 'skills') : current);
  }
  if (!keepScroll) { window.scrollTo(0, 0); if (route.moved) $('#main').focus({ preventScroll: true }); route.moved = true; }
}

// ---------------------------------------------------------------- search everything
let hits = [], sel = 0;
function find(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), ok = s => words.every(w => s.toLowerCase().includes(w));
  const out = [
    ...COURSES.filter(c => ok(`${c.name} ${c.title} ${c.goal} course`)).map(c => [c.title, 'Course', `#/learn/course/${c.id}`]),
    ...SKILLS.filter(s => ok(`${s.name} ${s.what} ${AREAS.find(a => a.id === s.area).name} skill`)).map(s => [s.name, 'Skill', `#/guide/${s.id}`]),
    ...Object.entries(TEACHERS).filter(([, t]) => ok(`${t.name} ${t.learn} teacher speaker`)).map(([id, t]) => [t.name, 'Speaker', `#/speakers/${id}`]),
    ...LESSONS.filter(l => ok(`${l.title} ${l.key} ${l.module.name} ${l.course.name} lesson`)).map(l => [l.title, `Lesson, ${l.course.name}`, `#/learn/${l.id}`]),
    ...MOMENTS_REAL.filter(m => ok(`${m.name} ${m.watch} ${nameOf(allVideos().find(v => v.id === m.video))}`)).map(m => [m.name, 'Watch and copy', `#/watch/${m.id}`]),
    ...GREAT_TALKS.filter(t => ok(`${t.who} ${t.title} ${t.topic} talk`)).map(t => [`${t.who}: ${t.title}`, 'Great talk', `#/speakers/talk/${t.id}`]),
    ...MOMENTS.filter(m => ok(`${m.name} ${m.how} voice line`)).map((m, i) => [m.name, 'Voice line', `#/voices/${Object.keys(CAST)[i]}/${m.id}`]),
    ...Object.entries(CAST).filter(([, c]) => ok(`${c.name} ${c.accent} voice`)).map(([id, c]) => [c.name, 'Voice', `#/voices/${id}/hello`]),
    ...TEMPLATES.filter(t => ok(`${t.name} ${t.use} template`)).map(t => [t.name, 'Template', `#/library/templates/${t.id}`]),
    ...PHRASES.filter(p => ok(`${p.name} ${p.when} phrases`)).map(p => [p.name, 'Phrases', `#/library/phrases`]),
    ...UNITS.filter(u => ok(`${u.title} ${u.skill} ${u.search}`)).map(u => [u.title, placeOf(u.id).track.unit, `#/practice/drill/${u.id}`]),
    ...TALKS.filter(t => ok(`${t.title} ${t.prompt} talk`)).map(t => [t.title, 'Talk', `#/talk/${t.id}`]),
    ...myDrills().filter(d => ok(`${d.title} ${d.skill}`)).map(d => [d.title, 'My script', `#/practice/drill/${encodeURIComponent(d.id)}`]),
    ...NAV.filter(n => ok(n[1])).map(n => [n[1], 'Page', `#/${n[0]}`]),
    ...allVideos().filter(v => ok(v.title)).map(v => [v.title, nameOf(v) || 'Video', `#/practice/yt/${encodeURIComponent(v.id)}`]),
  ].map((h, i) => [h, words.length ? words.reduce((n, w) => n + (new RegExp(`(^|[^a-z])${w.replace(/[^a-z0-9]/g, '.')}s?($|[^a-z])`, 'i').test(h[0]) ? 0 : h[0].toLowerCase().includes(w) ? 1 : 2), 0) : 0, i])
    .sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(x => x[0]).slice(0, words.length ? 18 : 6); // titles with the exact word come first
  if (/^[a-z’' ]{2,30}$/i.test(q.trim())) out.push([`Practise the word “${q.trim().toLowerCase()}”`, 'Word', `#/practice/word/${encodeURIComponent(q.trim().toLowerCase())}`]);
  return out;
}
function drawHits() {
  sel = Math.min(sel, Math.max(0, hits.length - 1));
  $('#hits').innerHTML = hits.map(([t, k, h], i) => `<a class="hit" role="option" id="hit${i}" aria-selected="${i === sel}" href="${esc(h)}" tabindex="-1"><span>${esc(t)}</span><span>${esc(k)}</span></a>`).join('') || '<p class="empty">Nothing matches.</p>';
  $('#search-q').setAttribute('aria-activedescendant', hits.length ? 'hit' + sel : '');
  $('#hit' + sel)?.scrollIntoView({ block: 'nearest' });
}
function openSearch() { if (S.busy || $('dialog[open]')) return; $('#search-q').value = ''; sel = 0; hits = find(''); drawHits(); $('#search').showModal(); }
function initSearch() {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform), d = $('#search');
  $('#open-search').innerHTML = `${icon('search')}<span>Search lessons, skills and videos</span><kbd>${mac ? '⌘' : 'Ctrl '}K</kbd>`;
  $('#open-search').onclick = openSearch;
  $('#search-q').oninput = e => { hits = find(e.target.value); sel = 0; drawHits(); };
  d.onclick = e => { if (e.target === d || e.target.closest('.hit')) d.close(); };
  d.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); drawHits(); }
    if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); d.close(); location.hash = hits[sel][2]; }
  };
  addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } });
}

async function boot() {
  settingsView.applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', settingsView.applyTheme);
  try { await loadCatalog(); } catch { $('#view').innerHTML = '<div class="empty"><h1>The practice content didn’t load</h1><p>Check your connection, then reload the page.</p></div>'; return; }
  await loadState();
  initStudio();
  initProgram();
  initDrillEditor(() => route(true));
  initSearch();
  booted = true;
  onChange(() => shell($('#nav [aria-current]')?.hash.slice(2) || 'home'));
  addEventListener('hashchange', () => route());
  addEventListener('keydown', e => { if (current === 'talk' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && !$('dialog[open]') && !e.target.closest('input, textarea, select')) talk.keydown(e); });
  let w = innerWidth;
  addEventListener('resize', () => { if (current === 'progress' && Math.abs(innerWidth - w) > 40) { w = innerWidth; route(true); } });
  await route();
  if (!Store.persistent) toast('This browser is blocking storage, so takes won’t be kept after you close the tab.');
  if (S.takes.length) navigator.storage?.persist?.(); // ask the browser not to clear recordings when space is low
  connectServer(() => { if (current === 'library' && !document.activeElement?.closest('#view')) route(true); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
