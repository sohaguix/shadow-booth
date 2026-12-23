// App state, and the questions every screen asks about progress.
import { Store, Prefs } from './store.js';
import { takeScore, SOLID_SCORE, SOLID_TAKES } from './scoring.js';
import { TRACKS, unitById, drillById, addVideo, getVideo } from './catalog.js';
import { dayStart } from './util.js';

export const S = { items: [], files: [], takes: [], target: null, review: null, busy: false };
export const settings = {
  wordCheck: Prefs.get('wordCheck', null), mic: Prefs.get('mic', ''), theme: Prefs.get('theme', 'system'),
  speed: Prefs.get('speed', 1), mode: Prefs.get('mode', 'echo'), speaker: Prefs.get('speaker', 'american'),
};
export function setSetting(k, v) { settings[k] = v; Prefs.set(k, v); }

const subs = new Set();
export const onChange = fn => { subs.add(fn); };
export const changed = (what, data) => subs.forEach(fn => fn(what, data));

export async function loadState() {
  [S.items, S.files, S.takes] = await Promise.all(['items', 'files', 'takes'].map(n => Store.all(n)));
  S.takes.sort((a, b) => a.createdAt - b.createdAt);
  for (const i of S.items) {
    if (i.kind === 'video') addVideo({ id: i.videoId, title: i.title, author: i.author, mine: true, date: '', itemId: i.id });
    else if (i.kind === 'clip' && i.source === 'yt' && !getVideo(i.videoId)) addVideo({ id: i.videoId, title: i.videoTitle || 'YouTube video' });
  }
}
export const myDrills = () => S.items.filter(i => i.kind === 'drill');
export const findDrill = id => drillById(id) || myDrills().find(d => d.id === id);
export const clipsOf = (source, id) => S.items.filter(i => i.kind === 'clip' && i.source === source && (source === 'yt' ? i.videoId : i.fileId) === id).sort((a, b) => a.start - b.start);
export const takesFor = key => S.takes.filter(t => t.targetId === key);

export function unitStatus(id) {
  const takes = takesFor('drill:' + id).filter(t => t.focus == null);
  const good = takes.filter(t => takeScore(t) >= SOLID_SCORE).length;
  const best = takes.length ? Math.max(...takes.map(takeScore)) : null;
  return { state: good >= SOLID_TAKES ? 'solid' : takesFor('drill:' + id).length ? 'started' : 'new', good: Math.min(good, SOLID_TAKES), takes: takes.length, best };
}
export function pathProgress(track = TRACKS[0]) {
  const levels = track.levels.map(l => ({ ...l, units: l.units.map(id => ({ ...unitById(id), ...unitStatus(id) })) }));
  const flat = levels.flatMap(l => l.units), next = flat.find(u => u.state !== 'solid') || flat[0];
  return { levels, solid: flat.filter(u => u.state === 'solid').length, total: flat.length, next, level: levels.find(l => l.units.includes(next)) };
}
export const takesOn = day => S.takes.filter(t => dayStart(t.createdAt) === day);
// Days practised without a break. One missed day in any seven is a rest day and doesn't end the streak.
export function streak() {
  const days = new Set(S.takes.map(t => dayStart(t.createdAt))), d = new Date(dayStart(Date.now()));
  if (!days.has(d.getTime())) d.setDate(d.getDate() - 1);
  let n = 0, sinceRest = 7;
  for (;;) {
    if (days.has(d.getTime())) { n++; sinceRest++; } else {
      const before = new Date(d);
      before.setDate(before.getDate() - 1);
      if (sinceRest < 6 || !days.has(before.getTime())) return n;
      sinceRest = 0;
    }
    d.setDate(d.getDate() - 1);
  }
}
// Words the recogniser missed, most recent attempts first. A word leaves the list after two clean attempts in a row.
export function weakWords(limit = 12) {
  const by = new Map();
  for (const t of S.takes) for (const x of t.words?.list || []) {
    if (x.skip || x.cut || x.w.length < 2) continue;
    const k = x.w.toLowerCase().replace(/’/g, "'"), e = by.get(k) || { word: x.w.toLowerCase(), tries: [], heard: null, from: null };
    e.tries.push(x.ok);
    if (!x.ok) { e.heard = x.heard; e.from = t.targetId; }
    by.set(k, e);
  }
  return [...by.values()].filter(e => e.tries.includes(false) && !e.tries.slice(-2).every(Boolean))
    .map(e => ({ ...e, missed: e.tries.filter(x => !x).length })).sort((a, b) => b.missed - a.missed).slice(0, limit);
}
export async function removeTakes(ids) {
  const set = new Set(ids), gone = S.takes.filter(t => set.has(t.id));
  S.takes = S.takes.filter(t => !set.has(t.id));
  for (const id of set) await Store.del('takes', id);
  changed('takes');
  return gone;
}
export async function restoreTakes(list) {
  for (const t of list) await Store.put('takes', t);
  S.takes = [...S.takes, ...list].sort((a, b) => a.createdAt - b.createdAt);
  changed('takes');
}
export async function removeItem(id) { S.items = S.items.filter(i => i.id !== id); await Store.del('items', id); changed('items'); }
export async function putItem(item) { if (!S.items.includes(item)) S.items.push(item); await Store.put('items', item); changed('items'); }
