// "Your gaps": the score, the film with the moments marked under it, what to fix first and why, and how it compares.
import { $, $$, esc, icon, fmtAgo, clamp } from './util.js';
import { SKILLS, gapsOf, goodOf } from './coach.js';
import { lessonById, unitById } from './catalog.js';
import { takeScore, grade, GRADE_WORD, mmss } from './scoring.js';
import { findFillers } from './script.js';
import { filmLength } from './body.js';

const LANE = { eyes: 'eyes', hands: 'hands', touch: 'hands', crossed: 'hands' };
const lower = s => s[0].toLowerCase() + s.slice(1);
export function marked(text) {
  let at = 0, out = '';
  for (const f of findFillers(text)) { out += esc(text.slice(at, f.at)) + `<mark>${esc(text.slice(f.at, f.at + f.len))}</mark>`; at = f.at + f.len; }
  return out + esc(text.slice(at));
}
function change(k, prev) {
  if (!prev) return 'Your first take. Next time you’ll see what changed.';
  if (prev.by !== k.by) return 'Scoring is stricter now, so compare from this take on.';
  const d = takeScore(k) - takeScore(prev), old = Object.fromEntries((prev.coach?.all || []).map(x => [x.k, x]));
  const best = (k.coach?.all || []).filter(x => old[x.k]).map(x => ({ ...x, was: old[x.k], by: x.score - old[x.k].score })).sort((a, b) => b.by - a.by)[0];
  const head = d > 0 ? `Up ${d} on your last take.` : d < 0 ? `Down ${-d} on your last take.` : 'The same score as your last take.';
  return `${head}${best?.by >= 8 ? ` Most improved: ${lower(SKILLS[best.k].name)}, from ${lower(best.was.you)} to ${lower(best.you)}.` : ''}`;
}
const bar = (a, b, dur, cls, tag = '') => `<i class="${cls}" style="left:${(clamp(a / dur, 0, 1) * 100).toFixed(2)}%;width:${(clamp((b - a) / dur, 0.004, 1) * 100).toFixed(2)}%">${tag}</i>`;
function timeline(k, gaps) {
  const L = k.lanes, lanes = [['voice', 'Voice', L.speech], ...(L.film ? [['eyes', 'Eyes', L.eyes], ['hands', 'Hands', L.hands]] : [])];
  return `<div class="tl" id="tl"><div class="tl-names">${lanes.map(l => `<span>${l[1]}</span>`).join('')}</div><div class="tl-body" id="tl-body" role="group" aria-label="Your talk over time">${lanes.map(([id, , list]) => `<div class="tl-lane">${list.map(([a, b]) => bar(a, b, L.dur, 'on')).join('')}${gaps.flatMap((g, i) => ((LANE[g.k] || 'voice') === id ? g.moments.map(([a, b]) => bar(a, b, L.dur, 'bad', `<b>${i + 1}</b>`)) : [])).join('')}</div>`).join('')}<span class="tl-head" id="tl-head"></span></div></div>
    <p class="tl-key small"><span><i class="on"></i>${L.film ? 'Speaking, eyes on the camera, hands moving' : 'Speaking'}</span>${gaps.some(g => g.moments.length) ? '<span><i class="bad"></i>A gap from the list</span>' : ''}</p>`;
}
function gapCard(g, i, talk) {
  const s = SKILLS[g.k], l = lessonById(s.lesson), u = s.drill && unitById(s.drill);
  return `<li><details ${i ? '' : 'open'}><summary><span class="gap-n">${i + 1}</span><span><b>${s.title}</b><span class="gap-v">You: ${esc(lower(g.you))}. Aim for ${esc(lower(g.target))}.</span></span>${icon('right', 'chev')}</summary><div class="gap-in">
    ${g.moments.length ? `<div class="moments" role="group" aria-label="Where it happened">${g.moments.map(([a, b, t]) => `<button type="button" class="btn" data-from="${a}" data-to="${b}">${icon('play')}<span class="num">${mmss(a)}</span> ${esc(t)}</button>`).join('')}</div>` : ''}
    <div><h3>Why it matters</h3><p>${s.why}</p></div><div><h3>Do this next time</h3><ol class="steps">${s.fix.map(f => `<li>${f}</li>`).join('')}</ol></div>
    <p class="acts">${l && l.id !== talk.lesson ? `<a class="btn" href="#/learn/${l.id}">${icon('learn')}${esc(l.title)}</a>` : ''}${u ? `<a class="btn" href="#/practice/drill/${u.id}">${icon('mic')}Drill: ${esc(u.title)}</a>` : ''}</p></div></details></li>`;
}
function table(k, prev, demo) {
  const old = Object.fromEntries((prev?.coach?.all || []).map(x => [x.k, x])), rows = k.coach.all, cell = (label, v) => `<td data-label="${label}"${v ? '' : ' class="none"'}>${v ? esc(v) : '<span class="muted">–</span>'}</td>`;
  return `<table class="table cmp"><thead><tr><th>Measure</th><th>You</th>${prev?.coach ? '<th>Last take</th>' : ''}${demo ? '<th>Demo</th>' : ''}<th>Aim for</th></tr></thead><tbody>${rows.map(x => `<tr><th scope="row"><span class="dot ${grade(x.score)}" title="${GRADE_WORD[grade(x.score)]}"></span>${SKILLS[x.k].name}</th>${cell('You', x.you)}${prev?.coach ? cell('Last take', old[x.k]?.you) : ''}${demo ? cell('Demo', demo[x.k === 'slow' ? 'pace' : x.k]) : ''}${cell('Aim for', x.target)}</tr>`).join('')}</tbody></table>`;
}
// el gets the whole screen. `extra` is the self-check that belongs to this exercise.
export function showFeedback(el, k, { talk, prev, demo, url, extra = '', canStudy = false }) {
  const s = takeScore(k), g = grade(s), C = k.coach, gaps = C ? gapsOf(C).slice(0, 3) : [], good = C ? goodOf(C).slice(0, 3) : [], w = (k.heard || '').split(/\s+/).filter(Boolean), more = C ? gapsOf(C).length - gaps.length : 0;
  el.innerHTML = `<div class="fb-top"><div class="score"><b class="num">${s}</b><div><h2>${GRADE_WORD[g]}</h2><p class="muted">${esc(change(k, prev))}</p></div></div><div class="acts"><button class="btn" data-go="watch">${icon('play')}Watch the demo</button><button class="btn primary" data-go="again">${icon('mic')}Try again</button></div></div>
    <div class="fb-grid"><div class="col">
      ${talk.id === 'quick' ? `<p><b>${esc(k.targetTitle)}</b></p>` : ''}
      ${k.video ? `<video id="t-media" class="mirror playback" src="${url}" controls playsinline aria-label="Your talk"></video>` : url ? `<audio id="t-media" class="t-audio" src="${url}" controls aria-label="Your talk"></audio>` : ''}
      ${k.lanes ? timeline(k, gaps) : ''}
      ${canStudy ? `<div class="notice">${icon('eye')}<div><p>This film hasn’t been checked for body language yet.</p><button class="btn" data-go="study">Check my body language</button></div></div>` : !C?.film ? `<div class="notice">${icon('camera')}<div><p>${k.video ? 'We couldn’t see you well enough to check your body language. Face the camera, with light in front of you.' : 'This take is voice only. Turn on <b>Film yourself</b> next time to check your eyes, hands and stance too.'}</p></div></div>` : ''}
      ${w.length > 30 ? `<dl class="ends"><div><dt>You opened with</dt><dd>“${esc(w.slice(0, 14).join(' '))}…”</dd></div><div><dt>You closed with</dt><dd>“…${esc(w.slice(-14).join(' '))}”</dd></div></dl>` : ''}
      ${k.heard ? `<details><summary>What was heard</summary><p class="transcript">${marked(k.heard)}</p></details>` : ''}
      ${extra}
    </div><div class="col">
      ${C ? `<section class="block"><h2>${gaps.length ? 'Fix this first' : 'No big gaps'}</h2>${gaps.length ? `<ol class="gaps">${gaps.map((x, i) => gapCard(x, i, talk)).join('')}</ol>${more > 0 ? `<p class="small muted">${more === 1 ? 'One smaller gap is' : `${more} smaller gaps are`} in the table below. Work on one thing at a time.</p>` : ''}` : '<p>Everything we measured is on target. Try it without notes, or pick a harder talk.</p>'}</section>
      ${good.length ? `<section class="block"><h2>Keep doing this</h2><ul class="keep">${good.map(x => `<li>${icon('check')}<span><b>${SKILLS[x.k].name}</b> ${esc(lower(x.you))}</span></li>`).join('')}</ul></section>` : ''}` : '<p class="muted">Looking for your gaps…</p>'}
    </div></div>
    ${C ? `<section class="block section"><h2>You next to the ${demo ? 'demo' : 'target'}</h2>${table(k, prev, demo)}<p class="small muted">Targets are rules of thumb for clear talks. Lines, sounds and glances are estimates, so trust your own eyes and ears when they disagree.</p></section>` : ''}`;
  const m = $('#t-media', el), body = $('#tl-body', el), lag = k.video ? k.lag || 0 : 0;
  if (!m) return;
  let end = null, sized = null;
  const size = () => (sized ||= k.video ? filmLength(m) : Promise.resolve());
  m.addEventListener('loadedmetadata', size, { once: true });
  const seek = async (a, b) => { await size(); m.currentTime = Math.max(0, a + lag); end = b == null ? null : b + lag; if (b != null) m.play().catch(() => {}); };
  const head = () => { if (!m.isConnected) return; if (k.lanes) $('#tl-head', el).style.left = `${clamp((m.currentTime - lag) / k.lanes.dur, 0, 1) * 100}%`; if (end != null && m.currentTime >= end) { m.pause(); end = null; } if (!m.paused) requestAnimationFrame(head); };
  m.onplay = () => requestAnimationFrame(head); m.onseeked = head;
  if (body) body.onclick = e => { const r = body.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * k.lanes.dur); };
  $$('[data-from]', el).forEach(b => { b.onclick = () => seek(Math.max(0, +b.dataset.from - 0.6), +b.dataset.to + 0.6); });
}
export const when = k => fmtAgo(k.createdAt);
