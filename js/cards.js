// Pictures and cards used on several screens.
import { esc, icon, fmtLength } from './util.js';
import { nameOf, greatTalk } from './catalog.js';
import { courseDone, courseStarted, courseMinutes } from './course.js';
import { photo } from './pictures.js';
import { COURSE_PICS } from '../data/pictures.js';
import { CAST } from '../data/cast.js';

export const paper = who => `--back:${CAST[who].back};--on:${CAST[who].on || '#131C28'}`; // the colour behind a cover
// The picture comes from YouTube. Without a connection the coloured tile stays.
export const thumb = (id, len) => `<span class="thumb"><img src="https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">${len ? `<span class="len num">${fmtLength(len)}</span>` : ''}</span>`;
export const videoCard = (v, from, sub) => `<a class="vid" href="#/practice/yt/${encodeURIComponent(v.id)}${from ? `?from=${from}` : ''}">${thumb(v.id, v.duration)}<span class="t">${esc(v.title)}</span><span class="s">${esc(sub ?? nameOf(v))}</span></a>`;
export const talkCard = (t, v) => `<a class="vid" href="#/speakers/talk/${t.id}">${thumb(t.id, v?.duration)}<span class="t">${esc(t.who)}</span><span class="s">${esc(t.title)}</span></a>`;
export function courseCard(c, big) {
  const n = courseDone(c), all = c.lessons.length;
  return `<a class="course ${big ? 'big' : ''}" href="#/learn/course/${c.id}">${photo(COURSE_PICS[c.id], { big })}<span class="c-body"><span class="t">${esc(c.name)}</span><span class="s">${esc(c.goal)}</span><span class="c-foot small"><span>${n === all ? `${icon('check')}Finished` : courseStarted(c) ? `${n} of ${all} lessons done` : `${all} lessons, about ${courseMinutes(c)} min`}</span>${courseStarted(c) ? `<span class="bar good" aria-hidden="true"><i style="width:${(n / all) * 100}%"></i></span>` : ''}</span></span></a>`;
}
export { greatTalk };
