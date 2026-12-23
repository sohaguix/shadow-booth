// Give a talk: a prompt, a shape to follow, a timer, an optional camera, then feedback on how it came across.
import { $, $$, esc, icon, uid, fmtAgo, toast, cancelled } from '../util.js';
import { QUICK, talkById, lessonById } from '../catalog.js';
import { S, settings, setSetting, changed, takesFor, removeTakes, restoreTakes } from '../state.js';
import { Store, Prefs } from '../store.js';
import { openMic, record } from '../recorder.js';
import { startSpeech, SPEECH_ERRORS } from '../speech.js';
import { analyzeSamples, samplesOf } from '../analysis.js';
import { findFillers, countWords } from '../script.js';
import { takeParts, takeScore, totalScore, grade, GRADE_WORD, mmss } from '../scoring.js';
import { newToken, stopAll, playBlob } from '../player.js';
import { checkOn, renderAsk, slim } from '../studio.js';
import { DAYS, today } from '../program.js';

export let title = 'Talk';
let talk = null, phase = 'idle', rec = null, speech = null, cam = null, camOn = false, shown = null, topic = Math.floor(Math.random() * 1e6), prep = 0, videoUrl = null;
const key = () => 'talk:' + talk.id;
function getTalk(id) {
  if (id !== 'quick') return talkById(id);
  return { id: 'quick', title: 'Quick talk', secs: [45, 90], prompt: QUICK[topic % QUICK.length], frame: ['Your answer', 'The reason', 'One example', 'Your answer again'], tip: 'You get 20 seconds to think. Pick your last line first, then work back from it.' };
}
export function leave() {
  phase = 'idle';
  clearInterval(prep);
  speech?.cancel();
  if (rec) { rec.discard = true; rec.stop(); }
  rec = speech = null;
  S.busy = false;
  stopAll();
  stopCam();
  if (videoUrl) { URL.revokeObjectURL(videoUrl); videoUrl = null; }
}
function stopCam() { cam?.getTracks().forEach(t => t.stop()); cam = null; }
async function setCam(on) {
  camOn = on;
  stopCam();
  if (on) {
    try { cam = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: 'user' } }); }
    catch { camOn = false; toast('The camera is blocked or missing. You can still record your voice.'); }
    if (!$('#mirror')) { stopCam(); return; } // left the page while the browser was asking
  }
  const m = $('#mirror');
  m.hidden = !cam;
  m.srcObject = cam;
  if (cam) m.play().catch(() => {});
  $('#cam').checked = camOn;
}

export function render(el, [id = 'quick'], rerender, query) {
  leave();
  talk = getTalk(id);
  if (!talk) { location.replace('#/skills/speaking'); return; }
  title = talk.title;
  const from = lessonById(talk.lesson || query?.get('lesson')), day = !from && DAYS.find(d => d.talk === id && d.n === today()?.day.n);
  el.innerHTML = `<header class="page-head"><div><a class="back" href="${from ? `#/learn/${from.id}` : day ? '#/home' : '#/skills/speaking'}">${icon('left')}${from ? (talk.lesson ? 'Lesson' : esc(from.title)) : day ? 'Today' : 'Public speaking'}</a><h1>${esc(talk.title)}</h1><p>${day?.challenge ? 'Challenge talk. ' : ''}Aim for ${mmss(talk.secs[0])} to ${mmss(talk.secs[1])}.</p></div>
      ${id === 'quick' ? `<button class="btn" id="shuffle">${icon('shuffle')}Another topic</button>` : ''}</header>
    <div class="studio-grid"><div class="col">
      <p class="prompt">${esc(talk.prompt)}</p>
      <section class="block" aria-labelledby="shape-h"><h2 id="shape-h">A shape to follow</h2><ol class="shape">${talk.frame.map(f => `<li>${esc(f)}</li>`).join('')}</ol></section>
      <p class="muted">${esc(talk.tip)}</p>
      <div class="field"><label for="notes">Your key words</label><textarea id="notes" rows="4" placeholder="A few words for each step. Speak from these. Don’t read a script.">${esc(Prefs.get('notes:' + id, ''))}</textarea></div>
    </div><div class="col">
      ${talk.film ? `<div class="notice">${icon('camera')}<div><p>This one is about how you look, so turn on <b>Film yourself</b> below. The film stays in this browser.</p></div></div>` : ''}
      <video id="mirror" class="mirror" muted playsinline hidden aria-label="Camera preview"></video>
      <div class="notice" id="talk-ask" hidden></div>
      <section class="deck" aria-label="Recorder">
        <div class="deck-top"><button class="rec" id="t-rec" type="button"></button><div><p class="deck-status" id="t-status" role="status"></p><p class="deck-sub" id="t-sub"></p></div><span class="clock num" id="t-clock" aria-hidden="true">0:00</span></div>
        <div class="count aim" aria-hidden="true"><i id="t-bar"></i><b id="t-min"></b></div>
        <div class="deck-foot"><label class="camrow"><input class="switch" type="checkbox" role="switch" id="cam">Film yourself</label><span>Recordings stay in this browser</span></div>
      </section>
      <section class="panel result" id="t-review" aria-labelledby="t-rh" hidden></section>
      <section class="block" id="t-takes" aria-labelledby="t-th"><h2 id="t-th">Your takes</h2><ul class="rows" id="t-list"></ul></section>
    </div></div>`;
  setPhase('idle');
  $('#t-min').style.left = `${(talk.secs[0] / (talk.secs[1] + 30)) * 100}%`;
  renderAsk($('#talk-ask'));
  shown = takesFor(key()).at(-1) || null;
  review(); list();
  $('#talk-ask').onclick = e => { const b = e.target.closest('[data-check]'); if (b) { setSetting('wordCheck', b.dataset.check === 'on'); renderAsk($('#talk-ask')); } };
  $('#notes').oninput = e => Prefs.set('notes:' + id, e.target.value);
  $('#cam').onchange = e => setCam(e.target.checked);
  if (camOn) setCam(true);
  if ($('#shuffle')) $('#shuffle').onclick = () => { if (S.busy) return; topic++; Prefs.set('notes:quick', ''); rerender(); };
  $('#t-rec').onclick = press;
  $('#t-list').onclick = async e => {
    const o = e.target.closest('[data-open]')?.dataset.open, d = e.target.closest('[data-del]')?.dataset.del;
    if (S.busy) return;
    if (o) { stopAll(); shown = S.takes.find(t => t.id === o); review(); list(); }
    if (d) {
      const gone = await removeTakes([d]), draw = () => { if ($('#t-list')) { if (!S.takes.includes(shown)) shown = takesFor(key()).at(-1) || null; review(); list(); } };
      draw();
      toast('Take deleted.', { label: 'Undo', run: async () => { await restoreTakes(gone); draw(); } });
    }
  };
  $('#t-review').onclick = onReview;
  let noting;
  $('#t-review').oninput = e => { if (e.target.id !== 't-note' || !shown) return; const k = shown; k.note = e.target.value; clearTimeout(noting); noting = setTimeout(() => Store.put('takes', k), 500); };
}
export function keydown(e) { if (e.key.toLowerCase() === 'r') press(); }

function setPhase(p, status, sub) {
  phase = p;
  const b = $('#t-rec');
  if (!b) return;
  b.dataset.state = { idle: 'idle', prep: 'listen', record: 'record', busy: 'busy' }[p];
  b.disabled = p === 'busy';
  b.innerHTML = icon(p === 'record' ? 'stop' : 'mic');
  b.setAttribute('aria-label', { idle: 'Start your talk', prep: 'Start now', record: 'Finish your talk', busy: 'Working' }[p]);
  $('#t-status').textContent = status || 'Ready when you are';
  $('#t-sub').textContent = sub ?? 'Stand up, breathe out, then press record.';
  $('#cam').disabled = p !== 'idle';
  if (p === 'idle') { $('#t-clock').textContent = '0:00'; $('#t-bar').style.width = 0; b.style.setProperty('--level', 0); }
}
function press() {
  if (phase === 'record') rec?.stop();
  else if (phase === 'prep') { clearInterval(prep); go(); }
  else if (phase === 'idle' && !S.busy) {
    if (talk.id !== 'quick') { go(); return; }
    let left = 20;
    stopAll();
    setPhase('prep', 'Think', 'Starts by itself. Press to start now.');
    $('#t-clock').textContent = mmss(left);
    prep = setInterval(() => { left--; if (left <= 0) { clearInterval(prep); go(); } else $('#t-clock').textContent = mmss(left); }, 1000);
  }
}
async function go() {
  const t = talk, prompt = talk.prompt, [lo, hi] = t.secs, live = () => talk === t && !!$('#t-rec') && S.busy;
  let stream = null, film = null, chunks = [], my;
  stopAll();
  S.busy = true;
  setPhase('busy', 'Opening the microphone…', '');
  try {
    stream = await openMic();
    if (!live()) throw cancelled();
    if (cam && window.MediaRecorder) {
      const type = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find(x => MediaRecorder.isTypeSupported(x));
      film = new MediaRecorder(new MediaStream([...cam.getVideoTracks(), ...stream.getAudioTracks().map(a => a.clone())]), { mimeType: type, videoBitsPerSecond: 900000 });
      film.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      film.start(1000);
    }
    let step = '';
    my = rec = record(stream, { maxSec: hi + 30, silenceStop: 12, minSpoke: 3, onFrame: f => {
      if (!live()) return;
      $('#t-rec').style.setProperty('--level', f.level.toFixed(2));
      $('#t-clock').textContent = mmss(f.t);
      $('#t-bar').style.width = `${f.progress * 100}%`;
      const s = f.t < lo ? 'Keep going' : f.t < hi - 10 ? 'Good length. Finish when you’re ready' : f.t < hi ? 'Time for your last line' : 'Wrap up';
      if (s !== step) { step = s; $('#t-status').textContent = s; }
    } });
    stream = null;
    if (checkOn()) speech = startSpeech();
    setPhase('record', 'Keep going', 'Press the button when you finish.');
    const blob = await rec.done;
    let video = null;
    if (film) { await new Promise(r => { film.onstop = r; film.stop(); }); film.stream.getAudioTracks().forEach(a => a.stop()); video = new Blob(chunks, { type: film.mimeType }); film = null; }
    if (!live()) return;
    setPhase('busy', 'Listening back…', '');
    const heard = speech ? await speech.finish() : null;
    speech = null;
    if (live()) await keep(t, prompt, blob, video, heard);
  } catch (e) {
    if (my && !my.stopped) { my.discard = true; my.stop(); }
    if (film && film.state !== 'inactive') { film.stream.getAudioTracks().forEach(a => a.stop()); film.stop(); }
    stream?.getTracks().forEach(x => x.stop());
    if (!e.cancelled) { speech?.cancel(); toast(e.message || String(e)); }
  } finally {
    if (rec === my) rec = null;
    if (talk === t && $('#t-rec')) { S.busy = false; setPhase('idle'); }
  }
}
async function keep(t, prompt, blob, video, heard) {
  const text = heard?.text || '', a = analyzeSamples(await samplesOf(blob), text);
  if (!a.spoke) { toast('That take was silent. Check your microphone in Settings, then record again.'); return; }
  const take = {
    id: 't:' + uid(), targetId: 'talk:' + t.id, targetTitle: t.id === 'quick' ? prompt : t.title, createdAt: Date.now(), blob, mime: blob.type, video, mode: 'talk', speed: 1, seg: null, text: '', focus: null,
    metrics: { ...slim(a), match: null }, model: null, words: null, heard: text, ratings: {}, note: '',
    talk: { secs: t.secs, dur: a.dur, words: countWords(text), fillers: findFillers(text).length, pauses: a.pauses.filter(p => p[1] - p[0] >= 0.5).length },
  };
  take.score = totalScore(takeParts(take));
  S.takes.push(take);
  try { await Store.put('takes', take); } catch {
    take.video = null; // the film is the big part, so keep the voice if both don't fit
    try { await Store.put('takes', take); toast('There wasn’t room for the video, so only your voice was kept.'); } catch { toast('This browser is out of storage, so the take won’t be kept. Export a backup, then delete old takes.'); }
  }
  shown = take;
  if (heard && !text) toast(SPEECH_ERRORS[heard.error] || 'No words were recognised, so there is no pace or filler count.');
  changed('takes');
  review(); list();
  $('#t-review').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  changed('take', take);
}

// ---------------------------------------------------------------- feedback
const CHECKS = [['hook', 'I opened with a hook, not a greeting'], ['point', 'I had one clear point'], ['example', 'I gave a real example'], ['close', 'I finished on a strong line'], ['eyes', 'I kept my eyes up and my hands free']];
const RATES = [[1, 'Not yet'], [2, 'Close'], [3, 'Yes']];
const checks = () => (talk.checks ? talk.checks.map((c, i) => ['c' + i, c]) : CHECKS);
function advice(k) {
  const P = Object.fromEntries(takeParts(k).map(p => [p.k, p])), out = [], list = findFillers(k.heard);
  if (P.length.score < 100) out.push(k.talk.dur < k.talk.secs[0] ? 'You finished early. Add one example, and what it felt like.' : 'You ran over. Cut the weakest point, not the pauses.');
  if (list.length) { const n = {}; for (const f of list) n[f.w] = (n[f.w] || 0) + 1; const [w, c] = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (P.fillers.score < 90) out.push(`“${w}” came up ${c === 1 ? 'once' : `${c} times`}. When you feel it coming, close your mouth and breathe.`); }
  if (P.pace?.score < 85) out.push(k.metrics.wpm > 140 ? 'You’re rushing. Stop for a full breath after each idea.' : 'There’s a lot of space. Think in phrases, and say each one in a single breath.');
  if (P.pauses.score < 70) out.push('Add silence. Pause after your first line and before your last one.');
  if (P.melody.score < 75) out.push('Your voice stayed fairly flat. Pick one word in each sentence and lift it.');
  if (!out.length) out.push('Strong delivery. Give it again without your notes, or try a quick talk.');
  return out.slice(0, 3);
}
function marked(text) {
  let at = 0, out = '';
  for (const f of findFillers(text)) { out += esc(text.slice(at, f.at)) + `<mark>${esc(text.slice(f.at, f.at + f.len))}</mark>`; at = f.at + f.len; }
  return out + esc(text.slice(at));
}
function review() {
  const el = $('#t-review'), k = shown;
  if (videoUrl) { URL.revokeObjectURL(videoUrl); videoUrl = null; }
  el.hidden = !k;
  if (!k) { el.innerHTML = ''; return; }
  const s = takeScore(k), g = grade(s), w = (k.heard || '').split(/\s+/).filter(Boolean);
  if (k.video) videoUrl = URL.createObjectURL(k.video);
  el.innerHTML = `<div class="score"><b class="num">${s}</b><div><h2 id="t-rh">${GRADE_WORD[g]}</h2><p class="small muted">${fmtAgo(k.createdAt)}${k.talk.words ? `, ${k.talk.words} words` : '. Words not checked, so no pace or fillers'}</p></div>${k.blob && !k.video ? `<div class="acts" style="flex:none"><button class="btn" data-act="play">${icon('play')}Play me</button></div>` : ''}</div>
    ${talk.id === 'quick' ? `<p><b>${esc(k.targetTitle)}</b></p>` : ''}
    ${k.video ? `<video class="mirror playback" src="${videoUrl}" controls playsinline aria-label="Your talk"></video><p class="small muted">Watch it once with the sound off. Look at your eyes, hands and shoulders.</p>` : ''}
    <ul class="notes">${advice(k).map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    <div class="parts">${takeParts(k).map(p => `<div class="part"><b>${p.label}</b><span class="num">${esc(p.value)}</span><span class="bar ${p.score >= 75 ? 'good' : ''}"><i style="width:${Math.round(p.score)}%"></i></span><span class="small">${esc(p.hint)}</span></div>`).join('')}</div>
    ${w.length > 30 ? `<dl class="ends"><div><dt>You opened with</dt><dd>“${esc(w.slice(0, 14).join(' '))}…”</dd></div><div><dt>You closed with</dt><dd>“…${esc(w.slice(-14).join(' '))}”</dd></div></dl>` : ''}
    ${k.heard ? `<details><summary>What was heard</summary><p class="transcript">${marked(k.heard)}</p></details>` : ''}
    <details ${talk.checks || k.note || Object.values(k.ratings || {}).some(Boolean) ? 'open' : ''}><summary>Check it like a coach</summary>
      ${checks().map(([c, q2]) => `<div class="check"><span>${q2}</span><span class="seg" role="group" aria-label="${q2}">${RATES.map(([v, l]) => `<button type="button" data-rate="${c}" data-v="${v}" aria-pressed="${k.ratings?.[c] === v}">${l}</button>`).join('')}</span></div>`).join('')}
      <div class="field"><label for="t-note">One thing to change next time</label><textarea id="t-note" rows="2">${esc(k.note)}</textarea></div></details>`;
}
async function onReview(e) {
  const r = e.target.closest('[data-rate]'), k = shown;
  if (e.target.closest('[data-act="play"]')) { stopAll(); playBlob(k.blob, newToken()).catch(x => { if (!x.cancelled) toast(x.message); }); }
  if (r) {
    const c = r.dataset.rate, v = +r.dataset.v;
    k.ratings = { ...k.ratings, [c]: k.ratings?.[c] === v ? 0 : v };
    $$('button', r.parentElement).forEach(b => b.setAttribute('aria-pressed', String(k.ratings[c] === +b.dataset.v)));
    await Store.put('takes', k);
  }
}
function list() {
  const all = takesFor(key());
  $('#t-takes').hidden = !all.length;
  $('#t-list').innerHTML = all.map((x, i) => ({ x, n: i + 1 })).reverse().map(({ x, n }) => { const s = takeScore(x); return `<li class="take" aria-current="${shown === x}"><span class="tag ${grade(s)}">${s}</span><button type="button" class="open" data-open="${esc(x.id)}"><b>${talk.id === 'quick' ? esc(x.targetTitle) : `Take ${n}`}</b> <span class="small muted">${fmtAgo(x.createdAt)}, ${mmss(x.talk.dur)}${x.video ? ', video' : ''}</span></button><button type="button" class="btn quiet icon" data-del="${esc(x.id)}" aria-label="Delete take ${n}">${icon('trash')}</button></li>`; }).join('');
}
