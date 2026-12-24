// Watch and copy: every short moment of a real speaker, grouped by what it shows.
import { $, esc, icon } from '../util.js';
import { KINDS, MOMENTS_REAL } from '../../data/moments.js';
import { KIND_PICS } from '../../data/pictures.js';
import { photo } from '../pictures.js';
import { mountMoments, momentById, momentsOfKind, stopMoments } from '../moments.js';

export let title = 'Watch and copy';
export const leave = () => stopMoments();
export function render(el, [id]) {
  const m = momentById(id), kind = KINDS.find(k => k.id === (m ? m.kind : id)) || KINDS[0], list = momentsOfKind(kind.id);
  title = m ? m.name : kind.name;
  el.innerHTML = `<header class="page-head"><div><h1>Watch and copy</h1><p>${MOMENTS_REAL.length} short moments of real speakers. Watch one a few times, turn on the mirror, and do it with them.</p></div></header>
    <nav class="kinds" aria-label="What to watch">${KINDS.map(k => `<a href="#/watch/${k.id}" ${k === kind ? 'aria-current="page"' : ''}>${photo(KIND_PICS[k.id], { credit: false })}<span>${esc(k.name)}</span><span class="n">${momentsOfKind(k.id).length}</span></a>`).join('')}</nav>
    <section aria-label="${esc(kind.name)}"><div id="real"></div></section>`;
  mountMoments($('#real'), list, { start: Math.max(0, list.indexOf(m)) });
  $('.kinds [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  if (m) requestAnimationFrame(() => $('#real')?.scrollIntoView({ block: 'start' }));
}
