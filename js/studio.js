// The practice screen: hear a line, say it, see how close it was. Works for units, drills, videos and files.
import { $, $$, esc, icon, clamp, uid, plural, fmtTime, parseTime, fmtAgo, fmtLength, toast, confirmBox, cssVar, sizeCanvas, tickStep, cancelled } from './util.js';
import { plainText, countWords, wordsOf, renderScript } from './script.js';
import { SR as RATE, HOP_S, analyzeSamples, melodyMatch, tuneGap, samplesOf } from './analysis.js';
import { Player, onTitle, showYouTube, showFile, showDrillAudio, hidePlayer, drillSamples, fileSamples, newToken, stopAll, wait, playSegment, playBlob } from './player.js';
import { openMic, record } from './recorder.js';
import { startSpeech, speechSupported, compareWords, canCheck, SPEECH_ERRORS } from './speech.js';
import { scoreParts, totalScore, takeScore, takeParts, grade, GRADE_WORD, SOLID_TAKES, SOLID_SCORE } from './scoring.js';
import { catalog, getVideo, getLines, findClips, hasClip, lessonsFor, unitById, placeOf, talkById, lessonById, lessonForUnit, DRILL_VOICE, SPEAKER, SHORT, nameOf, shortOf, greatTalk, TEACHERS } from './catalog.js';
import { S, settings, setSetting, changed, findDrill, clipsOf, takesFor, unitStatus, removeTakes, restoreTakes, removeItem, putItem } from './state.js';
import { Store } from './store.js';
import { openDrillEditor } from './drill-editor.js';
import { perform } from './demo.js';
import { CAST } from '../data/cast.js';

let actor = null; // shows the voice line's words and melody
let lessonHere = false; // opened from a lesson, so the way back is already on screen
let st = null; // what the screen is showing: { target, lines, lineState, wordAt, clip }
let playing = false, rec = null, speech = null, round = 'idle', early = false, loop = false, zoom = true, drag = null, wave = null;

const T = () => S.target;
const keyOf = t => (t.type === 'drill' ? 'drill:' + t.drill.id : t.clipId);
const textOf = t => (t.type !== 'drill' ? t.text || '' : t.focus != null ? t.drill.lines[t.focus] : t.drill.lines.join('\n'));
const hasModel = t => t.type !== 'drill' || !!t.drill.audio;
const modelName = t => (t.type === 'yt' ? shortOf(getVideo(t.videoId)) : 'The model');
export const wordDrill = w => ({ id: 'w:' + w, title: `“${w}”`, lines: [`${w} | ${w} | ${w}`], words: [w], cue: 'Say the word three times, with a short stop between.', word: true });
export const titleOf = t => (t.type === 'drill' ? t.drill.title : t.type === 'yt' ? getVideo(t.videoId)?.title || 'YouTube video' : S.files.find(f => f.id === t.fileId)?.name || 'Your file');
export function linkFor(targetId) {
  if (targetId?.startsWith('talk:')) { const id = targetId.slice(5); return id === 'quick' || talkById(id) ? `#/talk/${id}` : null; }
  if (targetId?.startsWith('drill:w:')) return `#/practice/word/${encodeURIComponent(targetId.slice(8))}`;
  if (targetId?.startsWith('drill:')) return findDrill(targetId.slice(6)) ? `#/practice/drill/${encodeURIComponent(targetId.slice(6))}` : null;
  return S.items.some(i => i.id === targetId) ? `#/practice/clip/${encodeURIComponent(targetId)}` : null;
}

// ---------------------------------------------------------------- opening
export function closeStudio() {
  if (!S.target) return;
  cancelRound();
  stopAll();
  setPlaying(false);
  S.target = S.review = null;
  actor?.leave(); actor = null; $('#actor').hidden = true; $('#actor').innerHTML = '';
}
export async function openStudio(kind, id, opts = {}) {
  closeStudio();
  let t = null, back = ['#/home', 'Today'];
  if (kind === 'drill' || kind === 'word') {
    const d = kind === 'word' ? wordDrill(id.toLowerCase().slice(0, 40)) : findDrill(id);
    if (!d) return false;
    t = { type: 'drill', drill: d, focus: null, start: 0, end: 0 };
    back = kind === 'word' ? ['#/progress', 'Progress'] : placeOf(id) ? [`#/skills/${placeOf(id).track.id}`, placeOf(id).track.name] : /^wu-/.test(id) ? ['#/home', 'Today'] : d.moment ? [`#/voices/${d.who}/${d.moment}`, 'Voices'] : /^ph-/.test(id) ? ['#/library/phrases', 'Phrases'] : ['#/library/drills', 'My scripts'];
  } else if (kind === 'clip') {
    const c = S.items.find(i => i.id === id && i.kind === 'clip');
    if (!c || (c.source === 'file' && !S.files.some(f => f.id === c.fileId))) return false;
    t = { type: c.source, videoId: c.videoId, fileId: c.fileId, clipId: c.id, start: c.start, end: c.end, text: c.text || '' };
  } else if (kind === 'yt' && /^[\w-]{11}$/.test(id)) {
    t = { type: 'yt', videoId: id, clipId: null, start: opts.t || 0, end: (opts.t || 0) + 8, text: '', fresh: !opts.t };
  } else if (kind === 'file' && S.files.some(f => f.id === id)) {
    t = { type: 'file', fileId: id, clipId: null, start: 0, end: 8, text: '' };
  }
  if (!t) return false;
  lessonHere = !!lessonById(opts.lesson);
  if (t.type !== 'drill') back = t.type === 'yt' ? ['#/library/videos', 'Videos'] : ['#/library/files', 'Your files'];
  const sp = /^sp:(\w+)$/.exec(opts.from || '')?.[1];
  if (sp) back = TEACHERS[sp] ? [`#/speakers/${sp}`, TEACHERS[sp].name] : ['#/speakers/talks', 'Great talks'];
  if (opts.from && findDrill(opts.from)) back = [`#/practice/drill/${encodeURIComponent(opts.from)}`, findDrill(opts.from).title];
  if (lessonById(opts.lesson)) back = [`#/learn/${opts.lesson}`, lessonById(opts.lesson).title];
  S.target = t;
  st = { lines: [], lineState: null, wordAt: {}, editing: false };
  wave = null;
  $('#st-back').href = back[0];
  $('#st-back').innerHTML = icon('left') + esc(back[1]);
  $('#tune').open = false;

  if (t.type === 'drill') {
    const d = t.drill;
    if (d.audio) showDrillAudio(d).catch(() => toast('The model recording didn’t load, so read this one on your own.')); else hidePlayer();
    if (d.moment) { $('#actor').hidden = false; actor = perform($('#actor'), d.id, { clock: () => ({ t: Player.kind === 'drill' ? Player.el.currentTime : 0, on: Player.kind === 'drill' && !Player.el.paused }) }); actor.ready.catch(() => {}); Player.el.addEventListener('play', actor.wake); }
    if (d.words?.length === 1) $('#words-h').textContent = 'Hear it'; else $('#words-h').textContent = 'Hear these words';
  } else if (t.type === 'yt') {
    showYouTube(t.videoId, t.start);
    loadLines();
  } else {
    const f = S.files.find(x => x.id === t.fileId);
    showFile(f);
    fileSamples(f).then(x => { if (T() === t) { wave = x; drawTimeline(true); } }).catch(() => toast('This file’s sound couldn’t be read, so there is no melody comparison.'));
  }
  renderAll();
  setRound('idle');
  const last = lastTake();
  if (last) openReview(last); else renderReview();
  return true;
}
const lastTake = () => { const k = keyOf(T()); return k ? takesFor(k).at(-1) : null; };
function renderAll() { renderHead(); renderListen(); renderSay(); renderLines(); renderTakes(); renderAsk(); }

function renderHead() {
  const t = T(), unit = t.type === 'drill' && unitById(t.drill.id);
  $('#st-title').textContent = t.type === 'drill' && t.drill.word ? `The word ${t.drill.title}` : titleOf(t);
  document.title = `${titleOf(t)} · Shadow Booth`;
  let meta = '', acts = '';
  if (unit) {
    const s = unitStatus(unit.id), { track, level: L } = placeOf(unit.id), order = track.order, i = order.indexOf(unit.id);
    meta = `Level ${L.n}, unit ${L.units.indexOf(unit.id) + 1} of ${L.units.length}. ${s.state === 'solid' ? 'Solid.' : `${s.good} of ${SOLID_TAKES} takes at ${SOLID_SCORE} or more.`}`;
    const go = (id, name, ic) => (id ? `<a class="btn icon" href="#/practice/drill/${id}" aria-label="${name}: ${esc(unitById(id).title)}">${icon(ic)}</a>` : '');
    const lesson = !lessonHere && lessonForUnit(unit.id);
    acts = (lesson ? `<a class="btn" href="#/learn/${lesson.id}">${icon('learn')}Lesson</a>` : '') + go(order[i - 1], 'Previous unit', 'left') + go(order[i + 1], 'Next unit', 'right');
  } else if (t.type === 'drill') {
    meta = t.drill.word ? '' : `${plural(countWords(t.drill.lines.join(' ')), 'word')}${t.drill.audio ? `. ${t.drill.who ? `Said by ${CAST[t.drill.who].name}, ${CAST[t.drill.who].accent} accent` : `Model voice: ${DRILL_VOICE}`}` : ''}`;
    if (t.drill.kind === 'drill') acts = `<button class="btn" data-act="edit-drill">${icon('edit')}Edit</button><button class="btn" data-act="del-drill">${icon('trash')}Delete</button>`;
  } else if (t.type === 'yt') {
    const v = getVideo(t.videoId);
    meta = [nameOf(v), fmtLength(v?.duration)].filter(Boolean).join(', ');
    acts = `<a class="btn" href="https://www.youtube.com/watch?v=${encodeURIComponent(t.videoId)}" target="_blank" rel="noopener">${icon('external')}YouTube</a>`;
  }
  if (t.clipId) acts += `<button class="btn" data-act="del-clip">${icon('trash')}Delete saved line</button>`;
  $('#st-meta').textContent = meta;
  $('#st-actions').innerHTML = acts;
}

// ---------------------------------------------------------------- listen
function renderListen() {
  const t = T(), d = t.type === 'drill' ? t.drill : null;
  const cue = d?.cue || (t.type === 'yt' && greatTalk(t.videoId)?.study.join(' ')) || '';
  $('#cue').hidden = !cue;
  $('#cue').textContent = cue;
  $('#words').hidden = !d?.words?.length;
  if (d?.words?.length) renderWords();
  $('#transport').hidden = !hasModel(t);
  $('#lines-wrap').hidden = $('#prev-line').hidden = $('#next-line').hidden = t.type !== 'yt';
  $('#tune').hidden = !!d;
  const L = d?.search ? lessonsFor(d.search) : [];
  $('#lessons').hidden = !L.length;
  $('#lesson-list').innerHTML = L.map(v => `<a class="row" href="#/practice/yt/${v.id}?from=${encodeURIComponent(d.id)}">${icon('play')}<span><span class="t">${esc(v.title)}</span><span class="s">${esc([nameOf(v), fmtLength(v.duration), v.lines ? `${v.lines} lines` : ''].filter(Boolean).join(', '))}</span></span>${icon('right')}</a>`).join('');
  syncControls();
}
function renderWords() {
  const d = T().drill, sp = settings.speaker;
  $('#word-list').innerHTML = d.words.map(w => `<button class="btn" type="button" data-word="${esc(w)}" aria-pressed="${st.clip?.word === w}">${icon('play')}${esc(w)}</button>`).join('');
  const c = st.clip, any = catalog.server || d.words.some(w => hasClip(w, sp));
  $('#word-note').innerHTML = c ? `${SHORT[sp]}: “${renderScript(c.text)}” <span>Clip ${c.at + 1} of ${c.of}.${c.of > 1 ? ' Tap again for another.' : ''}</span>`
    : any ? `Tap a word to hear ${SPEAKER[sp]} say it in a real video.${sp === 'vinh' ? ' Vinh is Australian, so copy his energy, not his vowels.' : ''}`
    : `No clip of ${d.words.length > 1 ? 'these words' : 'this word'} yet.`;
}
async function playWord(w) {
  if (S.busy) return;
  const t = T(), hits = await findClips(w, settings.speaker);
  if (T() !== t) return;
  if (!hits.length) { toast(`There’s no clip of ${SHORT[settings.speaker]} saying “${w}” yet.`); return; }
  const k = settings.speaker + w, at = st.wordAt[k] = ((st.wordAt[k] ?? -1) + 1) % hits.length, h = hits[at];
  stopAll();
  const my = newToken();
  st.clip = { word: w, text: h.text, at, of: hits.length };
  renderWords();
  try { if (await showYouTube(h.videoId, h.start)) await playSegment(h.start, h.end, settings.speed, my); } catch (e) { if (!e.cancelled) toast(hits.length > 1 ? 'This clip didn’t start. Tap the word again for another one.' : e.message); }
}
function syncControls() {
  const t = T();
  if (!t) return;
  $$('#speed button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.speed === settings.speed)));
  $$('#mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === settings.mode)));
  $$('#speaker button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.speaker === settings.speaker)));
  $('#mode').hidden = !hasModel(t);
  $('#loop').setAttribute('aria-pressed', String(loop));
  $('#zoom').textContent = zoom ? 'Show the whole video' : 'Zoom to the line';
  const off = round !== 'idle';
  for (const id of ['#play-line', '#prev-line', '#next-line']) $(id).disabled = off;
  $('#keys').innerHTML = `<kbd>R</kbd> record${hasModel(t) ? ' <kbd>Space</kbd> play' : ''}${t.type === 'yt' ? ' <kbd>N</kbd> next line' : ''}`;
}
function setPlaying(on, label) {
  playing = on;
  $('#play-line').innerHTML = on ? icon('stop') + (label || 'Stop') : icon('play') + (T()?.type === 'drill' ? 'Play the model' : 'Play line');
}
async function drillEnd(t) {
  if (t.type !== 'drill' || t.end) return;
  for (let i = 0; i < 100 && !(Player.kind === 'drill' && Player.duration()); i++) await new Promise(r => setTimeout(r, 50));
  t.end = Player.duration();
  if (!t.end) throw new Error('The model recording didn’t load. Open the drill again.');
}
async function playLine() {
  if (S.busy) return;
  if (playing) { stopAll(); setPlaying(false); return; }
  const t = T();
  if (!hasModel(t)) return;
  stopAll();
  const my = newToken();
  setPlaying(true);
  try {
    await drillEnd(t);
    do {
      setPlaying(true);
      await playSegment(t.start, t.end, settings.speed, my);
      if (!loop) break;
      setPlaying(true, 'Your turn');
      await wait(((t.end - t.start) / settings.speed + 0.6) * 1000, my);
    } while (loop);
    setPlaying(false);
  } catch (e) { if (!e.cancelled) { setPlaying(false); toast(e.message); } }
}

// ---------------------------------------------------------------- lines in a video
const same = (a, b) => Math.abs(a.start - b.start) < 0.3 && Math.abs(a.end - b.end) < 0.5;
const lineAt = () => st.lines.findIndex(l => same(l, T()));
const LINE_NOTE = { none: 'No lines for this video yet. Open the panel below to mark one yourself.', busy: 'YouTube is limiting requests. Try again in a few minutes.', tool: 'Lines for new videos need yt-dlp on this computer.' };
async function loadLines(tries = 0) {
  const t = T(), out = await getLines(t.videoId, { fresh: tries > 0 });
  if (T() !== t) return;
  if (tries && !out.words) { if (out.pending && tries < 20) setTimeout(() => T() === t && loadLines(tries + 1), 15000); return; }
  st.lines = out.lines;
  st.lineState = out;
  if (t.fresh && out.lines.length) pickLine(0);
  else if (out.words && !t.text) { const l = out.lines.find(x => same(x, t)); if (l) { t.text = l.text; renderSay(); } }
  if (out.status !== 'ready') $('#tune').open = true;
  renderLines();
  if (out.pending) setTimeout(() => T() === t && loadLines(tries + 1), 15000);
}
function renderLines() {
  const t = T();
  if (t?.type !== 'yt') return;
  const s = st.lineState, cur = lineAt(), clips = clipsOf('yt', t.videoId);
  $('#lines-note').textContent = !s ? 'Loading…' : s.status !== 'ready' ? LINE_NOTE[s.status]
    : `${cur >= 0 ? `Line ${cur + 1} of ${s.lines.length}. ` : `${s.lines.length} lines. `}${s.words ? '' : s.pending ? 'Fetching the words…' : 'Turn on CC in the player to read along.'}`;
  const list = $('#line-list'), extra = clips.filter(c => !st.lines.some(l => same(l, c)));
  list.hidden = !st.lines.length && !extra.length;
  const row = (l, i, attrs, clip) => { const best = clip && takesFor(clip.id).reduce((m, x) => Math.max(m, takeScore(x)), -1);
    return `<li><button class="line" type="button" ${attrs} aria-current="${same(l, t)}"><span class="mono">${fmtTime(l.start, 0)}</span><span>${esc(clip?.text || l.text || i)}</span>${best >= 0 ? `<span class="tag ${grade(best)}">${best}</span>` : '<span></span>'}</button></li>`; };
  list.innerHTML = extra.map(c => row(c, 'Your line', `data-clip="${esc(c.id)}"`, c)).join('') + st.lines.map((l, i) => row(l, `Line ${i + 1}`, `data-line="${i}"`, clips.find(c => same(c, l)))).join('');
  const el = list.querySelector('[aria-current="true"]');
  if (el && st.scrolled !== cur) { st.scrolled = cur; list.scrollTop = el.offsetTop - list.clientHeight / 3; }
}
function useClip(l, clip) {
  const t = T();
  stopAll();
  setPlaying(false);
  Object.assign(t, { fresh: false, start: l.start, end: l.end, text: clip?.text || l.text || '', clipId: clip?.id || null });
  st.editing = false;
  Player.seek(l.start);
  S.review = null;
  syncTimes();
  renderHead(); renderSay(); renderLines(); renderTakes();
  setRound('idle');
  const last = lastTake();
  if (last) openReview(last); else renderReview();
}
function pickLine(i) { const l = st.lines[i]; if (l && !S.busy) useClip(l, clipsOf('yt', T().videoId).find(c => same(c, l))); }
function step(d) {
  if (T()?.type !== 'yt' || !st.lines.length || S.busy) return;
  let i = lineAt();
  if (i < 0) { const after = st.lines.findIndex(l => l.start >= T().start); i = after < 0 ? st.lines.length - 1 : d > 0 ? after : after - 1; } else i += d;
  pickLine(clamp(i, 0, st.lines.length - 1));
}

// ---------------------------------------------------------------- timing and timeline
function syncTimes() { const t = T(); if (t.type === 'drill') return; $('#seg-a').value = fmtTime(t.start); $('#seg-b').value = fmtTime(t.end); drawTimeline(true); }
function setTimes(a, b, save = true) {
  const t = T(), D = Player.duration() || Infinity;
  if (!t || t.type === 'drill' || S.busy) return;
  a = clamp(a, 0, D); b = clamp(b, 0, D);
  if (b < a) [a, b] = [b, a];
  if (b - a < 0.4) { b = Math.min(D, a + 0.4); a = Math.max(0, b - 0.4); }
  // Moving a saved line's edges would change what its earlier takes were compared with, so a new time is a new line.
  if (t.clipId && takesFor(t.clipId).length) { t.clipId = null; S.review = null; renderHead(); renderTakes(); renderReview(); }
  Object.assign(t, { fresh: false, start: Math.round(a * 100) / 100, end: Math.round(b * 100) / 100 });
  syncTimes();
  if (save) { renderLines(); setRound('idle'); if (t.clipId) saveClip(); }
}
async function saveClip() {
  const t = T();
  if (t.type === 'drill') return;
  let c = t.clipId && S.items.find(i => i.id === t.clipId);
  if (!c) { c = { id: 'c:' + uid(), kind: 'clip', source: t.type, videoId: t.videoId || null, fileId: t.fileId || null, videoTitle: t.type === 'yt' ? titleOf(t) : null, createdAt: Date.now() }; t.clipId = c.id; }
  Object.assign(c, { start: t.start, end: t.end, text: t.text || '', updatedAt: Date.now() });
  await putItem(c);
}
function view() {
  const D = Player.duration(), t = T();
  if (!zoom || !D) return [0, D || 1];
  const pad = Math.max(2, (t.end - t.start) * 0.75);
  return [Math.max(0, t.start - pad), Math.min(D, t.end + pad)];
}
let drawn = '';
function drawTimeline(force) {
  const t = T();
  if (!t || t.type === 'drill' || !$('#tune').open) return;
  const v = drag?.view || view(), p = Player.time(), D = Player.duration(), key = [p.toFixed(2), t.start, t.end, v, D].join();
  if (!force && key === drawn) return;
  drawn = key;
  const c = sizeCanvas($('#timeline'));
  if (!c) return;
  const { g, w, h } = c, X = s => ((s - v[0]) / (v[1] - v[0])) * w, muted = cssVar('--muted'), model = cssVar('--model');
  g.font = `12px ${cssVar('--mono')}`;
  g.fillStyle = muted;
  if (!D) { g.fillText('Loading…', 10, h / 2); return; }
  if (wave && t.type === 'file') {
    const per = ((v[1] - v[0]) * RATE) / w;
    g.globalAlpha = 0.5;
    for (let x = 0; x < w; x++) { let m = 0; for (let i = Math.floor(v[0] * RATE + x * per), e = Math.min(wave.length, i + per); i < e; i += 4) m = Math.max(m, Math.abs(wave[i])); const y = Math.max(1, Math.min(1, m * 1.6) * (h - 18) * 0.45); g.fillRect(x, (h - 16) / 2 - y, 1, y * 2); }
    g.globalAlpha = 1;
  }
  const stepS = tickStep(v[1] - v[0], w);
  for (let s = Math.ceil(v[0] / stepS) * stepS; s <= v[1]; s += stepS) g.fillText(fmtTime(s, stepS < 1 ? 1 : 0), X(s) + 3, h - 4);
  g.fillStyle = model;
  g.globalAlpha = 0.18; g.fillRect(X(t.start), 0, X(t.end) - X(t.start), h - 16); g.globalAlpha = 1;
  g.fillRect(X(t.start) - 1, 0, 2, h - 16); g.fillRect(X(t.end) - 1, 0, 2, h - 16);
  g.fillStyle = cssVar('--ink'); g.fillRect(X(p) - 0.75, 0, 1.5, h - 16);
}

// ---------------------------------------------------------------- the script
function renderSay() {
  const t = T(), el = $('#say'), d = t.type === 'drill', text = textOf(t).trim(), rows = d ? t.drill.lines : text ? text.split('\n') : [];
  const pick = d && rows.length > 1 && !t.drill.audio;
  el.innerHTML = rows.map((l, i) => (pick ? `<button type="button" class="sl ${t.focus != null && t.focus !== i ? 'dim' : ''}" data-focus="${i}" aria-pressed="${t.focus === i}" title="Practise only this line">${renderScript(l)}</button>` : `<div class="sl">${renderScript(l)}</div>`)).join('');
  const edit = !d && (st.editing || !text);
  $('#text-field').hidden = !edit;
  el.hidden = edit;
  if (edit && document.activeElement !== $('#line-text')) $('#line-text').value = t.text || '';
  const b = $('#edit-text');
  b.hidden = d ? t.focus == null : !text;
  b.innerHTML = d ? 'Practise the whole script' : st.editing ? icon('check') + 'Done' : icon('edit') + 'Edit words';
  const key = [[/\*/, '<b class="stress">Bold</b> stress it'], [/(^|[^|])\|([^|]|$)/, '<b class="pz">|</b> short pause'], [/\|\|/, '<b class="pz">‖</b> long pause'], [/[↗↘]/, '<b class="pitch">↗ ↘</b> pitch up or down']].filter(k => k[0].test(text));
  $('#legend').hidden = !key.length;
  $('#legend').innerHTML = key.map(k => `<span>${k[1]}</span>`).join('');
}

// ---------------------------------------------------------------- recording
export const checkOn = () => speechSupported && settings.wordCheck === true;
export function renderAsk(el = $('#check-ask')) {
  el.hidden = !(speechSupported && settings.wordCheck == null);
  if (!el.hidden) el.innerHTML = `${icon('mic')}<div><h3>Check your words as you speak?</h3><p>Word check shows which words were understood, and counts fillers and pace in your talks. It uses your browser’s speech service, and in Chrome that sends the sound to Google. Your saved recordings stay on this device either way.</p><div class="acts"><button class="btn primary" data-check="on">Turn on word check</button><button class="btn quiet" data-check="off">Not now</button></div></div>`;
}
function setRound(state, title, sub) {
  round = state;
  const t = T(), b = $('#rec');
  if (!t) return;
  b.dataset.state = state;
  b.innerHTML = icon(state === 'idle' ? 'mic' : 'stop');
  b.disabled = state === 'busy';
  b.setAttribute('aria-label', { idle: 'Record', listen: 'Cancel', record: 'Finish recording', busy: 'Working' }[state]);
  const mode = !hasModel(t) ? 'read' : settings.mode;
  $('#deck-status').textContent = title || 'Ready to record';
  $('#deck-sub').textContent = sub ?? { read: 'Read it aloud. It stops when you go quiet.', echo: `${modelName(t)} says it first, then you repeat it.`, shadow: 'Speak along with the voice. Wear headphones.' }[mode];
  if (state === 'idle') { $('#count').style.width = '0'; b.style.setProperty('--level', 0); drawLive([]); }
  syncControls();
}
function onFrame(f) {
  $('#rec').style.setProperty('--level', f.level.toFixed(2));
  $('#count').style.width = `${f.progress * 100}%`;
  drawLive(f.trace);
}
function drawLive(trace) {
  const c = sizeCanvas($('#live'));
  if (!c) return;
  const { g, w, h } = c;
  if (!trace.length) { g.fillStyle = cssVar('--booth-muted'); g.font = `13px ${cssVar('--font')}`; g.fillText('Your pitch draws here as you speak', 12, h / 2 + 4); return; }
  const now = trace.at(-1).t, px = w / 6;
  g.strokeStyle = '#F0A060'; g.lineWidth = 2.5; g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  let prev = -1;
  for (const p of trace) {
    if (p.t < now - 6 || !p.hz) continue;
    const x = w - (now - p.t) * px, y = clamp(h - 6 - (Math.log(p.hz / 75) / Math.log(5.6)) * (h - 12), 4, h - 4);
    if (prev > 0 && p.t - prev < 0.12) g.lineTo(x, y); else g.moveTo(x, y);
    prev = p.t;
  }
  g.stroke();
}
async function startRound() {
  if (round === 'listen') { cancelRound(); return; }
  if (round === 'record') { early = true; if (settings.mode === 'shadow' && hasModel(T())) { newToken(); Player.pause(); } rec?.stop(); return; }
  if (S.busy) return;
  const t = T(), text = textOf(t), model = hasModel(t), mode = model ? settings.mode : 'read';
  stopAll();
  setPlaying(false);
  S.busy = true;
  early = false;
  const my = newToken();
  let stream = null, heard = null;
  const begin = opts => {
    rec = record(stream, { ...opts, onFrame });
    stream = null;
    if (mode !== 'shadow' && checkOn() && !t.drill?.sounds) speech = startSpeech();
  };
  try {
    setRound('listen', 'Opening the microphone…', '');
    stream = await openMic();
    if (round !== 'listen') throw cancelled();
    let seg = null;
    if (!model) {
      begin({ maxSec: 120, silenceStop: 3 });
      setRound('record', 'Read it aloud', 'Stops after three quiet seconds, or press the button.');
    } else {
      if (t.type !== 'drill') await saveClip();
      await drillEnd(t);
      seg = { start: t.start, end: t.end };
      const len = (seg.end - seg.start) / settings.speed;
      if (mode === 'echo') {
        setRound('listen', 'Listen', `${modelName(t)} at ${settings.speed}×`);
        await playSegment(seg.start, seg.end, settings.speed, my);
        begin({ maxSec: len * 1.6 + 2.5, silenceStop: /\|\|/.test(text) ? 2.8 : 1.6, minSpoke: Math.min(len * 0.45, 2.5) });
        setRound('record', 'Your turn', 'Repeat the line. It stops when you go quiet.');
      } else {
        begin({ maxSec: len + 8 });
        setRound('record', 'Speak along', 'Stay a split second behind the voice.');
        try { await wait(150, my); await playSegment(seg.start, seg.end, settings.speed, my); await wait(700, my); } catch (e) { if (!(e.cancelled && early)) throw e; }
        rec.stop();
      }
    }
    const blob = await rec.done;
    setRound('busy', 'Checking your take…', '');
    if (speech) { heard = await speech.finish(); speech = null; }
    if (T() !== t) return;
    await saveTake(t, blob, { mode, speed: model ? settings.speed : 1, seg, text, heard });
  } catch (e) {
    if (rec && !rec.stopped) { rec.discard = true; rec.stop(); }
    speech?.cancel();
    stream?.getTracks().forEach(x => x.stop());
    if (!e.cancelled) toast(e.message || String(e));
  } finally {
    rec = speech = null;
    S.busy = false;
    if (T() === t) setRound('idle');
  }
}
function cancelRound() {
  if (!S.busy) return;
  newToken();
  Player.pause();
  speech?.cancel();
  if (rec) { rec.discard = true; rec.stop(); }
  round = 'idle';
}
async function modelFor(t, seg, text) {
  if (!seg) return null;
  const f = t.type === 'file' && S.files.find(x => x.id === t.fileId);
  const x = f ? await fileSamples(f) : t.type === 'drill' && t.drill.audio ? await drillSamples(t.drill) : null;
  return x && analyzeSamples(x.subarray(Math.floor(seg.start * RATE), Math.min(x.length, Math.ceil(seg.end * RATE))), text);
}
export const slim = a => a && { span: a.span, pauseCount: a.pauseCount, longestPause: a.longestPause, rangeSt: a.rangeSt, stdSt: a.stdSt, dynDb: a.dynDb, wpm: a.wpm, words: a.words, medianHz: a.medianHz };
async function saveTake(t, blob, o) {
  const you = analyzeSamples(await samplesOf(blob), plainText(o.text));
  if (!you.spoke) { toast('That take was silent. Check your microphone in Settings, then record again.'); return; }
  const model = await modelFor(t, o.seg, plainText(o.text)).catch(() => null);
  const heard = o.heard?.text || '', words = heard && wordsOf(o.text).length && canCheck(o.text) ? compareWords(o.text, heard) : null;
  const take = {
    id: 't:' + uid(), targetId: keyOf(t), targetTitle: t.type === 'drill' ? t.drill.title : o.text ? `“${plainText(o.text).slice(0, 60)}”` : titleOf(t), createdAt: Date.now(),
    blob, mime: blob.type, mode: o.mode, speed: o.speed, seg: o.seg, text: o.text, focus: t.type === 'drill' ? t.focus : null,
    metrics: { ...slim(you), match: model ? melodyMatch(model, you) : null }, model: slim(model), words, heard, ratings: {}, note: '',
  };
  take.score = totalScore(scoreParts(take));
  const before = t.type === 'drill' && unitById(t.drill.id) && unitStatus(t.drill.id).state;
  S.takes.push(take);
  try { await Store.put('takes', take); } catch { toast('This browser is out of storage, so the take won’t be kept. Export a backup, then delete old takes.'); }
  S.review = { take, you, modelFull: model };
  if (o.heard && !heard && canCheck(o.text)) toast(SPEECH_ERRORS[o.heard.error] || 'Word check didn’t make out any words. Speak a little louder, or try again.');
  changed('takes');
  renderHead(); renderLines(); renderTakes(); renderReview();
  if (before && before !== 'solid' && unitStatus(t.drill.id).state === 'solid') {
    const { order } = placeOf(t.drill.id).track, n = order[order.indexOf(t.drill.id) + 1];
    toast(`${t.drill.title} is solid.`, n && { label: 'Next unit', run: () => { location.hash = `#/practice/drill/${n}`; } });
  }
  $('#review').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  changed('take', take);
}

// ---------------------------------------------------------------- the result
async function openReview(take) {
  const t = T();
  S.review = { take };
  renderReview(); renderTakes();
  if (!take.blob) return;
  try {
    const you = analyzeSamples(await samplesOf(take.blob), plainText(take.text)), modelFull = await modelFor(t, take.seg, plainText(take.text)).catch(() => null);
    if (T() !== t || S.review?.take !== take) return;
    S.review = { take, you, modelFull };
    renderReview();
  } catch { /* the numbers still show without the recording */ }
}
function advice(take) {
  const out = [], P = Object.fromEntries(takeParts(take).map(p => [p.k, p])), list = take.words?.list || [], miss = list.filter(x => !x.ok && !x.skip && !x.cut), cut = list.filter(x => x.cut).length;
  if (cut) out.push(`The last ${cut} words weren’t heard. Finish the whole script, or tap one line to practise it alone.`);
  if (miss.length) out.push(`${miss.length === 1 ? 'One word wasn’t' : `${miss.length} words weren’t`} understood. Tap ${miss.length === 1 ? 'it' : 'one'} above to practise it on its own.`);
  if (P.melody.score < 75) out.push(take.metrics.rangeSt < 4 ? 'Your voice stayed fairly flat. Push the stressed words higher.' : 'Lift the key word a little more, then land the end of the line lower.');
  if (P.match?.score < 60) out.push('Your tune is different from the model. Play it at 0.75× and hum it before you add the words.');
  if (P.pauses?.score < 100) out.push(`Hold the marked pauses. You made ${take.metrics.pauseCount} that were long enough to hear.`);
  if (P.pace?.score < 75) { const m = take.metrics, fast = take.model ? m.span < take.model.span / take.speed : m.wpm > 150; out.push(fast ? 'Slow down on the words that matter.' : 'Move faster through the small words, and keep the pauses.'); }
  if (!out.length) out.push(take.speed < 1 ? 'That worked. Try it at full speed next.' : 'That worked. Do it once more to make it stick, or move on.');
  return out.slice(0, 3);
}
const CHECKS = [['melody', 'My pitch rose and fell'], ['pause', 'I held the pauses'], ['pace', 'I slowed down on key words'], ['face', 'My face showed the feeling'], ['fillers', 'I didn’t say “um”']];
const RATES = [[1, 'Not yet'], [2, 'Close'], [3, 'Yes']];
function renderReview() {
  const R = S.review, el = $('#review');
  el.hidden = !R;
  if (!R) { el.innerHTML = ''; return; }
  const k = R.take, score = takeScore(k), g = grade(score), parts = takeParts(k), W = k.words;
  const strip = W ? `<p class="heard">${W.list.map((x, i) => (x.ok || x.skip ? esc(x.w) : x.cut ? `<span class="muted">${esc(x.w)}</span>` : `<button type="button" class="miss" data-miss="${i}" title="Practise this word">${esc(x.w)}${x.heard ? ` <small>heard “${esc(x.heard)}”</small>` : ''}</button>`)).join(' ')}</p>`
    : k.heard && !wordsOf(k.text).length ? `<div class="block"><p>We heard: “${esc(k.heard)}”</p><div class="acts"><button class="btn" data-act="use-heard">Use as this line’s words</button></div></div>` : '';
  el.innerHTML = `
    <div class="score"><b class="num">${score}</b><div><h2 id="review-h">${GRADE_WORD[g]}</h2><p class="small muted">${fmtAgo(k.createdAt)}, ${k.mode === 'read' ? 'read aloud' : `${k.mode} at ${k.speed}×`}${W ? '' : '. Delivery only, words not checked'}</p></div>
      <div class="acts" style="flex:none">${k.blob ? `<button class="btn" data-act="play-me">${icon('play')}Play me</button>` : ''}${k.seg && k.blob ? `<button class="btn" data-act="both">Compare</button>` : ''}</div></div>
    ${strip}
    <ul class="notes">${[...(gapText(R) ? [gapText(R)] : []), ...advice(k)].slice(0, 4).map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    ${R.you ? `<div class="block"><div class="voices">${R.modelFull ? '<span class="m">Model</span>' : ''}<span>You</span><em>Pitch in semitones</em></div><canvas class="contour" id="contour" role="img" aria-label="Your pitch over time${R.modelFull ? ' next to the model’s' : ''}. Melody range ${k.metrics.rangeSt.toFixed(1)} semitones."></canvas></div>` : ''}
    <div class="parts">${parts.map(p => `<div class="part"><b>${p.label}</b><span class="num">${esc(p.value)}</span><span class="bar ${p.score >= 75 ? 'good' : ''}"><i style="width:${Math.round(p.score)}%"></i></span><span class="small">${esc(p.hint)}</span></div>`).join('')}</div>
    <details ${k.note || Object.values(k.ratings || {}).some(Boolean) ? 'open' : ''}><summary>Rate it yourself</summary>
      ${CHECKS.map(([c, q]) => `<div class="check"><span>${q}</span><span class="seg" role="group" aria-label="${q}">${RATES.map(([v, l]) => `<button type="button" data-rate="${c}" data-v="${v}" aria-pressed="${k.ratings?.[c] === v}">${l}</button>`).join('')}</span></div>`).join('')}
      <div class="field"><label for="take-note">Note for next time</label><textarea id="take-note" rows="2">${esc(k.note)}</textarea></div>
      ${k.blob ? `<p class="acts" style="margin-top:10px"><button class="btn quiet" data-act="save-audio">${icon('download')}Download this recording</button></p>` : ''}</details>`;
  drawContour();
}
const PART = p => (p < 0.2 ? 'At the start' : p < 0.42 ? 'Early in the line' : p < 0.6 ? 'In the middle' : p < 0.8 ? 'Near the end' : 'At the end');
function gapText({ you, modelFull }) {
  const g = tuneGap(you, modelFull);
  return g && `${PART((g.from + g.to) / 2)}, the model’s voice is about ${Math.round(Math.abs(g.by))} semitones ${g.by < 0 ? 'higher' : 'lower'} than yours. It’s shaded below. ${g.by < 0 ? 'Lift your voice there.' : 'Let your voice drop there.'}`;
}
function drawContour() {
  const R = S.review, c = R?.you && $('#contour') && sizeCanvas($('#contour'));
  if (!c) return;
  const { g, w, h } = c, { you, modelFull: m, take } = R, scale = 1 / take.speed, L = 34, B = 20, plot = h - B - 8;
  const max = Math.max(you.span, m ? m.span * scale : 0, 1) + 0.2, X = s => L + (s / max) * (w - L - 6), lim = 10, Y = v => 4 + plot / 2 - (clamp(v, -lim, lim) / lim) * (plot / 2);
  g.font = `12px ${cssVar('--font')}`;
  for (const v of [-6, 0, 6]) { g.fillStyle = cssVar('--line'); g.fillRect(L, Math.round(Y(v)), w - L - 6, 1); g.fillStyle = cssVar('--muted'); g.fillText(v > 0 ? '+6' : v < 0 ? '−6' : '0', 4, Y(v) + 4); }
  const s = tickStep(max, w - L);
  for (let x = 0; x <= max; x += s) g.fillText(`${+x.toFixed(2)} s`, X(x), h - 4);
  const gap = tuneGap(you, m);
  if (gap) { g.fillStyle = cssVar('--warn-soft'); g.fillRect(X(gap.from * you.span), 4, X(gap.to * you.span) - X(gap.from * you.span), plot); }
  const draw = (a, color, k) => {
    g.strokeStyle = color; g.lineWidth = 2; g.lineJoin = g.lineCap = 'round'; g.beginPath();
    let prev = -10;
    for (let i = a.first; i <= a.last; i++) { if (!a.hz[i]) continue; const x = X((i - a.first) * HOP_S * k), y = Y(12 * Math.log2(a.hz[i] / a.medianHz)); if (i - prev <= 4) g.lineTo(x, y); else g.moveTo(x, y); prev = i; }
    g.stroke();
  };
  if (m) draw(m, cssVar('--model'), scale);
  draw(you, cssVar('--you'), 1);
}
function renderTakes() {
  const t = T(), k = t && keyOf(t), list = k ? takesFor(k) : [];
  $('#takes').hidden = !list.length;
  $('#take-list').innerHTML = list.map((x, i) => ({ x, n: i + 1 })).reverse().map(({ x, n }) => { const s = takeScore(x); return `<li class="take" aria-current="${S.review?.take === x}"><span class="tag ${grade(s)}">${s}</span>
    <button type="button" class="open" data-open="${esc(x.id)}"><b>Take ${n}</b> <span class="small muted">${fmtAgo(x.createdAt)}${x.focus != null ? `, line ${x.focus + 1} only` : ''}</span></button>
    <span class="acts">${x.blob ? `<button type="button" class="btn quiet icon" data-play="${esc(x.id)}" aria-label="Play take ${n}">${icon('play')}</button>` : ''}<button type="button" class="btn quiet icon" data-del="${esc(x.id)}" aria-label="Delete take ${n}">${icon('trash')}</button></span></li>`; }).join('');
}

// ---------------------------------------------------------------- events
const quiet = p => p.catch(e => { if (!e.cancelled) toast(e.message); });
export function initStudio() {
  $('#prev-line').innerHTML = icon('left'); $('#next-line').innerHTML = icon('right'); $('#loop').innerHTML = icon('loop');
  setPlaying(false);
  const on = (id, ev, fn) => $(id).addEventListener(ev, fn), hit = (e, s) => e.target.closest(s);
  on('#word-list', 'click', e => { const b = hit(e, '[data-word]'); if (b) playWord(b.dataset.word); });
  on('#speaker', 'click', e => { const b = hit(e, 'button'); if (!b) return; setSetting('speaker', b.dataset.speaker); st.clip = null; syncControls(); renderWords(); });
  on('#play-line', 'click', playLine);
  on('#prev-line', 'click', () => step(-1)); on('#next-line', 'click', () => step(1));
  on('#loop', 'click', () => { loop = !loop; syncControls(); });
  on('#speed', 'click', e => { const b = hit(e, 'button'); if (!b || S.busy) return; setSetting('speed', +b.dataset.speed); if (playing) Player.rate(settings.speed); syncControls(); });
  on('#mode', 'click', e => { const b = hit(e, 'button'); if (!b || S.busy) return; setSetting('mode', b.dataset.mode); setRound('idle'); });
  on('#line-list', 'click', e => { const b = hit(e, '[data-line]'), c = hit(e, '[data-clip]'); if (b) pickLine(+b.dataset.line); else if (c && !S.busy) { const x = S.items.find(i => i.id === c.dataset.clip); useClip(x, x); } });
  on('#say', 'click', e => { const b = hit(e, '[data-focus]'), t = T(); if (!b || S.busy) return; const i = +b.dataset.focus; t.focus = t.focus === i ? null : i; renderSay(); });
  on('#edit-text', 'click', () => { const t = T(); if (t.type === 'drill') t.focus = null; else st.editing = !st.editing; renderSay(); if (st.editing) $('#line-text').focus(); });
  let typing;
  on('#line-text', 'input', e => { const t = T(); t.fresh = false; t.text = e.target.value; st.editing = true; $('#edit-text').hidden = !t.text.trim(); $('#edit-text').innerHTML = icon('check') + 'Done'; clearTimeout(typing); typing = setTimeout(() => { if (T() === t) saveClip().then(renderLines); }, 600); });
  on('#rec', 'click', startRound);
  on('#check-ask', 'click', e => { const b = hit(e, '[data-check]'); if (b) { setSetting('wordCheck', b.dataset.check === 'on'); renderAsk(); if (settings.wordCheck) toast('Word check is on. Change it any time in Settings.'); } });
  on('#tune', 'toggle', () => { if (T()) syncTimes(); });
  on('#zoom', 'click', () => { zoom = !zoom; syncControls(); drawTimeline(true); });
  for (const id of ['#seg-a', '#seg-b']) on(id, 'change', e => { const v = parseTime(e.target.value), t = T(); if (isNaN(v)) syncTimes(); else if (id === '#seg-a') setTimes(v, Math.max(t.end, v + 0.4)); else setTimes(t.start, v); });
  on('#set-a', 'click', () => { const p = Player.time(), t = T(); setTimes(p, t.end > p + 0.4 ? t.end : p + (t.end - t.start)); });
  on('#set-b', 'click', () => { const p = Player.time(), t = T(); setTimes(t.start < p - 0.4 ? t.start : Math.max(0, p - 4), p); });
  const tl = $('#timeline'), at = e => { const r = tl.getBoundingClientRect(); return drag.view[0] + clamp((e.clientX - r.left) / r.width, 0, 1) * (drag.view[1] - drag.view[0]); };
  tl.addEventListener('pointerdown', e => { if (!Player.duration() || S.busy) return; tl.setPointerCapture(e.pointerId); drag = { x: e.clientX, view: view(), moved: false }; drag.t = at(e); });
  tl.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true; if (drag.moved) setTimes(drag.t, at(e), false); });
  tl.addEventListener('pointerup', e => { if (!drag) return; const d = drag; if (!d.moved) { stopAll(); setPlaying(false); Player.seek(at(e)); } drag = null; if (d.moved) setTimes(T().start, T().end); drawTimeline(true); });
  tl.addEventListener('pointercancel', () => { drag = null; });

  on('#st-actions', 'click', async e => {
    const a = hit(e, '[data-act]')?.dataset.act, t = T();
    if (a === 'edit-drill') openDrillEditor(t.drill);
    if (a === 'del-drill' || a === 'del-clip') {
      const key = keyOf(t), n = takesFor(key).length;
      if (!(await confirmBox({ title: a === 'del-drill' ? 'Delete this drill?' : 'Delete this saved line?', body: n ? `Its ${plural(n, 'recording')} will be deleted too. This can’t be undone.` : 'This can’t be undone.', yes: 'Delete' }))) return;
      await removeTakes(takesFor(key).map(x => x.id));
      await removeItem(a === 'del-drill' ? t.drill.id : key);
      location.hash = a === 'del-drill' ? '#/library/drills' : t.type === 'yt' ? `#/practice/yt/${t.videoId}` : `#/practice/file/${t.fileId}`;
    }
  });
  on('#take-list', 'click', async e => {
    const o = hit(e, '[data-open]'), p = hit(e, '[data-play]'), d = hit(e, '[data-del]'), find = id => S.takes.find(x => x.id === id);
    if (S.busy) return;
    if (o) openReview(find(o.dataset.open));
    if (p) { stopAll(); setPlaying(false); quiet(playBlob(find(p.dataset.play).blob, newToken())); }
    if (d) {
      const gone = await removeTakes([d.dataset.del]), refresh = () => { if (T()) { renderHead(); renderTakes(); renderLines(); } };
      if (S.review?.take.id === d.dataset.del) { S.review = null; renderReview(); }
      refresh();
      toast('Take deleted.', { label: 'Undo', run: async () => { await restoreTakes(gone); refresh(); } });
    }
  });
  let noting;
  on('#review', 'input', e => { if (e.target.id !== 'take-note') return; const k = S.review.take; k.note = e.target.value; clearTimeout(noting); noting = setTimeout(() => Store.put('takes', k), 500); });
  on('#review', 'click', async e => {
    const R = S.review, a = hit(e, '[data-act]')?.dataset.act, r = hit(e, '[data-rate]'), m = hit(e, '[data-miss]');
    if (!R || S.busy) return;
    if (m) location.hash = `#/practice/word/${encodeURIComponent(R.take.words.list[+m.dataset.miss].w.toLowerCase())}`;
    if (r) { const k = R.take; k.ratings ||= {}; k.ratings[r.dataset.rate] = k.ratings[r.dataset.rate] === +r.dataset.v ? 0 : +r.dataset.v; $$('button', r.parentElement).forEach(b => b.setAttribute('aria-pressed', String(k.ratings[r.dataset.rate] === +b.dataset.v))); await Store.put('takes', k); changed('takes'); }
    if (a) { stopAll(); setPlaying(false); }
    if (a === 'play-me') quiet(playBlob(R.take.blob, newToken()));
    if (a === 'both') { const my = newToken(), s = R.take.seg; quiet((async () => { await playSegment(s.start, s.end, R.take.speed, my); await wait(350, my); await playBlob(R.take.blob, my); })()); }
    if (a === 'use-heard') { T().text = R.take.heard; await saveClip(); renderSay(); renderLines(); }
    if (a === 'save-audio') { const u = URL.createObjectURL(R.take.blob), x = R.take.mime || ''; Object.assign(document.createElement('a'), { href: u, download: `shadow-booth-${new Date(R.take.createdAt).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${/mp4/.test(x) ? 'm4a' : /ogg/.test(x) ? 'ogg' : 'webm'}` }).click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
  });
  document.addEventListener('keydown', e => {
    if (!T() || e.metaKey || e.ctrlKey || e.altKey || e.repeat || document.querySelector('dialog[open]') || e.target.closest('input, textarea, select')) return;
    const k = e.key.toLowerCase();
    if (k === ' ' && !e.target.closest('button, a, summary')) { e.preventDefault(); playLine(); }
    else if (k === 'r') startRound(); else if (k === 'l' && hasModel(T())) $('#loop').click(); else if (k === 'n') step(1); else if (k === 'p') step(-1);
    else if (k === 'escape') { if (S.busy) cancelRound(); else { stopAll(); setPlaying(false); } }
  });
  Player.el.addEventListener('loadedmetadata', () => { const t = T(); if (t?.type === 'file' && !t.clipId && t.end > Player.duration()) setTimes(0, Math.min(8, Player.duration())); drawTimeline(true); });
  onTitle.fn = async (id, title, author) => { // links added without a title get it from the player
    const v = getVideo(id), it = S.items.find(i => i.kind === 'video' && i.videoId === id);
    if (!v || !it || it.title !== 'YouTube video') return;
    Object.assign(it, { title, author }); Object.assign(v, { title, author });
    await putItem(it);
    if (T()?.videoId === id) renderHead();
  };
  new ResizeObserver(() => { if (T()) { drawTimeline(true); drawContour(); if (round === 'idle') drawLive([]); } }).observe($('#studio'));
  (function tick() { if (T() && $('#tune').open) drawTimeline(); requestAnimationFrame(tick); })();
}
