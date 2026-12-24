// Give a talk in three steps: watch the demo, practise it (with a camera or a film you already have), then see your gaps.
import { $, $$, esc, icon, uid, fmtAgo, toast, cancelled } from '../util.js';
import { QUICKS, PROMPTS, talkById, lessonById } from '../catalog.js';
import { S, settings, setSetting, changed, takesFor, removeTakes, restoreTakes } from '../state.js';
import { Store, Prefs } from '../store.js';
import { openMic, record } from '../recorder.js';
import { startSpeech, SPEECH_ERRORS } from '../speech.js';
import { analyzeSamples, samplesOf, HOP_S } from '../analysis.js';
import { findFillers, countWords } from '../script.js';
import { takeScore, grade, mmss } from '../scoring.js';
import { stopAll } from '../player.js';
import { follow, studyFilm } from '../body.js';
import { SKILLS, coach, coachScore, gapsOf, voiceReadings, bodyReadings } from '../coach.js';
import { mountMoments, momentsFor, stopMoments, pauseMoments } from '../moments.js';
import { hasDemo, mountDemo, stopDemo, pauseDemo, demoStats } from '../demo.js';
import { showFeedback } from '../feedback.js';
import { checkOn, renderAsk, slim } from '../studio.js';
import { DAYS, today } from '../program.js';

export let title = 'Talk';
let talk = null, phase = 'idle', rec = null, speech = null, cam = null, camOn = false, shown = null, topic = Math.floor(Math.random() * 1e6), prep = 0, mediaUrl = null, step = 'watch', tracker = null, zero = 0, study = null;
const key = () => 'talk:' + talk.id;
let kind = 'Anything';
const topicNow = () => { const l = PROMPTS[kind] || QUICKS; return l[topic % l.length]; };
function getTalk(id) {
  if (id !== 'quick') return talkById(id);
  return { id: 'quick', title: 'Quick talk', secs: [45, 90], prompt: topicNow(), frame: ['Your answer', 'The reason', 'One example', 'Your answer again'], tip: 'You get 20 seconds to think. Pick your last line first, then work back from it.' };
}
export function leave() {
  phase = 'idle';
  clearInterval(prep);
  speech?.cancel();
  study?.abort();
  if (rec) { rec.discard = true; rec.stop(); }
  rec = speech = study = null;
  S.busy = false;
  stopAll();
  stopDemo();
  stopMoments();
  stopCam();
  dropUrl();
}
const dropUrl = () => { if (mediaUrl) { URL.revokeObjectURL(mediaUrl); mediaUrl = null; } };
function stopCam() { tracker?.stop(); tracker = null; cam?.getTracks().forEach(t => t.stop()); cam = null; }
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
  $('#cam').checked = camOn;
  $('#frame').hidden = !cam;
  if (!cam) return;
  m.play().catch(() => {});
  frameNote(undefined);
  tracker = follow(m, () => zero, s => { if (phase === 'idle' || s === null) frameNote(s); });

}

// Before you start: can the camera see what it needs?
function frameNote(s) {
  const el = $('#frame');
  if (!el) return;
  if (s === null) { el.innerHTML = '<p>Body language can’t be checked in this browser. Your film is still recorded.</p>'; return; }
  if (!s) { el.innerHTML = '<p>Getting the body coach ready. The first time downloads about 14 MB.</p>'; return; }
  const face = !!s.fh, sh = s.ls?.[2] > 0.5 && s.rs?.[2] > 0.5, hands = s.lw?.[2] > 0.35 || s.rw?.[2] > 0.35;
  const tip = !face ? 'Face the camera, with light in front of you.' : s.fh > 0.42 ? 'Move back a little.' : !sh ? 'Move back until your shoulders show.' : !hands ? 'Move back, or lift your hands to your waist, so they show.' : 'Good. We can see everything we need.';
  const html = `<ul>${[['Face', face], ['Shoulders', sh], ['Hands', hands]].map(([n, ok]) => `<li class="${ok ? 'ok' : ''}">${icon(ok ? 'check' : 'x')}${n}</li>`).join('')}</ul><p>${tip}</p>`;
  if (el.dataset.now !== html) { el.dataset.now = html; el.innerHTML = html; }
}
const STEPS = [['watch', 'Watch the demo'], ['practise', 'Practise it'], ['gaps', 'See your gaps']];
export function render(el, [id = 'quick'], rerender, query) {
  leave();
  talk = getTalk(id);
  if (!talk) { location.replace('#/skills/talks'); return; }
  title = talk.title;
  const from = lessonById(talk.lesson || query?.get('lesson')), day = !from && DAYS.find(d => d.talk === id && d.n === today()?.day.n), demo = hasDemo(id), real = momentsFor(id);
  shown = takesFor(key()).at(-1) || null;
  el.innerHTML = `<header class="page-head"><div><a class="back" href="${from ? `#/learn/${from.id}` : day ? '#/home' : '#/skills/talks'}">${icon('left')}${from ? (talk.lesson ? 'Lesson' : esc(from.title)) : day ? 'Today' : 'Talks'}</a><h1>${esc(talk.title)}</h1><p>${day?.challenge ? 'Challenge talk. ' : ''}${esc(talk.prompt)}</p></div>
      ${id === 'quick' ? `<div class="acts"><label class="sr" for="kind">Kind of topic</label><select id="kind">${['Anything', ...Object.keys(PROMPTS)].map(k => `<option ${k === kind ? 'selected' : ''}>${k}</option>`).join('')}</select><button class="btn" id="shuffle">${icon('shuffle')}Another topic</button></div>` : ''}</header>
    <nav class="stepper" aria-label="Steps">${STEPS.filter(s => demo || s[0] !== 'watch').map(([k, n], i) => `<button type="button" data-step="${k}"><span>${i + 1}</span>${n}</button>`).join('')}</nav>
    ${demo ? `<section id="s-watch" aria-label="Watch and listen">${real.length ? `<h2 class="group-h">Watch a real speaker</h2><div id="real"></div><h2 class="group-h section">Hear an example</h2>` : ''}<div class="demo" id="demo"></div><div class="next-bar"><p>${talk.secs[0] >= 60 ? 'This is a short version. ' : ''}Listen once for the words and once for the pauses. Then give your own version, in your own words.</p><button class="btn primary big" data-step="practise">${icon('mic')}Now you try</button></div></section>` : ''}
    <section id="s-practise" aria-label="Practise it"><div class="studio-grid"><div class="col">
      <div class="notice focus" id="focus" hidden></div>
      <section class="block" aria-labelledby="shape-h"><h2 id="shape-h">A shape to follow</h2><ol class="shape">${talk.frame.map(f => `<li>${esc(f)}</li>`).join('')}</ol></section>
      <p class="muted">${esc(talk.tip)}</p>
      <div class="field"><label for="notes">Your key words</label><textarea id="notes" rows="4" placeholder="A few words for each step. Speak from these. Don’t read a script.">${esc(Prefs.get('notes:' + id, ''))}</textarea></div>
    </div><div class="col">
      ${talk.film ? `<div class="notice">${icon('camera')}<div><p>This one is about how you look, so turn on <b>Film yourself</b>.</p></div></div>` : ''}
      <video id="mirror" class="mirror" muted playsinline hidden aria-label="Camera preview"></video>
      <div class="frame" id="frame" role="status" hidden></div>
      <div class="notice" id="talk-ask" hidden></div>
      <section class="deck" aria-label="Recorder">
        <div class="deck-top"><button class="rec" id="t-rec" type="button"></button><div><p class="deck-status" id="t-status" role="status"></p><p class="deck-sub" id="t-sub"></p></div><span class="clock num" id="t-clock" aria-hidden="true">0:00</span></div>
        <div class="count aim" aria-hidden="true"><i id="t-bar"></i><b id="t-min"></b></div>
        <div class="deck-foot"><label class="camrow"><input class="switch" type="checkbox" role="switch" id="cam">Film yourself, to check body language</label><span>Aim for ${mmss(talk.secs[0])} to ${mmss(talk.secs[1])}</span></div>
      </section>
      <div class="upload"><label class="btn file-btn" for="t-file">${icon('upload')}Use a film you already have</label><input class="sr" type="file" id="t-file" accept="video/*,audio/*"><p class="small muted">Up to 5 minutes. Films and recordings stay in this browser. Nothing is uploaded.</p></div>
    </div></div></section>
    <section id="s-gaps" aria-label="Your gaps"><div id="t-review"></div>
      <section class="block section" id="t-takes" aria-labelledby="t-th"><h2 id="t-th">Your takes</h2><ul class="rows" id="t-list"></ul></section></section>`;
  setPhase('idle');
  $('#t-min').style.left = `${(talk.secs[0] / (talk.secs[1] + 30)) * 100}%`;
  renderAsk($('#talk-ask'));
  if (demo) mountDemo($('#demo'), id);
  if (demo && real.length) mountMoments($('#real'), real, { heading: 'h3' });
  list();
  goStep(demo && !shown ? 'watch' : 'practise');
  el.onclick = e => { const b = e.target.closest('[data-step]'); if (b && !b.disabled && !S.busy) { goStep(b.dataset.step); scrollTo({ top: 0 }); } };
  $('#talk-ask').onclick = e => { const b = e.target.closest('[data-check]'); if (b) { setSetting('wordCheck', b.dataset.check === 'on'); renderAsk($('#talk-ask')); } };
  $('#notes').oninput = e => Prefs.set('notes:' + id, e.target.value);
  $('#cam').onchange = e => setCam(e.target.checked);
  $('#t-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) useFilm(f); };
  if ($('#shuffle')) $('#shuffle').onclick = () => { if (S.busy) return; topic++; Prefs.set('notes:quick', ''); rerender(); };
  if ($('#kind')) $('#kind').onchange = e => { if (S.busy) { e.target.value = kind; return; } kind = e.target.value; Prefs.set('notes:quick', ''); rerender(); };
  $('#t-rec').onclick = press;
  $('#t-list').onclick = async e => {
    const o = e.target.closest('[data-open]')?.dataset.open, d = e.target.closest('[data-del]')?.dataset.del;
    if (S.busy) return;
    if (o) { stopAll(); shown = S.takes.find(t => t.id === o); review(); list(); scrollTo({ top: 0 }); }
    if (d) {
      const gone = await removeTakes([d]), draw = () => { if ($('#t-list')) { if (!S.takes.includes(shown)) shown = takesFor(key()).at(-1) || null; list(); goStep(shown ? 'gaps' : 'practise'); } };
      draw();
      toast('Take deleted.', { label: 'Undo', run: async () => { await restoreTakes(gone); draw(); } });
    }
  };
  $('#t-review').onclick = onReview;
  let noting;
  $('#t-review').oninput = e => { if (e.target.id !== 't-note' || !shown) return; const k = shown; k.note = e.target.value; clearTimeout(noting); noting = setTimeout(() => Store.put('takes', k), 500); };
}
function goStep(to) {
  step = to;
  for (const [k] of STEPS) { const s = $('#s-' + k); if (s) s.hidden = k !== to; }
  $$('.stepper [data-step]').forEach(b => { if (b.dataset.step === to) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.disabled = b.dataset.step === 'gaps' && !shown; });
  if (to !== 'watch') { pauseDemo(); pauseMoments(); }
  if (to === 'watch' || to === 'gaps') { stopCam(); if ($('#mirror')) { $('#mirror').hidden = true; $('#frame').hidden = true; } }
  if (to === 'practise') { dropUrl(); $('#t-review').innerHTML = ''; focusNote(); if (camOn && !cam) setCam(true); }
  if (to === 'gaps') review();
}
// One thing to work on, carried over from the last take.
function focusNote() {
  const g = shown?.coach && gapsOf(shown.coach)[0], el = $('#focus');
  el.hidden = !g;
  if (g) el.innerHTML = `${icon('flag')}<div><h2>This time: ${lowerFirst(SKILLS[g.k].title)}</h2><p>${SKILLS[g.k].fix[0]} ${SKILLS[g.k].fix[1]}</p></div>`;
}
const lowerFirst = s => s[0].toLowerCase() + s.slice(1);
export function keydown(e) { if (e.key.toLowerCase() === 'r' && step === 'practise') press(); }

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
  $('#cam').disabled = $('#t-file').disabled = p !== 'idle';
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
  let stream = null, film = null, chunks = [], my, filmAt = 0;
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
      filmAt = performance.now();
    }
    let said = '';
    my = rec = record(stream, { maxSec: hi + 30, silenceStop: 12, minSpoke: 3, onFrame: f => {
      if (!live()) return;
      $('#t-rec').style.setProperty('--level', f.level.toFixed(2));
      $('#t-clock').textContent = mmss(f.t);
      $('#t-bar').style.width = `${f.progress * 100}%`;
      const s = f.t < lo ? 'Keep going' : f.t < hi - 10 ? 'Good length. Finish when you’re ready' : f.t < hi ? 'Time for your last line' : 'Wrap up';
      if (s !== said) { said = s; $('#t-status').textContent = s; }
    } });
    zero = performance.now();
    if (tracker) tracker.track.length = 0;
    stream = null;
    if (checkOn()) speech = startSpeech();
    setPhase('record', 'Keep going', 'Press the button when you finish.');
    const blob = await rec.done, track = film && tracker ? tracker.track.splice(0) : null, lag = filmAt ? (zero - filmAt) / 1000 : 0;
    let video = null;
    if (film) { await new Promise(r => { film.onstop = r; film.stop(); }); film.stream.getAudioTracks().forEach(a => a.stop()); video = new Blob(chunks, { type: film.mimeType }); film = null; }
    if (!live()) return;
    setPhase('busy', 'Listening back…', '');
    const heard = speech ? await speech.finish() : null;
    speech = null;
    if (live()) await keep(t, prompt, { blob, video, heard, track, lag });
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
const SKIP = { // measures that don't suit an exercise, such as flow where long silences are the point
  'l-hold-silence': ['flow', 'pace', 'slow'], 'l-nerves': ['flow', 'pauses', 'slow'], 'l-before': ['flow', 'slow'], 'l-move': ['flow', 'sway'], 'l-audience': ['flow'], 'l-where-pause': ['flow'], 'l-us-link': ['flow'], 'l-us-steps': ['flow'], question: ['flow'], number: ['flow'],
  'l-eyes': ['eyes'], 'l-microphone': ['eyes', 'view', 'hands', 'busy'], 'l-stance': ['view'], 'l-camera': ['view'],
};
// Everything the coach needs from one take. Also run on takes from before the coach existed.
function assess(k, a) {
  const on = t => a.act[Math.round(t / HOP_S)] === 1, voice = voiceReadings(a), body = k.track?.length ? bodyReadings(k.track, on, a.dur) : null;
  k.coach = coach({ a, voice, body, words: k.talk.words, wpm: a.wpm, fillers: findFillers(k.heard), secs: k.talk.secs, skip: SKIP[k.targetId.slice(5)] });
  const eyes = []; if (body) { let from = 0; for (const [x, y] of [...body.away, [a.dur, a.dur]]) { if (x > from) eyes.push([from, x]); from = y; } }
  k.lanes = { dur: Math.round(a.dur * 100) / 100, film: !!body, speech: voice.phrases.map(p => [p.a, p.b]), eyes, hands: body?.moves || [] };
}
async function keep(t, prompt, { blob = null, video = null, heard = null, track = null, lag = 0, a = null }) {
  const text = heard?.text || '';
  a ||= analyzeSamples(await samplesOf(blob), text);
  if (!a.spoke) { toast('We couldn’t hear a voice in that take. Check your microphone in Settings, then record again.'); return; }
  const take = {
    id: 't:' + uid(), targetId: 'talk:' + t.id, targetTitle: t.id === 'quick' ? prompt : t.title, createdAt: Date.now(), blob, mime: (blob || video).type, video, mode: 'talk', speed: 1, seg: null, text: '', focus: null,
    metrics: { ...slim(a), match: null }, model: null, words: null, heard: text, ratings: {}, note: '', track, lag,
    talk: { secs: t.secs, dur: a.dur, words: countWords(text), fillers: findFillers(text).length, pauses: a.pauses.filter(p => p[1] - p[0] >= 0.5).length },
  };
  assess(take, a);
  take.score = coachScore(take.coach);
  take.by = 'coach';
  S.takes.push(take);
  try { await Store.put('takes', take); } catch {
    if (blob) take.video = null; // the film is the big part, so keep the voice if both don't fit
    try { if (!blob) throw 0; await Store.put('takes', take); toast('There wasn’t room for the video, so only your voice was kept.'); } catch { toast('This browser is out of storage, so the take won’t be kept. Export a backup, then delete old takes.'); }
  }
  shown = take;
  if (heard && !text) toast(SPEECH_ERRORS[heard.error] || 'No words were recognised, so there is no filler count.');
  changed('takes');
  list();
  S.busy = false;
  goStep('gaps');
  scrollTo({ top: 0 });
  changed('take', take);
}
// A film made somewhere else goes through the same checks.
async function useFilm(file) {
  const t = talk, prompt = talk.prompt, live = () => talk === t && !!$('#t-rec') && S.busy;
  if (S.busy) return;
  stopAll(); stopCam();
  $('#mirror').hidden = $('#frame').hidden = true;
  S.busy = true;
  setPhase('busy', 'Listening to your film…', 'Keep this tab open.');
  try {
    const x = await samplesOf(file).catch(() => { throw new Error('This browser can’t read the sound in that file. Try an MP4, MOV or WebM film.'); });
    if (x.length > 16000 * 305) throw new Error('That film is longer than 5 minutes. Cut out one part of it, then try again.');
    const a = analyzeSamples(x, '');
    if (!live()) return;
    const isFilm = file.type.startsWith('video'), track = isFilm && a.spoke ? await watch(file) : null;
    if (live()) await keep(t, prompt, isFilm ? { video: file, track, a } : { blob: file, a });
  } catch (e) { if (!e.cancelled) toast(e.message || String(e)); } finally { if (talk === t && $('#t-rec')) { S.busy = false; setPhase('idle'); if (camOn && step === 'practise') setCam(true); } }
}
async function watch(film) {
  study = new AbortController();
  const me = study;
  setPhase('busy', 'Watching your body language…', 'Keep this tab open.');
  try { return await studyFilm(film, p => { if ($('#t-bar')) $('#t-bar').style.width = `${p * 100}%`; }, me.signal); } catch (e) { toast(e.message); return null; } finally { if (study === me) study = null; }
}

// ---------------------------------------------------------------- feedback
const CHECKS = [['hook', 'I opened with a hook, not a greeting'], ['point', 'I had one clear point'], ['example', 'I gave a real example'], ['close', 'I finished on a strong line']];
const RATES = [[1, 'Not yet'], [2, 'Close'], [3, 'Yes']];
const checks = () => (talk.checks ? talk.checks.map((c, i) => ['c' + i, c]) : CHECKS);
const selfCheck = k => `<details ${talk.checks || k.note || Object.values(k.ratings || {}).some(Boolean) ? 'open' : ''}><summary>What only you can judge</summary>
  ${checks().map(([c, q2]) => `<div class="check"><span>${q2}</span><span class="seg" role="group" aria-label="${q2}">${RATES.map(([v, l]) => `<button type="button" data-rate="${c}" data-v="${v}" aria-pressed="${k.ratings?.[c] === v}">${l}</button>`).join('')}</span></div>`).join('')}
  <div class="field"><label for="t-note">One thing to change next time</label><textarea id="t-note" rows="2">${esc(k.note)}</textarea></div></details>`;
async function review() {
  const k = shown, t = talk, el = $('#t-review');
  if (!k || step !== 'gaps') return;
  const mine = takesFor(key()).filter(x => talk.id !== 'quick' || x.targetTitle === k.targetTitle), prev = mine[mine.indexOf(k) - 1], demo = await demoStats(talk.id), here = () => shown === k && talk === t && step === 'gaps' && el.isConnected;
  if (!here()) return;
  const draw = () => { dropUrl(); if (k.video || k.blob) mediaUrl = URL.createObjectURL(k.video || k.blob); showFeedback(el, k, { talk, prev, demo, url: mediaUrl, extra: selfCheck(k), canStudy: !!k.video && !k.track }); };
  draw();
  if (!k.coach && (k.blob || k.video)) {
    try { assess(k, analyzeSamples(await samplesOf(k.blob || k.video), k.heard)); await Store.put('takes', k); } catch { return; }
    if (here()) draw();
  }
}
async function onReview(e) {
  const r = e.target.closest('[data-rate]'), k = shown, go2 = e.target.closest('[data-go]')?.dataset.go;
  if (S.busy) return;
  if (go2 === 'again') { goStep('practise'); scrollTo({ top: 0 }); }
  if (go2 === 'watch') { goStep('watch'); scrollTo({ top: 0 }); }
  if (go2 === 'study') {
    const b = e.target.closest('button'); b.disabled = true; b.textContent = 'Watching your film…'; S.busy = true;
    try { k.track = (await watch(k.video)) || []; assess(k, analyzeSamples(await samplesOf(k.video), k.heard)); k.score = coachScore(k.coach); k.by = 'coach'; await Store.put('takes', k); } catch (x) { toast(x.message); } finally { S.busy = false; if ($('#t-rec')) setPhase('idle'); }
    if (shown === k && step === 'gaps') { review(); list(); }
  }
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
