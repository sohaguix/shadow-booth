// The pictures in lessons, drawn from data. figure([type, ...data, caption]) returns HTML.
// A lesson names the pose, the bars or the steps, so new lessons need no new drawing.
import { portrait } from './presenter.js';
import { esc, icon } from './util.js';

const svg = (w, h, body, cls = '') => `<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true">${body}</svg>`;
const verdict = (ok, text) => `<span class="verdict ${ok ? 'ok' : 'no'}">${icon(ok ? 'check' : 'x')}<span class="sr">${ok ? 'Do: ' : 'Avoid: '}</span>${esc(text)}</span>`;

// ---------------------------------------------------------------- people
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), p = d => `${x2 - 15 * Math.cos(a + d)} ${y2 - 15 * Math.sin(a + d)}`; return `<path class="f-arrow" d="M${x1} ${y1}L${x2} ${y2}M${p(0.6)}L${x2} ${y2}L${p(-0.6)}"/>`; };
// The same drawn speaker as in the demos. Grey clothes mean "not like this".
const AS = { count: 'three', size: 'big', grow: 'up', palm: 'offer', welcome: 'open', high: 'tense', low: 'breathe' };
const ADD = {
  pockets: '<path class="f-pocket" d="M152 296L176 336V360H140V312zM248 296L224 336V360H260V312z"/><path class="f-seam" d="M152 296L176 336M248 296L224 336"/>',
  compare: '<circle class="f-dot" cx="62" cy="212" r="14"/><rect class="f-dot" x="324" y="198" width="28" height="28" rx="4"/>', grow: arrow(384, 250, 384, 120), size: arrow(24, 178, -4, 178) + arrow(376, 178, 404, 178),
  high: arrow(92, 196, 92, 140) + arrow(308, 196, 308, 140), low: arrow(116, 330, 74, 330) + arrow(284, 330, 326, 330),
};
const person = (name, ok) => { const tall = /^(stand|slouch)$/.test(name); return portrait(AS[name] || name, { box: tall ? '20 40 360 730' : '-14 40 428 312', cls: `${ok ? 'ok' : 'no'} ${tall ? 'tall' : ''}`, extra: ADD[name] || '' }); };

// ---------------------------------------------------------------- mouths, seen from the front
const MOUTHS = {
  shut: [36, 9, 27, 2.5], open: [31, 31, 22, 22, 'tt'], closed: [31, 9, 0, 0], round: [19, 20, 9, 10], wide: [40, 15, 31, 7.5, 'full'], th: [34, 19, 26, 11, 'th'], vee: [34, 16, 26, 8, 'vee'],
};
function mouth(name) {
  const [rx, ry, ix, iy, inside] = MOUTHS[name], id = 'm' + Math.random().toString(36).slice(2, 8);
  const extra = { tt: `<rect class="f-teeth" x="40" y="${50 - iy}" width="40" height="9"/><ellipse class="f-tongue" cx="60" cy="${50 + iy}" rx="16" ry="11"/>`, full: '<rect class="f-teeth" x="26" y="42" width="68" height="16"/><path d="M28 50h64" stroke="rgb(0 0 0/.25)"/>', th: `<rect class="f-teeth" x="30" y="${50 - iy}" width="60" height="8"/>`, vee: '<rect class="f-teeth" x="30" y="40" width="60" height="20"/>' }[inside] || '';
  return svg(120, 100, `<defs><clipPath id="${id}"><ellipse cx="60" cy="50" rx="${ix}" ry="${iy}"/></clipPath></defs><ellipse class="f-lip" cx="60" cy="50" rx="${rx}" ry="${ry}"/>
    ${ix ? `<g clip-path="url(#${id})"><rect class="f-dark" width="120" height="100"/>${extra}</g>` : `<path class="f-crease" d="M${61 - rx} 50q${rx - 1} 5 ${2 * rx - 2} 0"/>`}
    ${inside === 'th' ? '<ellipse class="f-tongue" cx="60" cy="56" rx="15" ry="7.5"/>' : inside === 'vee' ? '<path class="f-teeth" d="M42 50h36v8q-18 5-36 0z"/>' : ''}`, 'mouth');
}

// ---------------------------------------------------------------- everything else
const rows = (list, draw) => `<div class="f-rows">${list.map(([label, data, ok]) => `<div class="f-row">${verdict(ok, label)}${draw(data, ok)}</div>`).join('')}</div>`;
function curve(v) {
  const pts = v.map((n, i) => [8 + (i * 384) / (v.length - 1), 62 - n * 6]);
  return pts.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const [px, py] = pts[i - 1], m = (px + x) / 2; return `${d}C${m} ${py} ${m} ${y} ${x} ${y}`; }, '');
}
const TYPES = {
  chain: steps => `<ol class="f-chain n${steps.length}">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`,
  people: list => `<div class="f-people n${list.length}">${list.map(([label, pose, ok]) => `<div>${person(pose, ok)}${verdict(ok, label)}</div>`).join('')}</div>`,
  breath: () => `<div class="f-people">${[['Shoulders lift: a small, tight breath', 'high', 0], ['Belly and ribs widen: a full breath', 'low', 1]].map(([label, pose, ok]) => `<div>${person(pose, ok)}${verdict(ok, label)}</div>`).join('')}</div>`,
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
  camera: () => `<div class="f-people wide"><div>${svg(240, 135, '<rect class="f-room no" x="1" y="1" width="238" height="133" rx="5"/><rect class="f-window" x="60" y="6" width="120" height="84" rx="3"/><path class="f-shade" d="M62 134q0-38 44-42h28q44 4 44 42z"/><ellipse class="f-shade" cx="120" cy="42" rx="33" ry="48"/>')}${verdict(0, 'Low camera, window behind you')}</div>
    <div>${svg(240, 135, '<rect class="f-room" x="1" y="1" width="238" height="133" rx="5"/><path class="f-body lit" d="M66 134q0-32 38-36h32q38 4 38 36z"/><path class="f-skin-line" style="stroke-width:18" d="M120 74v24"/><circle class="f-skin" cx="120" cy="58" r="27"/><path class="f-hair" d="M92 58a28 28 0 0 1 56 0q-9-15-28-15t-28 15z"/><circle cx="111" cy="60" r="2.500" class="f-dark"/><circle cx="129" cy="60" r="2.500" class="f-dark"/><path d="M111 70q9 7 18 0" fill="none" stroke="#5B2A22" stroke-width="2.500" stroke-linecap="round"/>')}${verdict(1, 'Eye level, light on your face')}</div></div>`,
};
export function figure([type, ...rest]) {
  const caption = typeof rest.at(-1) === 'string' ? rest.pop() : '';
  return TYPES[type] ? `<figure class="fig" data-fig="${type}">${TYPES[type](...rest)}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>` : '';
}
