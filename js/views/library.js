// Videos, templates, phrases, your scripts and your own files.
import { $, $$, esc, icon, fmtLength, fmtDay, plural, toast, uid, confirmBox } from '../util.js';
import { allVideos, addVideo, getVideo, nameOf, TEACHERS, PHRASES, lessonById } from '../catalog.js';
import { TEMPLATES } from '../../data/templates.js';
import { photo } from '../pictures.js';
import { TEMPLATE_PICS } from '../../data/pictures.js';
import { paper, thumb } from '../cards.js';
import { renderScript } from '../script.js';
import { canSpeak, hear, hush } from '../hear.js';
import { S, myDrills, clipsOf, takesFor, putItem, removeItem, removeTakes } from '../state.js';
import { Store } from '../store.js';
import { takeScore, grade } from '../scoring.js';
import { openDrillEditor, saveScript } from '../drill-editor.js';

export let title = 'Library';
export const leave = () => hush();
const PAGE = 25, TABS = [['videos', 'Videos'], ['templates', 'Templates'], ['phrases', 'Phrases'], ['drills', 'My scripts'], ['files', 'Your files']];
let q = '', who = 'all', shown = PAGE;

function parseLink(s) {
  s = s.trim();
  if (/^[\w-]{11}$/.test(s)) return { id: s, t: 0 };
  try {
    const u = new URL(s), host = u.hostname.replace(/^(www|m|music)\./, '');
    const id = host === 'youtu.be' ? u.pathname.slice(1, 12) : host === 'youtube.com' ? u.searchParams.get('v') || (u.pathname.match(/\/(?:shorts|embed|live|v)\/([\w-]{11})/) || [])[1] : null;
    if (!/^[\w-]{11}$/.test(id || '')) return null;
    const m = (u.searchParams.get('t') || u.searchParams.get('start') || '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    return { id, t: m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0 };
  } catch { return null; }
}
async function addLink(raw) {
  const p = parseLink(raw);
  if (!p) { toast('That isn’t a YouTube link. Copy the address of a video and paste it here.'); return; }
  if (!getVideo(p.id)) {
    const it = { id: 'v:' + p.id, kind: 'video', videoId: p.id, title: 'YouTube video', author: '', createdAt: Date.now() };
    await putItem(it);
    addVideo({ id: p.id, title: it.title, mine: true, itemId: it.id });
  }
  location.hash = `#/practice/yt/${p.id}${p.t ? `?t=${p.t}` : ''}`;
}
async function addFile(f) {
  if (!f) return;
  if (!/^(audio|video)\//.test(f.type) && !/\.(mp3|m4a|wav|aac|ogg|oga|flac|mp4|mov|webm|m4v)$/i.test(f.name)) { toast('Choose a sound or video file, such as MP3, M4A, WAV or MP4.'); return; }
  const rec = { id: 'f:' + uid(), name: f.name, type: f.type || 'audio/*', size: f.size, blob: f, createdAt: Date.now() };
  try { await Store.put('files', rec); } catch { toast('There isn’t enough browser storage for that file. Try a shorter clip.'); return; }
  S.files.push(rec);
  location.hash = `#/practice/file/${encodeURIComponent(rec.id)}`;
}
function videoRows() {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = allVideos().filter(v => (who === 'all' || (who === 'mine' ? v.mine : v.speaker === who)) && words.every(w => `${v.title} ${nameOf(v)} ${v.topics.join(' ')}`.toLowerCase().includes(w)))
    .sort((a, b) => (b.mine === true) - (a.mine === true) || (b.lines > 0) - (a.lines > 0) || (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));
  if (!list.length) return `<div class="empty"><p>${who === 'mine' && !q ? 'Paste a YouTube link above to add your first video.' : `No videos match${q ? ` “${esc(q)}”` : ''}.`}</p></div>`;
  return list.slice(0, shown).map(v => { const saved = clipsOf('yt', v.id).length; return `<a class="row v-row" href="#/practice/yt/${encodeURIComponent(v.id)}">${thumb(v.id)}<span><span class="t">${esc(v.title)}</span><span class="s">${esc([nameOf(v), fmtLength(v.duration), saved && plural(saved, 'line') + ' practised'].filter(Boolean).join(', '))}</span></span><span class="small muted hide-m">${v.lines ? `${v.lines} lines` : 'Mark lines yourself'}</span></a>`; }).join('')
    + (list.length > shown ? `<div class="more"><button class="btn" data-act="more">Show ${Math.min(PAGE, list.length - shown)} more of ${list.length}</button></div>` : '');
}
const drillRows = list => `<div class="rows">${list.map(d => { const t = takesFor('drill:' + d.id), best = t.length ? Math.max(...t.map(takeScore)) : null; return `<a class="row" href="#/practice/drill/${encodeURIComponent(d.id)}">${icon(d.audio ? 'play' : 'mic')}<span><span class="t">${esc(d.title)}</span><span class="s">${esc(d.skill)}${d.audio ? ', with a model voice' : ''}</span></span>${best != null ? `<span class="tag ${grade(best)}">${best}</span>` : '<span></span>'}</a>`; }).join('')}</div>`;

// ---------------------------------------------------------------- templates and phrases
const fill = (t, v) => t.lines.map(l => l.replace(/\{(\w+)\}/g, (_, k) => v[k]).replace(/([.?!])([.?])/g, '$1').replace(/^([a-z])/, c => c.toUpperCase()));
const templates = () => `<div class="grid-c">${TEMPLATES.map((t, i) => `<a class="course" href="#/library/templates/${t.id}">${photo(TEMPLATE_PICS[i % TEMPLATE_PICS.length])}<span class="c-body"><span class="t">${esc(t.name)}</span><span class="s">${esc(t.use)}</span></span></a>`).join('')}</div>`;
function template(el, t) {
  title = t.name;
  const box = ([k, label, eg]) => `<div class="field"><label for="f-${k}">${esc(label)}</label><textarea id="f-${k}" name="${k}" rows="${eg.length > 44 ? 2 : 1}" maxlength="220" placeholder="${esc(eg)}"></textarea></div>`;
  el.innerHTML = `<header class="page-head"><div><a class="back" href="#/library/templates">${icon('left')}Templates</a><h1>${esc(t.name)}</h1><p>${esc(t.use)}. Fill in the parts, then practise the script line by line.</p></div></header>
    <form class="two even" id="tpl"><div class="fields">${t.fields.map(box).join('')}</div>
      <div class="sheet" style="${paper(t.who)}"><h2>Your script</h2><div class="script" id="tpl-out"></div><p class="small">${esc(t.cue)}</p><div class="acts"><button class="btn primary big">${icon('mic')}Save and practise</button>${lessonById(t.lesson) ? `<a class="btn big" href="#/learn/${t.lesson}">${icon('learn')}Lesson</a>` : ''}</div></div></form>`;
  const values = () => Object.fromEntries(t.fields.map(([k, , eg]) => [k, $('#f-' + k).value.trim().replace(/[\s.]+$/, '').replace(/\s+/g, ' ') || eg]));
  const draw = () => { const v = values(); $('#tpl-out').innerHTML = fill(t, v).map(l => `<p>${renderScript(l)}</p>`).join(''); };
  $('#tpl').oninput = draw;
  $('#tpl').onsubmit = e => { e.preventDefault(); saveScript({ title: t.name, lines: fill(t, values()), cue: t.cue }); };
  draw();
}
const phrases = () => `<div class="phrases">${PHRASES.map(p => `<section aria-labelledby="ph-${p.id}"><div><h2 id="ph-${p.id}">${esc(p.name)}</h2><p class="muted">${esc(p.when)}</p><p class="small">${esc(p.cue)}</p><div class="acts"><a class="btn" href="#/practice/drill/ph-${p.id}">${icon('mic')}Practise</a>${canSpeak() ? `<button class="btn" type="button" data-say="${p.id}" aria-pressed="false">${icon('sound')}Hear</button>` : ''}</div></div><ul class="script">${p.lines.map(l => `<li>${renderScript(l)}</li>`).join('')}</ul></section>`).join('')}</div>`;
async function sayPhrases(b) {
  const on = b.getAttribute('aria-pressed') === 'true';
  hush(); $$('[data-say]').forEach(x => { x.setAttribute('aria-pressed', 'false'); });
  if (on) return;
  b.setAttribute('aria-pressed', 'true');
  if (!(await hear('pause', PHRASES.find(p => p.id === b.dataset.say).lines.join(' || '), true))) toast('This browser couldn’t read it aloud.');
  b.setAttribute('aria-pressed', 'false');
}

export function render(el, [tab = 'videos', id], rerender) {
  if (!TABS.some(t => t[0] === tab)) tab = 'videos';
  const tpl = tab === 'templates' && TEMPLATES.find(t => t.id === id);
  if (tpl) { template(el, tpl); return; }
  title = 'Library';
  const mine = myDrills();
  el.innerHTML = `<header class="page-head"><div><h1>Library</h1></div><nav class="seg scroll" aria-label="Library">${TABS.map(([k, l]) => `<a href="#/library/${k}" ${k === tab ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav></header>` + (tab === 'videos' ? `
    <form class="filters" id="add"><input class="input" id="link" style="width:min(460px,100%)" placeholder="Paste a YouTube link to practise from it" aria-label="YouTube link" inputmode="url" autocomplete="off"><button class="btn">${icon('plus')}Add video</button></form>
    <div class="filters"><input class="input" id="q" type="search" placeholder="Filter by title or sound" aria-label="Filter videos" value="${esc(q)}"><select id="who" aria-label="Speaker">${[['all', 'All speakers'], ...Object.entries(TEACHERS).map(([k, t]) => [k, t.name]), ['talks', 'Great talks'], ['mine', 'Added by me']].map(([v, l]) => `<option value="${v}" ${v === who ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="rows" id="list">${videoRows()}</div>` : tab === 'templates' ? templates() : tab === 'phrases' ? phrases() : tab === 'drills' ? `
    <div class="section-h" style="margin-bottom:12px"><p class="muted">Scripts you say often, such as your introduction or the first line of a talk.</p><div class="acts"><a class="btn" href="#/library/templates">${icon('form')}Use a template</a><button class="btn primary" data-act="new">${icon('plus')}New script</button></div></div>
    ${mine.length ? drillRows(mine) : '<div class="rows"><div class="empty"><p>No scripts yet. Add one and practise it line by line.</p></div></div>'}` : `
    <div class="drop" id="drop">${icon('file')}<div><b>Add a sound or video file</b><p class="small muted">MP3, M4A, WAV or MP4. It stays in this browser, and you can compare your melody with it.</p></div><label class="btn file-btn">Choose file<input class="sr" id="file" type="file" accept="audio/*,video/*"></label></div>
    ${S.files.length ? `<div class="rows">${[...S.files].reverse().map(f => `<div class="row">${icon('file')}<a href="#/practice/file/${encodeURIComponent(f.id)}" style="color:inherit;text-decoration:none"><span class="t">${esc(f.name)}</span><span class="s">${(f.size / 1048576).toFixed(1)} MB, added ${fmtDay(f.createdAt)}</span></a><button class="btn quiet icon" data-file="${esc(f.id)}" aria-label="Delete ${esc(f.name)}">${icon('trash')}</button></div>`).join('')}</div>` : ''}`);

  el.onclick = async e => {
    const a = e.target.closest('[data-act]')?.dataset.act, f = e.target.closest('[data-file]')?.dataset.file;
    if (a === 'more') { shown += PAGE; $('#list').innerHTML = videoRows(); }
    if (a === 'new') openDrillEditor();
    const say = e.target.closest('[data-say]');
    if (say) sayPhrases(say);
    if (f && await confirmBox({ title: 'Delete this file?', body: 'The file, its saved lines and their recordings will be deleted. This can’t be undone.', yes: 'Delete' })) {
      for (const c of clipsOf('file', f)) { await removeTakes(takesFor(c.id).map(t => t.id)); await removeItem(c.id); }
      S.files = S.files.filter(x => x.id !== f);
      await Store.del('files', f);
      rerender();
    }
  };
  if (tab === 'videos') {
    $('#add').onsubmit = e => { e.preventDefault(); addLink($('#link').value); };
    const refresh = () => { q = $('#q').value; who = $('#who').value; shown = PAGE; $('#list').innerHTML = videoRows(); };
    $('#q').oninput = $('#who').onchange = refresh;
  }
  if (tab === 'files') {
    $('#file').onchange = e => addFile(e.target.files[0]);
    const d = $('#drop');
    d.ondragover = e => { e.preventDefault(); d.classList.add('over'); };
    d.ondragleave = () => d.classList.remove('over');
    d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); addFile(e.dataTransfer.files[0]); };
  }
}
