// Phones only: the screens that don't fit in the tab bar.
import { icon, plural } from '../util.js';
import { streak } from '../state.js';
import { doneCount, rank } from '../program.js';

export const title = 'More';
export function render(el) {
  const s = streak(), r = rank();
  const row = (k, ic, t, sub) => `<a class="row" href="#/${k}">${icon(ic)}<span><span class="t">${t}</span><span class="s">${sub}</span></span>${icon('right')}</a>`;
  el.innerHTML = `<header class="page-head"><div><h1>More</h1></div></header><nav class="rows" aria-label="More pages">
    ${row('plan', 'plan', 'Plan', `${doneCount()} of 30 days done`)}
    ${row('guide', 'star', 'Skills', 'Every speaking skill, with real examples and steps')}
    ${row('voices', 'sound', 'Voices', 'Fourteen voices, twelve everyday lines')}
    ${row('speakers', 'people', 'Speakers', 'Teachers and great talks to study')}
    ${row('library', 'library', 'Library', 'Videos, templates, phrases and your scripts')}
    ${row('progress', 'chart', 'Progress', `${r.name} speaker${s ? `, ${plural(s, 'day')} in a row` : ''}`)}
    ${row('settings', 'settings', 'Settings', 'Microphone, plan, backup and privacy')}</nav>`;
}
