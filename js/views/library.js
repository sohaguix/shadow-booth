// Videos, drills and your own files.
import { $, esc, icon, fmtLength, fmtDay, plural, toast, uid, confirmBox } from '../util.js';
import { allVideos, addVideo, getVideo, SPEAKER } from '../catalog.js';
import { S, myDrills, clipsOf, takesFor, putItem, removeItem, removeTakes } from '../state.js';
import { Store } from '../store.js';
import { takeScore, grade } from '../scoring.js';
import { openDrillEditor } from '../drill-editor.js';

export const title = 'Library';
const PAGE = 25, TABS = [['videos', 'Videos'], ['drills', 'My scripts'], ['files', 'Your files']];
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
  const list = allVideos().filter(v => (who === 'all' || (who === 'mine' ? v.mine : v.speaker === who)) && words.every(w => `${v.title} ${v.topics.join(' ')}`.toLowerCase().includes(w)))
    .sort((a, b) => (b.mine === true) - (a.mine === true) || (b.lines > 0) - (a.lines > 0) || (a.speaker || 'z').localeCompare(b.speaker || 'z') || (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));
  if (!list.length) return `<div class="empty"><p>${who === 'mine' && !q ? 'Paste a YouTube link above to add your first video.' : `No videos match${q ? ` “${esc(q)}”` : ''}.`}</p></div>`;
  return list.slice(0, shown).map(v => { const saved = clipsOf('yt', v.id).length; return `<a class="row" href="#/practice/yt/${encodeURIComponent(v.id)}">${icon('play')}<span><span class="t">${esc(v.title)}</span><span class="s">${esc([SPEAKER[v.speaker] || v.author, fmtLength(v.duration), saved && plural(saved, 'line') + ' practised'].filter(Boolean).join(', '))}</span></span><span class="small muted hide-m">${v.lines ? `${v.lines} lines` : 'Mark lines yourself'}</span></a>`; }).join('')
    + (list.length > shown ? `<div class="more"><button class="btn" data-act="more">Show ${Math.min(PAGE, list.length - shown)} more of ${list.length}</button></div>` : '');
}
const drillRows = list => `<div class="rows">${list.map(d => { const t = takesFor('drill:' + d.id), best = t.length ? Math.max(...t.map(takeScore)) : null; return `<a class="row" href="#/practice/drill/${encodeURIComponent(d.id)}">${icon(d.audio ? 'play' : 'mic')}<span><span class="t">${esc(d.title)}</span><span class="s">${esc(d.skill)}${d.audio ? ', with a model voice' : ''}</span></span>${best != null ? `<span class="tag ${grade(best)}">${best}</span>` : '<span></span>'}</a>`; }).join('')}</div>`;

export function render(el, [tab = 'videos'], rerender) {
  if (!TABS.some(t => t[0] === tab)) tab = 'videos';
  const mine = myDrills();
  el.innerHTML = `<header class="page-head"><div><h1>Library</h1></div><nav class="seg" aria-label="Library">${TABS.map(([k, l]) => `<a href="#/library/${k}" ${k === tab ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav></header>` + (tab === 'videos' ? `
    <form class="filters" id="add"><input class="input" id="link" style="width:min(460px,100%)" placeholder="Paste a YouTube link to practise from it" aria-label="YouTube link" inputmode="url" autocomplete="off"><button class="btn">${icon('plus')}Add video</button></form>
    <div class="filters"><input class="input" id="q" type="search" placeholder="Filter by title or sound" aria-label="Filter videos" value="${esc(q)}"><select id="who" aria-label="Speaker">${[['all', 'All speakers'], ['american', SPEAKER.american], ['vinh', SPEAKER.vinh], ['mine', 'Added by me']].map(([v, l]) => `<option value="${v}" ${v === who ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="rows" id="list">${videoRows()}</div>` : tab === 'drills' ? `
    <div class="section-h" style="margin-bottom:12px"><p class="muted">Scripts you say often, such as your introduction or the first line of a talk.</p><button class="btn primary" data-act="new">${icon('plus')}New script</button></div>
    ${mine.length ? drillRows(mine) : '<div class="rows"><div class="empty"><p>No scripts yet. Add one and practise it line by line.</p></div></div>'}` : `
    <div class="drop" id="drop">${icon('file')}<div><b>Add a sound or video file</b><p class="small muted">MP3, M4A, WAV or MP4. It stays in this browser, and you can compare your melody with it.</p></div><label class="btn file-btn">Choose file<input class="sr" id="file" type="file" accept="audio/*,video/*"></label></div>
    ${S.files.length ? `<div class="rows">${[...S.files].reverse().map(f => `<div class="row">${icon('file')}<a href="#/practice/file/${encodeURIComponent(f.id)}" style="color:inherit;text-decoration:none"><span class="t">${esc(f.name)}</span><span class="s">${(f.size / 1048576).toFixed(1)} MB, added ${fmtDay(f.createdAt)}</span></a><button class="btn quiet icon" data-file="${esc(f.id)}" aria-label="Delete ${esc(f.name)}">${icon('trash')}</button></div>`).join('')}</div>` : ''}`);

  el.onclick = async e => {
    const a = e.target.closest('[data-act]')?.dataset.act, f = e.target.closest('[data-file]')?.dataset.file;
    if (a === 'more') { shown += PAGE; $('#list').innerHTML = videoRows(); }
    if (a === 'new') openDrillEditor();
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
