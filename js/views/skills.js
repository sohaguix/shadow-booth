// Practise: the three skill tracks and the talks. Every unit is open: only the daily plan unlocks in order.
import { esc, icon } from '../util.js';
import { TRACKS, TALKS } from '../catalog.js';
import { pathProgress, takesFor } from '../state.js';
import { SOLID_SCORE, SOLID_TAKES, takeScore, grade, mmss } from '../scoring.js';
import { photo, mini, initial } from '../pictures.js';
import { QUICK_PIC } from '../../data/pictures.js';
import { momentsFor } from '../moments.js';
import { castOf, CAST } from '../../data/cast.js';
import { paper } from '../cards.js';

export let title = 'Practise';
const tabs = now => `<nav class="seg scroll" aria-label="Skill">${[...TRACKS.map(t => [t.id, t.name]), ['talks', 'Talks']].map(([id, n]) => `<a href="#/skills/${id}" ${id === now ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
function talks(el) {
  title = 'Talks';
  el.innerHTML = `<header class="page-head"><div><h1>Practise</h1><p>Watch a real speaker, give your own version, then see your gaps.</p></div>${tabs('talks')}</header>
    <a class="cover slim" href="#/talk/quick" style="${paper('leo')}"><div><h2>Quick talk</h2><p>A surprise topic, 20 seconds to think, one minute to speak.</p><span class="btn primary">${icon('mic')}Give me a topic</span></div>${photo(QUICK_PIC, { big: true })}</a>
    <div class="rows cols talks">${TALKS.map(t => { const l = takesFor('talk:' + t.id), best = l.length ? Math.max(...l.map(takeScore)) : null, who = castOf(t.id); return `<a class="row" href="#/talk/${t.id}">${momentsFor(t.id)[0] ? mini(momentsFor(t.id)[0].video) : initial(who)}<span><span class="t">${esc(t.title)}</span><span class="s">${mmss(t.secs[0])} to ${mmss(t.secs[1])}</span></span>${best != null ? `<span class="tag ${grade(best)}">${best}</span>` : icon('right')}</a>`; }).join('')}</div>`;
}
export function render(el, [tab = 'accent']) {
  if (tab === 'talks') { talks(el); return; }
  const track = TRACKS.find(t => t.id === tab) || TRACKS[0], p = pathProgress(track);
  title = track.name;
  el.innerHTML = `<header class="page-head"><div><h1>Practise</h1><p>${esc(track.intro)} A unit is solid after ${SOLID_TAKES} full takes that score ${SOLID_SCORE} or more.</p></div>${tabs(track.id)}</header>
    ${p.levels.map(l => { const solid = l.units.filter(u => u.state === 'solid').length; return `<section class="level" aria-labelledby="l${l.n}">
      <div class="level-info"><h2 id="l${l.n}">Level ${l.n}: ${esc(l.name)}</h2><p>${esc(l.goal)}</p><p class="muted"><b>Move on when:</b> ${esc(l.doneWhen)}</p>
        <div class="bar good" aria-hidden="true"><i style="width:${(solid / l.units.length) * 100}%"></i></div><p class="small muted">${solid} of ${l.units.length} solid. ${esc(l.weeks)}</p></div>
      <ol class="rows units">${l.units.map((u, i) => `<li data-state="${u.state}"><a class="row ${u === p.next ? 'is-next' : ''}" href="#/practice/drill/${u.id}"><span class="unit-n">${u.state === 'solid' ? icon('check') : i + 1}</span>
        <span><span class="t">${esc(u.title)}</span><span class="s">${u.state === 'solid' ? `Solid. Best score ${u.best}` : u.best != null ? `Best score ${u.best}` : u.state === 'started' ? 'Started' : esc(u.skill)}</span></span>
        <span class="pips" role="img" aria-label="${u.good} of ${SOLID_TAKES} good takes">${Array.from({ length: SOLID_TAKES }, (_, k) => `<i class="${k < u.good ? 'on' : ''}"></i>`).join('')}</span></a></li>`).join('')}</ol></section>`; }).join('')}`;
}
