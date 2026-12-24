// Content provider. The hosted site reads the files in data/. When serve.py is running, the same calls also use its
// API, which adds caption words, new uploads and search across every prepared video.
import { DRILLS, UNITS as ACCENT, PATH, DRILL_VOICE } from '../data/content.js';
import { COURSES as LIST, DAY_LESSONS } from '../data/course/index.js';
import { TEACHERS, GREAT_TALKS } from '../data/speakers.js';
import { VOICE_LINES } from '../data/voices.js';
import { PHRASES, PROMPTS } from '../data/phrases.js';
import { WARMUPS, ARTICULATION, ARTICULATION_LEVELS, SPEAKING, SPEAKING_LEVELS, TALKS, PROGRAM, QUICK } from '../data/speaker.js';

const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname);
const names = k => Object.fromEntries(Object.entries(TEACHERS).map(([id, t]) => [id, t[k]]));
export const SPEAKER = names('name'), SHORT = names('short');
const greatTalks = new Map(GREAT_TALKS.map(t => [t.id, t]));
export const greatTalk = id => greatTalks.get(id);
export const nameOf = v => greatTalk(v?.id)?.who || SPEAKER[v?.speaker] || v?.author || '';
export const shortOf = v => greatTalk(v?.id)?.who || SHORT[v?.speaker] || 'The speaker';
const videos = new Map(), lineCache = new Map();
let clips = { american: {}, vinh: {} };
export const catalog = { server: false };
const json = async (url, opt) => { const r = await fetch(url, opt); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status, body: await r.json().catch(() => ({})) }); return r.json(); };

export async function loadCatalog() {
  const [list, words] = await Promise.all([json('data/videos.json'), json('data/clips.json').catch(() => clips)]);
  for (const v of list) videos.set(v.id, v);
  clips = words;
}
// Live extras from serve.py. Never blocks the first screen.
export async function connectServer(onChange) {
  if (!LOCAL) return;
  try {
    const ready = await json('api/ready', { cache: 'no-store' });
    catalog.server = true;
    for (const [id, n] of Object.entries(ready.videos)) {
      const t = ready.titles[id] || {}, v = videos.get(id);
      if (v) v.lines = n; else if (t.title) videos.set(id, { id, title: t.title, speaker: /rachel/i.test(t.author) ? 'american' : /vinh giang/i.test(t.author) ? 'vinh' : null, author: t.author, lines: n, topics: [], date: '' });
    }
    onChange();
    for (const [speaker, channel] of [['american', 'rachel'], ['vinh', 'vinh']]) {
      const feed = await json(`api/feed?channel=${channel}`, { cache: 'no-store' }).catch(() => null);
      for (const f of feed?.videos || []) {
        const v = videos.get(f.videoId);
        if (v) v.date ||= f.date; else videos.set(f.videoId, { id: f.videoId, title: f.title, speaker, date: f.date, lines: 0, topics: [] });
      }
    }
    onChange();
  } catch { /* opened without serve.py */ }
}
export const allVideos = () => [...videos.values()];
export const getVideo = id => videos.get(id);
export function addVideo(v) { videos.set(v.id, { topics: [], date: '', lines: 0, speaker: null, ...videos.get(v.id), ...v }); }
export const videosOf = speaker => allVideos().filter(v => v.speaker === speaker).sort((a, b) => (b.lines > 0) - (a.lines > 0));
// Videos on one sound, from as many American teachers as possible.
export function lessonsFor(topic) {
  const seen = {}, turn = v => (seen[v.speaker] = (seen[v.speaker] || 0) + 1);
  return allVideos().filter(v => TEACHERS[v.speaker]?.accent === 'American' && v.topics.includes(topic)).sort((a, b) => (b.lines > 0) - (a.lines > 0)).map(v => [turn(v), v]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]);
}

// → { status: ready | none | busy | tool, lines: [{start, end, text}], words: bool, pending: bool }
export async function getLines(id, { fresh = false } = {}) {
  const hit = lineCache.get(id);
  if (hit && !fresh) return hit;
  let out;
  if (catalog.server) {
    try {
      const j = await json(`api/lines?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      out = { status: 'ready', lines: j.lines, words: !j.timingsOnly, pending: !!j.pending };
    } catch (e) { out = { status: { rate_limited: 'busy', missing_tool: 'tool' }[e.body?.error] || 'none', lines: [] }; }
  } else {
    out = await json(`data/lines/${encodeURIComponent(id)}.json`)
      .then(rows => ({ status: 'ready', words: false, pending: false, lines: rows.map(([start, end]) => ({ start, end, text: '' })) }))
      .catch(() => ({ status: 'none', lines: [] }));
  }
  if (out.status === 'ready' && !out.pending) lineCache.set(id, out);
  return out;
}
export async function findClips(word, speaker) {
  const q = word.toLowerCase().replace(/’/g, "'").trim();
  if (catalog.server) {
    const j = await json(`api/find?q=${encodeURIComponent(q)}&limit=6&speaker=${speaker}`).catch(() => null);
    if (j?.results?.[q]?.length) return j.results[q];
  }
  return clips[speaker]?.[q] || [];
}
export const hasClip = (word, speaker) => !!clips[speaker]?.[word.toLowerCase().replace(/’/g, "'")];
export { PATH, DRILL_VOICE, TALKS, PROGRAM, TEACHERS, GREAT_TALKS, PHRASES, PROMPTS };
export const QUICKS = [...QUICK, ...Object.values(PROMPTS).flat()];
export const WARM = [ACCENT.find(u => u.id === 'art-warmup'), ...WARMUPS];
WARM[0].sounds = true; // nonsense syllables, so there are no words to check
export const TRACKS = [
  { id: 'accent', name: 'American accent', unit: 'Accent unit', levels: PATH.levels, intro: 'From single sounds to natural speech in about 12 weeks.' },
  { id: 'articulation', name: 'Articulation', unit: 'Articulation unit', levels: ARTICULATION_LEVELS, intro: 'Train your lips, tongue and jaw so every word arrives.' },
  { id: 'speaking', name: 'Public speaking', unit: 'Speaking unit', levels: SPEAKING_LEVELS, intro: 'Voice, message, openings, closings and staying calm in the room.' },
];
const byId = new Map([...ACCENT, ...ARTICULATION, ...SPEAKING, ...DRILLS, ...WARMUPS, ...PHRASES.map(p => ({ id: 'ph-' + p.id, title: p.name, skill: 'Phrases', cue: p.cue, lines: p.lines })), ...VOICE_LINES].map(u => [u.id, u]));
const places = new Map();
for (const t of TRACKS) { t.order = t.levels.flatMap(l => l.units); for (const l of t.levels) for (const id of l.units) places.set(id, { track: t, level: l }); }
export const placeOf = id => places.get(id) || null; // which track and level a unit belongs to
export const unitById = id => (places.has(id) ? byId.get(id) : undefined);
export const drillById = id => byId.get(id);
export const UNITS = TRACKS.flatMap(t => t.order.map(id => byId.get(id)));
export const COURSES = LIST.map(c => {
  const course = { ...c }, modules = c.modules.map((m, i) => ({ ...m, n: i + 1, course }));
  const lessons = modules.flatMap(m => m.lessons.map((l, i) => Object.assign(l, { module: m, course, n: i + 1 })));
  lessons.forEach((l, i) => { l.prev = lessons[i - 1]; l.next = lessons[i + 1]; });
  return Object.assign(course, { modules, lessons });
});
export const CORE = COURSES[0]; // the one the 30-day plan teaches
export const courseById = id => COURSES.find(c => c.id === id);
export const LESSONS = COURSES.flatMap(c => c.lessons);
const lessonIds = new Map(LESSONS.map(l => [l.id, l]));
export const lessonById = id => lessonIds.get(id);
export const lessonForUnit = id => LESSONS.find(l => l.do.drill === id);
export { DAY_LESSONS };
// Exercises written for one lesson open on the talk screen, as "l-" and the lesson's id.
const lessonTalks = new Map(LESSONS.filter(l => l.do.say).map(l => ['l-' + l.id, { ...l.do.say, id: 'l-' + l.id, title: l.title, lesson: l.id }]));
export const talkById = id => lessonTalks.get(id) || TALKS.find(t => t.id === id);
