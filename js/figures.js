// The pictures in lessons, drawn from data. figure([type, ...data, caption]) returns HTML.
// A lesson names the mouth, the bars or the steps, so new lessons need no new drawing. Hands, eyes and posture are shown by real people (js/moments.js).
import { esc, icon } from './util.js';

const svg = (w, h, body, cls = '') => `<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true">${body}</svg>`;
const verdict = (ok, text) => `<span class="verdict ${ok ? 'ok' : 'no'}">${icon(ok ? 'check' : 'x')}<span class="sr">${ok ? 'Do: ' : 'Avoid: '}</span>${esc(text)}</span>`;

// ---------------------------------------------------------------- mouths
// Mouths from the front, painted with light and shade. [half width, half height of the lips, half width, half height of the opening, what shows inside]
const MOUTHS = {
  shut: [37, 11, 0, 0], open: [32, 31, 23, 21, 'tt'], closed: [31, 10, 0, 0], round: [23, 19, 10.5, 9.5], wide: [41, 17, 32, 8, 'full'], th: [35, 21, 27, 11, 'th'], vee: [35, 18, 27, 9, 'vee'],
};
function mouth(name) {
  const [rx, ry, ix, iy, inside] = MOUTHS[name], id = 'm' + Math.random().toString(36).slice(2, 8), x = k => 60 + rx * k, y = k => 50 + ry * k, g = k => `url(#${id}${k})`;
  const stops = list => list.map(([at, c, o = 1]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${o}"/>`).join('');
  const mid = ix ? `A${ix} ${iy} 0 0 ` : '', edge = 60 - (ix || rx * 0.94);
  const teeth = (ty, h, w = ix) => `<rect x="${60 - w}" y="${ty}" width="${2 * w}" height="${h}" rx="3" fill="${g('t')}"/>${[-15, -5, 5, 15].map(d => `<path d="M${60 + d} ${ty + 1}v${h - 2}" stroke="#B9AFA6" stroke-opacity=".45" stroke-width=".7"/>`).join('')}`;
  const tongue = (ty, w, h) => `<ellipse cx="60" cy="${ty}" rx="${w}" ry="${h}" fill="${g('g')}"/><path d="M60 ${ty - h * 0.55}v${h * 0.9}" stroke="#A8444A" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`;
  const show = { tt: teeth(50 - iy - 1, 9) + tongue(50 + iy - 1, 17, 11), full: teeth(42, 8) + teeth(50.6, 8), th: teeth(50 - iy - 1, 8), vee: teeth(40, 13) }[inside] || '';
  return svg(120, 100, `<defs>
      <radialGradient id="${id}s" cx=".45" cy=".3" r=".85">${stops([[0, '#F3CDB2'], [0.6, '#E3AE8E'], [1, '#C98C6C']])}</radialGradient>
      <linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#C9736B'], [0.65, '#AE544F'], [1, '#8E3D3B']])}</linearGradient>
      <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#A74E4A'], [0.4, '#D5817A'], [1, '#BC645D']])}</linearGradient>
      <radialGradient id="${id}d" cx=".5" cy=".35" r=".75">${stops([[0, '#2A0C0E'], [1, '#5A1D20']])}</radialGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#D9D0C6'], [0.35, '#FFFDF8'], [1, '#EAE3DA']])}</linearGradient>
      <radialGradient id="${id}g" cx=".5" cy=".25" r=".8">${stops([[0, '#EE9A97'], [1, '#B84F55']])}</radialGradient>
      <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
      <clipPath id="${id}c"><ellipse cx="60" cy="50" rx="${ix}" ry="${iy}"/></clipPath></defs>
    <rect width="120" height="100" rx="8" fill="${g('s')}"/>
    <path d="M55 ${y(-1.15) - 14}q-2 8-3 13M65 ${y(-1.15) - 14}q2 8 3 13" stroke="#B77758" stroke-opacity=".4" stroke-width="2.5" fill="none" stroke-linecap="round" filter="${g('b')}"/>
    <ellipse cx="60" cy="${y(1.25) + 5}" rx="${rx * 0.62}" ry="4.5" fill="#A96747" opacity=".55" filter="${g('b')}"/>
    <path d="M${x(-1)} 50C${x(-0.7)} ${y(-0.62)} ${x(-0.34)} ${y(-1.16)} ${x(-0.17)} ${y(-1.08)}Q60 ${y(-1.08) + Math.min(5, ry * 0.24)} ${x(0.17)} ${y(-1.08)}C${x(0.34)} ${y(-1.16)} ${x(0.7)} ${y(-0.62)} ${x(1)} 50Z" fill="${g('u')}"/>
    <path d="M${x(-1)} 50C${x(-0.66)} ${y(0.95)} ${x(-0.36)} ${y(1.24)} 60 ${y(1.24)}S${x(0.66)} ${y(0.95)} ${x(1)} 50Z" fill="${g('l')}"/>
    ${ix ? `<ellipse cx="60" cy="50" rx="${ix}" ry="${iy}" fill="${g('d')}"/><g clip-path="${g('c')}">${show}</g><path d="M${edge} 50A${ix} ${iy} 0 0 1 ${120 - edge} 50" fill="none" stroke="#7A2F2E" stroke-opacity=".55" stroke-width="1.6"/>` : `<path d="M${x(-0.96)} 50Q${x(-0.4)} ${name === 'shut' ? 52.5 : 48.5} 60 51T${x(0.96)} 50" fill="none" stroke="#6F2A2A" stroke-width="2" stroke-linecap="round"/>`}
    ${inside === 'th' ? tongue(55, 16, 8) : ''}
    <ellipse cx="${x(-0.12)}" cy="${(50 + iy + y(1.24)) / 2 + (ix ? 0 : 1)}" rx="${rx * 0.36}" ry="${Math.max(1.5, (ry * 1.24 - iy) * 0.2)}" fill="#fff" opacity=".5" filter="${g('b')}"/>
    <path d="M${x(-0.4)} ${y(-0.94)}Q${x(-0.2)} ${y(-1.15)} 60 ${y(-1.08) + Math.min(5, ry * 0.24)}" stroke="#F6C9BC" stroke-opacity=".7" stroke-width="1.4" fill="none" stroke-linecap="round"/>`, 'mouth');
}

// ---------------------------------------------------------------- everything else
const rows = (list, draw) => `<div class="f-rows">${list.map(([label, data, ok]) => `<div class="f-row">${verdict(ok, label)}${draw(data, ok)}</div>`).join('')}</div>`;
function curve(v) {
  const pts = v.map((n, i) => [8 + (i * 384) / (v.length - 1), 62 - n * 6]);
  return pts.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1], m = (px + x) / 2; return `${d}C${m} ${py} ${m} ${y} ${x} ${y}`; }, '');
}
const TYPES = {
  chain: steps => `<ol class="f-chain n${steps.length}">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`,
  mouths: list => `<div class="f-people n${list.length}">${list.map(([label, m, ok]) => `<div>${mouth(m)}${verdict(ok, label)}</div>`).join('')}</div>`,
  levels: list => rows(list, (v, ok) => `<div class="f-bars ${ok ? 'ok' : 'no'}" aria-hidden="true">${v.map(n => `<i style="height:${n * 10}%"></i>`).join('')}</div>`),
  tune: list => rows(list, (v, ok) => svg(400, 66, `<path class="f-tune ${ok ? 'ok' : 'no'}" d="${curve(v)}"/>`)),
  // Words, with _ for silence and # around a filler. More characters make a longer gap.
  time: list => rows(list, (s, ok) => `<div class="f-line ${ok ? 'ok' : 'no'}">${(s.match(/#+[^#]+#+|_+|[^_#]+/g) || []).map(b => (b[0] === '_' ? `<i style="width:${b.length * 9}px"></i>` : b[0] === '#' ? `<em>${esc(b.replace(/#/g, ''))}</em>` : `<span>${esc(b)}</span>`)).join('')}</div>`),
  syll: parts => `<div class="f-syll">${parts.map(([t, s]) => `<span class="${s ? 'on' : ''}">${esc(t)}</span>`).join('')}</div>`,
  pauses: () => `<ol class="f-pauses">${[['After an idea', 'We lost half our customers.', 'Do you know why?', '1 second', 9], ['Before a key word', 'It came down to one word:', 'trust.', '½ second', 5], ['After a question', 'Do you know why?', 'Nobody asked them.', '2 seconds', 18], ['Before your last line', 'That’s the plan.', 'Now it’s your turn.', '2 seconds', 18]].map(([n, a, b, t, w]) => `<li><b>${n}</b><span class="f-say"><span>${a}</span><i style="flex-basis:${w * 5}px">${t}</i><span>${b}</span></span></li>`).join('')}</ol>`,
  band: () => `<div class="f-band"><div class="f-scale"><i style="left:${(55 / 160) * 100}%;width:${(50 / 160) * 100}%"></i>${[[80, 0], [115, 0], [165, 0], [200, 0]].map(([n]) => `<span style="left:${((n - 60) / 160) * 100}%">${n}</span>`).join('')}</div><div class="f-ends"><span>Slow: attention drifts</span><b>Easy to follow</b><span>Fast: words get lost</span></div></div>`,
  room: () => { const seats = [0, 1, 2].flatMap(r => [0, 1, 2, 3, 4, 5, 6].map(c => [80 + c * 40, 26 + r * 32, r * 7 + c])), on = { 1: 1, 11: 2, 19: 3 }; return svg(400, 196, `${seats.filter(s => on[s[2]]).map(([x, y]) => `<path class="f-look" d="M200 172L${x} ${y}"/>`).join('')}${seats.map(([x, y, i]) => `<circle class="${on[i] ? 'f-seat on' : 'f-seat'}" cx="${x}" cy="${y}" r="11"/>${on[i] ? `<text class="f-num" x="${x}" y="${y + 5}">${on[i]}</text>` : ''}`).join('')}<circle class="f-you" cx="200" cy="176" r="13"/><text class="f-text" x="222" y="181">You</text>`) + '<p class="small muted">Sentence 1 to the back left, sentence 2 to the middle right, sentence 3 to the front right.</p>'; },
  stage: () => svg(400, 130, `<rect class="f-stage" x="6" y="6" width="388" height="86" rx="6"/>${[[200, 'Open and close'], [86, 'Point one'], [314, 'Point two']].map(([x, t], i) => `<circle class="${i ? 'f-seat on' : 'f-you'}" cx="${x}" cy="50" r="13"/><text class="f-text mid" x="${x}" y="84">${t}</text>`).join('')}<path class="f-arrow" d="M180 38Q143 18 104 38M108 28l-5 11 12 0"/><path class="f-arrow" d="M220 38Q257 18 296 38M292 28l5 11-12 0"/><text class="f-text mid muted" x="200" y="116">Audience</text>`),
  arc: () => `<div class="f-arc">${svg(400, 110, '<path class="f-tune ok" d="M8 88C70 88 90 70 130 62S210 14 262 14S330 78 392 70"/><circle class="f-you" cx="30" cy="87" r="6"/><circle class="f-you" cx="140" cy="59" r="6"/><circle class="f-you" cx="262" cy="14" r="6"/><circle class="f-you" cx="372" cy="73" r="6"/>')}<ol><li><b>Scene</b>Where, when, who</li><li><b>Trouble</b>What went wrong</li><li><b>Turning point</b>Go slowly here</li><li><b>Meaning</b>What it’s worth to them</li></ol></div>`,
  slides: () => `<div class="f-people wide"><div>${svg(240, 135, `<rect class="f-slide" x="1" y="1" width="238" height="133" rx="5"/><rect class="f-ink" x="16" y="14" width="70" height="7" rx="2"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle class="f-grey" cx="19" cy="${35 + i * 12}" r="1.750"/><rect class="f-grey" x="26" y="${33 + i * 12}" width="${[196, 182, 200, 170, 194, 188, 160, 198][i]}" height="4" rx="1.500"/>`).join('')}`)}${verdict(0, 'A page to read out')}</div>
    <div>${svg(240, 135, '<rect class="f-slide" x="1" y="1" width="238" height="133" rx="5"/><rect class="f-ink" x="16" y="14" width="168" height="11" rx="2"/><rect class="f-ink" x="16" y="30" width="96" height="11" rx="2"/><rect class="f-grey" x="40" y="92" width="34" height="28" rx="2"/><rect class="f-grey" x="86" y="84" width="34" height="36" rx="2"/><rect class="f-talk ok" x="132" y="52" width="34" height="68" rx="2"/><path class="f-arrow" d="M184 84L184 56M178 63l6-8 6 8"/>')}${verdict(1, 'One headline and one picture')}</div></div>`,
};
export function figure([type, ...rest]) {
  const caption = typeof rest.at(-1) === 'string' ? rest.pop() : '';
  return TYPES[type] ? `<figure class="fig" data-fig="${type}">${TYPES[type](...rest)}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>` : '';
}
