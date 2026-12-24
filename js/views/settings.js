// Settings: goal, word check, microphone, look, and your data.
import { $, esc, icon, toast, confirmBox, plural } from '../util.js';
import { S, settings, setSetting, loadState, changed } from '../state.js';
import { Store, Prefs } from '../store.js';
import { speechSupported } from '../speech.js';
import { testMic } from '../recorder.js';
import { FOCUS, MINUTES, startProgram, restartProgram } from '../program.js';
import { exportAll, importAll } from '../backup.js';

export const title = 'Settings';
let stop = null;
export function leave() { stop?.(); stop = null; }
export function applyTheme() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
const opts = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('');
const save = (blob, name) => { const u = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
function reminder(at) { // floating local time, so it follows you across time zones
  const [h, m] = at.split(':'), d = new Date(), pad = n => String(n).padStart(2, '0'), day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`, stamp = d.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shadow Booth//EN', 'BEGIN:VEVENT', `UID:daily-${d.getTime()}@shadow-booth`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${h}${m}00`, 'DURATION:PT20M', 'RRULE:FREQ=DAILY;COUNT=30', 'SUMMARY:Speaking practice', `DESCRIPTION:${location.origin}${location.pathname}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:Speaking practice', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
async function listMics() {
  const all = (await navigator.mediaDevices?.enumerateDevices?.().catch(() => [])) || [], mics = all.filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default');
  const s = $('#mic');
  if (s) s.innerHTML = opts([['', 'System default'], ...mics.map((m, i) => [m.deviceId, m.label || `Microphone ${i + 1}`])], settings.mic);
}
export function render(el, _, rerender) {
  leave();
  const P = settings.program;
  el.innerHTML = `<header class="page-head"><h1>Settings</h1></header>
    ${P ? `<div class="set"><div><h2><label for="focus">Plan</label></h2><p>Changes apply to the days you haven’t finished.</p></div><div class="acts"><select id="focus" aria-label="What to work on">${opts(Object.entries(FOCUS).map(([k, v]) => [k, v[0]]), P.focus)}</select><select id="minutes" aria-label="Time each day">${opts(MINUTES.map(m => [m, `${m} minutes a day`]), P.minutes)}</select><button class="btn quiet" id="restart">Start again from day 1</button></div></div>` : ''}
    <div class="set"><div><h2><label for="at">Daily reminder</label></h2><p>Adds a repeating reminder to your own calendar app.</p></div><div class="acts"><input class="input" id="at" type="time" value="09:00" style="width:130px"><button class="btn" id="remind">${icon('download')}Add to calendar</button></div></div>
    <div class="set"><div><h2><label for="wc">Word check</label></h2><p>${speechSupported ? 'Shows which of your words were understood, and counts pace and fillers in talks. It uses your browser’s speech service, and in Chrome that sends the sound to Google while you record. It’s a guide to clarity, not a grade for each sound.' : 'This browser has no speech recognition. Open the booth in Chrome, Edge or Safari to use it.'}</p></div><input class="switch" id="wc" type="checkbox" role="switch" ${settings.wordCheck ? 'checked' : ''} ${speechSupported ? '' : 'disabled'}></div>
    <div class="set"><div><h2><label for="mic">Microphone</label></h2><p id="mic-note">Test it before a session. Nothing is recorded.</p><div class="bar" style="max-width:320px;margin-top:10px" hidden id="mic-bar"><i style="width:0"></i></div></div><div class="acts"><select id="mic"><option value="">System default</option></select><button class="btn" id="mic-test">${icon('mic')}Test</button></div></div>
    <div class="set"><div><h2><label for="theme">Appearance</label></h2></div><select id="theme">${opts([['system', 'Match this device'], ['light', 'Light'], ['dark', 'Dark']], settings.theme)}</select></div>
    <div class="set"><div><h2>Back up your practice</h2><p>Your practice (${plural(S.takes.length, 'take')}) is stored only in this browser. Export it to keep a copy or move to another device. Videos of your talks and files you added aren’t included.</p><p style="margin-top:8px"><label><input type="checkbox" id="with-audio" checked> Include recordings</label></p></div><div class="acts"><button class="btn" id="export">${icon('download')}Export</button><label class="btn file-btn">Import<input class="sr" id="import" type="file" accept="application/json,.json"></label></div></div>
    <div class="set"><div><h2>What leaves this device</h2><p>Your recordings, films and scores don’t. Video pictures and videos load from YouTube, so YouTube can see that you opened them. Word check, if it’s on, uses your browser’s speech service.</p></div></div>
    <div class="set"><div><h2>Delete everything</h2><p>Removes all takes, scripts, saved lines and files from this browser.</p></div><button class="btn" id="wipe">${icon('trash')}Delete all data</button></div>`;
  listMics();
  if (P) {
    $('#focus').onchange = $('#minutes').onchange = () => { startProgram($('#focus').value, +$('#minutes').value); changed('plan'); toast('Plan updated.'); };
    $('#restart').onclick = async () => { if (await confirmBox({ title: 'Start again from day 1?', body: 'The plan locks again from day 2. Your takes, scores and milestones stay.', yes: 'Start again' })) { restartProgram(); changed('plan'); location.hash = '#/home'; } };
  }
  $('#remind').onclick = () => save(new Blob([reminder($('#at').value || '09:00')], { type: 'text/calendar' }), 'shadow-booth-reminder.ics');
  $('#wc').onchange = e => setSetting('wordCheck', e.target.checked);
  $('#mic').onchange = e => { setSetting('mic', e.target.value); if (stop) { leave(); $('#mic-test').click(); } };
  $('#theme').onchange = e => { setSetting('theme', e.target.value); applyTheme(); };
  $('#mic-test').onclick = async () => {
    const b = $('#mic-test'), bar = $('#mic-bar');
    if (stop) { leave(); bar.hidden = true; b.innerHTML = icon('mic') + 'Test'; return; }
    try {
      const end = await testMic(l => { const i = $('#mic-bar i'); if (i) i.style.width = `${l * 100}%`; });
      if (!b.isConnected) { end(); return; }
      stop = end;
      bar.hidden = false;
      b.innerHTML = icon('stop') + 'Stop';
      $('#mic-note').textContent = 'Say something. The bar should move when you speak.';
      listMics();
    } catch (e) { toast(e.message); }
  };
  $('#export').onclick = async e => { e.target.disabled = true; try { save(await exportAll($('#with-audio').checked), `shadow-booth-${new Date().toISOString().slice(0, 10)}.json`); toast('Backup saved to your downloads.'); } catch { toast('The export didn’t finish. Try again without recordings.'); } e.target.disabled = false; };
  $('#import').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    try { const r = await importAll(f); applyTheme(); toast(`Added ${plural(r.takes, 'take')} and ${plural(r.items, 'saved item')}.${r.bad ? ` ${plural(r.bad, 'damaged take')} skipped.` : ''}`); rerender(); } catch (err) { toast(err.message); }
  };
  $('#wipe').onclick = async () => {
    if (!(await confirmBox({ title: 'Delete all your data?', body: `${plural(S.takes.length, 'take')}, your scripts, saved lines and files will be removed from this browser. This can’t be undone, so export a backup first if you might want them.`, yes: 'Delete all data' }))) return;
    for (const n of ['items', 'files', 'takes']) await Store.clear(n);
    for (const k of ['program', 'earned', 'bestStreak', 'lessons', 'skill-steps']) Prefs.set(k, null);
    Object.assign(settings, { earned: {}, bestStreak: 0 });
    await loadState();
    changed('all');
    toast('All data deleted.');
    rerender();
  };
}
