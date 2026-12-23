// Course progress. A lesson is read when its question is answered, and done once its practice is recorded too.
import { settings, takesFor, onChange, changed } from './state.js';
import { Prefs } from './store.js';
import { LESSONS, MODULES, lessonById } from './catalog.js';

export function cleanLessons(o) { // also guards imported backups
  return Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, at]) => lessonById(id) && Number.isFinite(at)));
}
const load = () => { settings.lessons = cleanLessons(Prefs.get('lessons', {})); };
load();
onChange(what => { if (what === 'all') load(); });

export const lessonRead = id => !!settings.lessons[id];
export function markRead(lesson) {
  if (lessonRead(lesson.id)) return;
  settings.lessons[lesson.id] = Date.now();
  Prefs.set('lessons', settings.lessons);
  changed('lesson', lesson);
}
export const practiceKey = l => (l.do.drill ? 'drill:' + l.do.drill : 'talk:' + (l.do.talk || 'l-' + l.id));
export const practised = l => takesFor(practiceKey(l)).length > 0;
export const practiceLink = l => (l.do.drill ? `#/practice/drill/${l.do.drill}?lesson=${l.id}` : l.do.talk ? `#/talk/${l.do.talk}?lesson=${l.id}` : `#/talk/l-${l.id}`);
export const lessonDone = l => lessonRead(l.id) && practised(l);
export const lessonState = l => (lessonDone(l) ? 'solid' : lessonRead(l.id) || practised(l) ? 'started' : 'new');
export const nextLesson = () => LESSONS.find(l => !lessonDone(l) && !lessonRead(l.id)) || LESSONS.find(l => !lessonDone(l)) || null;
export const moduleDone = m => m.lessons.filter(lessonDone).length;
export const courseDone = () => MODULES.reduce((n, m) => n + moduleDone(m), 0);
const words = l => [...l.why, ...l.how, l.key, ...(l.swap || []).flat(), l.quiz[0], ...l.quiz[1]].join(' ').split(/\s+/).length;
export const readMinutes = l => Math.max(2, Math.round(words(l) / 110 + 0.5)); // unhurried reading, plus the picture and the question;
