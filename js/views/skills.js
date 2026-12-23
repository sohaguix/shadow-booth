// The three skill tracks. Every unit is open: only the daily plan unlocks in order.
import { esc, icon } from '../util.js';
import { TRACKS, TALKS } from '../catalog.js';
import { pathProgress, takesFor } from '../state.js';
import { SOLID_SCORE, SOLID_TAKES, takeScore, grade, mmss } from '../scoring.js';

export let title = 'Skills';
export function render(el, [tab = 'accent']) {
  const track = TRACKS.find(t => t.id === tab) || TRACKS[0], p = pathProgress(track);
  title = track.name;
  el.innerHTML = `<header class="page-head"><div><h1>Skills</h1><p>${esc(track.intro)} A unit is solid after ${SOLID_TAKES} full takes that score ${SOLID_SCORE} or more.</p></div><nav class="seg scroll" aria-label="Skill">${TRACKS.map(t => `<a href="#/skills/${t.id}" ${t === track ? 'aria-current="page"' : ''}>${t.name}</a>`).join('')}</nav></header>
    ${p.levels.map(l => { const solid = l.units.filter(u => u.state === 'solid').length; return `<section class="level" aria-labelledby="l${l.n}">
      <div class="level-info"><h2 id="l${l.n}">Level ${l.n}: ${esc(l.name)}</h2><p>${esc(l.goal)}</p><p class="muted"><b>Move on when:</b> ${esc(l.doneWhen)}</p>
        <div class="bar good" aria-hidden="true"><i style="width:${(solid / l.units.length) * 100}%"></i></div><p class="small muted">${solid} of ${l.units.length} solid. ${esc(l.weeks)}</p></div>
      <ol class="rows units">${l.units.map((u, i) => `<li data-state="${u.state}"><a class="row ${u === p.next ? 'is-next' : ''}" href="#/practice/drill/${u.id}"><span class="unit-n">${u.state === 'solid' ? icon('check') : i + 1}</span>
        <span><span class="t">${esc(u.title)}</span><span class="s">${u.state === 'solid' ? `Solid. Best score ${u.best}` : u.best != null ? `Best score ${u.best}` : u.state === 'started' ? 'Started' : esc(u.skill)}</span></span>
        <span class="pips" role="img" aria-label="${u.good} of ${SOLID_TAKES} good takes">${Array.from({ length: SOLID_TAKES }, (_, k) => `<i class="${k < u.good ? 'on' : ''}"></i>`).join('')}</span></a></li>`).join('')}</ol></section>`; }).join('')}
    ${track.id === 'speaking' ? `<section class="level" aria-labelledby="talks-h"><div class="level-info"><h2 id="talks-h">Talks</h2><p>Put it all together. You get a prompt, a shape to follow and a timer, then feedback on pace, fillers and pauses.</p><p><a class="btn primary" href="#/talk/quick">${icon('mic')}Quick talk</a></p></div>
      <ol class="rows units">${TALKS.map(t => { const l = takesFor('talk:' + t.id), best = l.length ? Math.max(...l.map(takeScore)) : null; return `<li><a class="row" href="#/talk/${t.id}">${icon('mic')}<span><span class="t">${esc(t.title)}</span><span class="s">${mmss(t.secs[0])} to ${mmss(t.secs[1])}</span></span>${best != null ? `<span class="tag ${grade(best)}">${best}</span>` : '<span></span>'}</a></li>`; }).join('')}</ol></section>` : ''}`;
}
