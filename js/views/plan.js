// The 30-day plan. Finishing a day unlocks the next.
import { $, esc, icon } from '../util.js';
import { PROGRAM } from '../catalog.js';
import { settings } from '../state.js';
import { DAYS, FOCUS, dayDone, doneCount, today, tasksFor, goAhead } from '../program.js';
import { setup } from './home.js';

export const title = 'Plan';
export function render(el, _, rerender) {
  if (!settings.program) { setup(el, rerender); return; }
  const T = today(), P = settings.program, open = T.next?.n;
  el.innerHTML = `<header class="page-head"><div><h1>Your 30-day plan</h1><p>${FOCUS[P.focus][0]}, about ${P.minutes} minutes a day. Finish a day’s tasks to unlock the next.</p></div><a class="btn" href="#/settings">${icon('settings')}Change the plan</a></header>
    <div class="planbar"><div class="bar good"><i style="width:${(doneCount() / 30) * 100}%"></i></div><span class="small muted">${doneCount()} of 30 days done</span></div>
    ${PROGRAM.map((w, i) => `<section class="level" aria-labelledby="w${i}"><div class="level-info"><h2 id="w${i}">Week ${i + 1}: ${esc(w.name)}</h2><p>${esc(w.goal)}</p></div>
      <ol class="rows units">${DAYS.slice(i * 5, i * 5 + 5).map(d => {
        const done = dayDone(d.n), now = d.n === open, tasks = done || now ? tasksFor(d.n) : [], sub = done ? 'Done. Open it to repeat the talk' : now ? `${tasks.filter(t => t.done).length} of ${tasks.length} tasks done` : `Unlocks after day ${d.n - 1}`;
        const inner = `<span class="unit-n">${done ? icon('check') : now ? d.n : icon('lock')}</span><span><span class="t">${esc(d.title)}</span><span class="s">Day ${d.n}. ${sub}</span></span>${d.challenge ? `<span class="tag ${done ? 'good' : ''}">${icon('flag')}<span class="hide-m">Challenge</span></span>` : done || now ? icon('right') : '<span></span>'}`;
        return `<li data-state="${done ? 'solid' : now ? 'started' : 'locked'}">${done ? `<a class="row" href="#/talk/${d.talk}">${inner}</a>` : now ? `<a class="row is-next" href="#/home" id="open-day">${inner}</a>` : `<div class="row">${inner}</div>`}</li>`;
      }).join('')}</ol></section>`).join('')}`;
  if ($('#open-day')) $('#open-day').onclick = () => { if (T.closed) goAhead(); };
}
