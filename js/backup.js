// Export and import everything as one file, so practice can move between browsers and computers.
import { Store, Prefs } from './store.js';
import { S, settings, loadState, changed } from './state.js';
import { cleanProgram } from './program.js';
import { cleanLessons } from './course.js';

const KEYS = ['speed', 'mode', 'speaker', 'theme'];
const toData = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
function toBlob(url) {
  const m = /^data:(audio\/[\w.+-]+(?:;codecs=[\w."-]+)?);base64,([A-Za-z0-9+/=]*)$/.exec(url);
  if (!m) throw new Error('bad audio');
  return new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] });
}
export async function exportAll(withAudio) {
  const parts = [`{"app":"shadow-booth","version":1,"exportedAt":${Date.now()},"settings":${JSON.stringify(Object.fromEntries(KEYS.map(k => [k, settings[k]])))},"program":${JSON.stringify(settings.program || null)},"earned":${JSON.stringify(settings.earned || {})},"lessons":${JSON.stringify(settings.lessons || {})},"steps":${JSON.stringify(Prefs.get('skill-steps', {}))},"items":${JSON.stringify(S.items.filter(i => i.source !== 'file'))},"takes":[`];
  for (let i = 0; i < S.takes.length; i++) { // one take at a time, so long histories don't fill memory
    const { blob, video, track, ...rest } = S.takes[i]; // film is too big for a backup file
    parts.push((i ? ',' : '') + JSON.stringify({ ...rest, audio: withAudio && blob ? await toData(blob) : null }));
  }
  parts.push(']}');
  return new Blob(parts, { type: 'application/json' });
}
export async function importAll(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('That file isn’t a Shadow Booth backup.'); }
  if (data?.app !== 'shadow-booth' || !Array.isArray(data.takes) || !Array.isArray(data.items)) throw new Error('That file isn’t a Shadow Booth backup.');
  if (data.version > 1) throw new Error('That backup is from a newer version. Reload this page, then try again.');
  const have = new Set([...S.takes, ...S.items].map(x => x.id));
  let takes = 0, items = 0, bad = 0;
  for (const i of data.items) if (typeof i?.id === 'string' && /^(clip|drill|video)$/.test(i.kind) && !have.has(i.id)) { await Store.put('items', i); items++; }
  for (const t of data.takes) {
    if (typeof t?.id !== 'string' || !isFinite(t.createdAt) || typeof t.metrics?.rangeSt !== 'number') { bad++; continue; }
    if (have.has(t.id)) continue;
    if (t.talk && !(Array.isArray(t.talk.secs) && [t.talk.dur, t.talk.words, t.talk.fillers, t.talk.pauses, ...t.talk.secs].every(Number.isFinite))) { bad++; continue; }
    const { audio, video, track, coach, lanes, ...rest } = t; // the coach works these out again from the recording
    try { await Store.put('takes', { ...rest, blob: audio ? toBlob(audio) : null }); takes++; } catch { bad++; }
  }
  for (const k of KEYS) if (data.settings?.[k] != null) Prefs.set(k, settings[k] = data.settings[k]);
  const P = cleanProgram(data.program), count = p => Object.values(p?.days || {}).filter(d => d.at).length;
  if (P && (!settings.program || count(P) > count(settings.program))) Prefs.set('program', P);
  Prefs.set('lessons', { ...cleanLessons(data.lessons), ...settings.lessons });
  const steps = {};
  for (const [id, l] of Object.entries(data.steps || {})) if (/^[a-z-]{1,20}$/.test(id) && Array.isArray(l)) steps[id] = [0, 1, 2].map(i => l[i] === true);
  Prefs.set('skill-steps', { ...steps, ...Prefs.get('skill-steps', {}) });
  await loadState();
  changed('all');
  return { takes, items, bad };
}
