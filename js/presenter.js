// The demo speakers: drawn people who gestures, looks around, breathes in the pauses and moves their mouth to the voice.
import { clamp } from './util.js';
import { CAST } from '../data/cast.js';

// Where each hand goes, from the middle of the body: x, y, shape. y 318 is the waist, 208 the shoulders.
const HOME = { l: [-15, 322, 'rest'], r: [15, 320, 'rest'] };
const POSES = {
  home: HOME, look: HOME, open: { l: [-132, 282, 'palm'], r: [132, 282, 'palm'], brow: 0.4 }, offer: { l: [-22, 324, 'rest'], r: [124, 268, 'palm'], brow: 0.3 },
  one: { l: [-22, 324, 'rest'], r: [98, 214, 'n1'], brow: 0.5 }, two: { l: [-22, 324, 'rest'], r: [98, 214, 'n2'], brow: 0.5 }, three: { l: [-22, 324, 'rest'], r: [98, 214, 'n3'], brow: 0.5 },
  big: { l: [-172, 236, 'side'], r: [172, 236, 'side'], brow: 0.9 }, small: { l: [-36, 268, 'pinch'], r: [36, 268, 'pinch'], tilt: 4 },
  left: { l: [-162, 246, 'palm'], r: [18, 324, 'rest'] }, right: { l: [-18, 324, 'rest'], r: [162, 246, 'palm'] },
  up: { l: [-22, 324, 'rest'], r: [122, 132, 'palm'], brow: 1 }, down: { l: [-66, 330, 'down'], r: [66, 330, 'down'], tilt: -3, smile: -0.3 },
  heart: { l: [-22, 326, 'rest'], r: [-14, 252, 'flat'], tilt: 5, smile: 0.9 }, wave: { l: [-22, 324, 'rest'], r: [128, 156, 'stop'], brow: 0.8, smile: 1, wave: 1 },
  stop: { l: [-22, 324, 'rest'], r: [84, 238, 'stop'] }, mic: { l: [-86, 372, 'rest'], r: [26, 196, 'mic'], smile: 0.6 },
  // Habits and extras for the lesson pictures.
  crossed: { l: [46, 270, 'rest'], r: [-46, 262, 'rest'], smile: -0.5, tilt: -2 }, pockets: { l: [-46, 316, 'none'], r: [46, 316, 'none'], smile: 0 }, slouch: { l: [-70, 384, 'rest'], r: [96, 372, 'rest'], smile: -0.2, tilt: 7, lean: 5, cross: 1 },
  pointing: { l: [-22, 324, 'rest'], r: [136, 226, 'point'], smile: -0.4, brow: -0.3 }, compare: { l: [-128, 258, 'palm'], r: [128, 258, 'palm'], brow: 0.4 },
  face: { l: [-22, 324, 'rest'], r: [36, 166, 'rest'], smile: -0.4, tilt: 4 }, neck: { l: [-22, 324, 'rest'], r: [44, 200, 'flat'], smile: -0.4, tilt: -5 }, tense: { l: [-84, 372, 'rest'], r: [84, 372, 'rest'], smile: -0.4, raise: 13 },
  breathe: { l: [-10, 304, 'flat'], r: [84, 372, 'rest'], breathe: 1 }, stand: { l: [-88, 384, 'rest'], r: [88, 384, 'rest'] },
};
const FINGERS = { // each finger: angle from straight up, length
  palm: [[-58, 13], [-20, 21], [-2, 23], [16, 21], [34, 17]], stop: [[-62, 15], [-16, 23], [-3, 25], [10, 23], [23, 18]], side: [[-60, 14], [-12, 22], [-2, 23], [8, 22], [17, 18]],
  n1: [[-6, 27]], n2: [[-13, 26], [9, 27]], n3: [[-20, 25], [0, 28], [19, 25]], pinch: [[-34, 17], [-10, 19]], flat: [[-44, 12], [-10, 20], [0, 21], [10, 20], [20, 16]], down: [[-40, 12], [-9, 19], [1, 20], [11, 19], [21, 15]], none: [], point: [[0, 32]], rest: [[-30, 10], [-8, 14], [4, 15], [15, 13]], mic: [],
};
const n = v => v.toFixed(1), dots = (cls, list) => list.map(([x, y, q]) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${q}"/>`).join('');
// Hair has a back, drawn behind the neck, and a front, drawn over the face. f is how far the head has turned.
const HAIR = {
  long: { back: '<path class="p-hair" d="M148 122C142 66 176 50 202 50S260 68 253 124C252 150 262 176 250 192C232 204 168 204 150 192C138 176 150 150 148 122z"/>', front: f => `<path class="p-hair" d="M154 124C150 84 172 60 204 60S252 84 246 124C244 104 234 94 ${n(222 + f * 0.4)} 88C206 98 180 100 166 98C158 104 156 112 154 124z"/>` },
  short: { back: '', front: f => `<path class="p-hair" d="M156 124C148 80 168 54 206 53C240 52 254 82 244 124C243 108 239 98 ${n(231 + f * 0.3)} 91C212 99 188 97 ${n(176 + f * 0.3)} 86C166 95 159 108 156 124z"/>` },
  fade: { back: '', front: () => '<path class="p-hair" d="M158 112C153 80 174 61 200 61S247 80 242 112C240 98 234 90 225 87C208 83 192 83 175 87C166 90 160 98 158 112z"/>' },
  bun: { back: '<circle class="p-hair" cx="203" cy="47" r="21"/><path class="p-hair" d="M153 126C147 78 174 57 201 57S255 78 247 126C248 142 244 152 238 158H164C156 152 152 142 153 126z"/>', front: f => `<path class="p-hair" d="M156 124C150 82 174 60 201 60S252 82 244 124C240 106 228 94 ${n(204 + f * 0.6)} 80C180 94 162 106 156 124z"/>` },
  curls: { back: dots('p-hair', [[156, 112, 14], [158, 92, 17], [170, 74, 18], [189, 63, 19], [210, 61, 19], [230, 70, 18], [243, 88, 17], [246, 110, 14]]), front: () => dots('p-hair', [[165, 93, 10], [177, 84, 12], [194, 80, 12], [211, 80, 12], [226, 86, 11], [237, 96, 9]]) },
  bob: { back: '<path class="p-hair" d="M149 122C143 66 176 51 202 51S260 67 253 122C254 146 258 160 250 171C232 178 168 178 152 171C143 160 148 146 149 122z"/>', front: f => `<path class="p-hair" d="M153 132C146 84 170 58 206 58S255 86 247 132C245 110 240 98 ${n(228 + f * 0.4)} 84C214 100 176 104 160 110C156 116 154 124 153 132z"/>` },
  scarf: { back: '<path class="p-hair" d="M145 126C139 70 172 45 200 45S261 70 255 126C257 160 262 184 268 206C240 226 160 226 132 206C138 184 143 160 145 126z"/>', front: f => `<path class="p-hair" fill-rule="evenodd" d="M150 128C145 76 172 54 200 54S255 76 250 128C250 172 232 200 200 200S150 172 150 128zM${n(165 + f * 0.5)} 126C${n(165 + f * 0.5)} 100 180 88 ${n(200 + f * 0.5)} 88S${n(235 + f * 0.5)} 100 ${n(235 + f * 0.5)} 126C${n(235 + f * 0.5)} 156 220 181 ${n(200 + f * 0.5)} 181S${n(165 + f * 0.5)} 156 ${n(165 + f * 0.5)} 126z"/><path class="p-fold" d="M156 96C166 74 182 64 206 62"/>`, over: '<path class="p-hair" d="M148 160H252L264 210Q204 246 136 210z"/><path class="p-fold" d="M150 205Q198 232 246 196"/>' },
};
const WEAR = { // drawn over the top; y is how far the neckline has risen
  crew: () => '', shirt: y => `<path class="p-inner" d="M176 ${n(193 - y)}L200 ${n(214 - y)}L186 ${n(228 - y)}L168 ${n(200 - y)}zM224 ${n(193 - y)}L200 ${n(214 - y)}L214 ${n(228 - y)}L232 ${n(200 - y)}z"/><path class="p-seam" d="M200 ${n(214 - y)}V400"/>`,
  blazer: y => `<path class="p-inner" d="M177 ${n(194 - y)}Q200 ${n(220 - y)} 223 ${n(194 - y)}L204 330H196z"/><path class="p-lapel" d="M174 ${n(194 - y)}L160 ${n(204 - y)}L166 ${n(248 - y)}L198 332L176 ${n(214 - y)}zM226 ${n(194 - y)}L240 ${n(204 - y)}L234 ${n(248 - y)}L202 332L224 ${n(214 - y)}z"/>`,
  hoodie: y => `<path class="p-hood" d="M172 ${n(190 - y)}Q158 ${n(206 - y)} 170 ${n(220 - y)}Q200 ${n(240 - y)} 230 ${n(220 - y)}Q242 ${n(206 - y)} 228 ${n(190 - y)}Q200 ${n(222 - y)} 172 ${n(190 - y)}z"/><path class="p-cord" d="M190 ${n(226 - y)}v26M210 ${n(226 - y)}v22"/>`,
};
const paint = c => `--p-skin:${c.skin};--p-shade:${c.shade};--p-hair:${c.tint};--p-fold:${c.fold || c.tint};--p-inner:${c.inner || c.edge};`, cloth = c => `--p-top:${c.top};--p-edge:${c.edge};`;
function hand(x, y, shape, angle, side) { // drawn pointing up, then turned
  if (shape === 'none') return '';
  const fold = /^n\d|mic|point/.test(shape), f = FINGERS[shape].map(([d, len]) => { const a = (d * side * Math.PI) / 180; return `<path d="M${n(Math.sin(a) * 6)} ${n(-Math.cos(a) * 6)}L${n(Math.sin(a) * len)} ${n(-Math.cos(a) * len)}"/>`; }).join('');
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(1.36)">${shape === 'mic' ? '<path class="p-mic" d="M0 14V-20"/><circle class="p-mic-head" cx="0" cy="-28" r="10"/>' : ''}<g class="p-fingers">${f}</g><ellipse class="p-skin" rx="${fold ? 12 : 11.5}" ry="${fold ? 12.5 : 12}"/>${fold ? '<path class="p-knuckle" d="M-7 -3h12M-7 3h12"/>' : ''}</g>`;
}
const ANGLE = { none: () => 0, point: s => 78 * s, palm: s => 58 * s, side: s => 0 * s, down: s => 150 * s, rest: s => -62 * s, flat: s => -70 * s, pinch: s => -38 * s, stop: () => 0, mic: () => -6, n1: () => 0, n2: () => 0, n3: () => 0 };

export class Presenter {
  constructor(svg, { full = false, who = 'maya' } = {}) {
    this.svg = svg; this.full = full; this.who = CAST[who] || CAST.maya;
    svg.setAttribute('style', paint(this.who) + cloth(this.who));
    this.s = { l: [...HOME.l], r: [...HOME.r], x: 0, look: 0, eye: 0, dip: 0, tilt: 0, brow: 0, smile: 0.4, open: 0, wide: 0.5, lift: 0, walk: 0 };
    this.t = 0; this.blink = 2;
    svg.setAttribute('viewBox', full ? '-440 40 1280 800' : '-52 32 504 315');
    this.draw();
  }
  // now: {pose, look, x, level, stress, silent}. dt in seconds.
  step(now, dt, still = false) {
    const s = this.s, P = POSES[now.pose] || HOME, k = r => (still ? 1 : 1 - Math.exp(-dt * r)), go = (key, to, r) => { s[key] += (to - s[key]) * k(r); };
    this.t += dt;
    for (const h of ['l', 'r']) { const to = P[h]; for (const i of [0, 1]) s[h][i] += (to[i] - s[h][i]) * k(8.5); if (s[h][2] !== to[2] && Math.hypot(to[0] - s[h][0], to[1] - s[h][1]) < 60) s[h][2] = to[2]; }
    const side = { l: -1, r: 1 }[now.look] || 0;
    go('look', side, 6); go('eye', side, 14); go('dip', now.look === 'd' ? 1 : 0, 7);
    go('tilt', P.tilt || 0, 5); go('brow', (P.brow || 0) * (now.silent ? 0.5 : 1) + (now.stress ? 0.4 : 0), 9); go('smile', P.smile ?? 0.5, 4);
    go('open', now.silent ? 0 : clamp(now.level * 1.5, 0, 1), 26); go('wide', now.silent ? 0.5 : 0.35 + 0.5 * Math.abs(Math.sin(this.t * 7.3)), 14);
    go('lift', now.silent ? 1 : 0, P.breathe ? 1.4 : 3);
    const gap = (now.x || 0) - s.x; s.x += clamp(gap, -260 * dt, 260 * dt); if (still) s.x = now.x || 0; go('walk', Math.abs(gap) > 4 ? 1 : 0, 10);
    this.wave = P.wave && !now.silent ? Math.sin(this.t * 11) * 16 : 0; this.belly = P.breathe ? 1 : 0;
    this.nod = now.stress && !still ? 1 : 0; go('nodv', 0, 1); s.nodv = (s.nodv || 0) + ((this.nod ? 1 : 0) - (s.nodv || 0)) * k(12);
    this.blink -= dt; if (this.blink < -0.13) this.blink = 2.2 + Math.random() * 2.6;
    this.draw(still);
  }
  arm(side, [hx, hy, shape], sy) {
    const sx = 58 * side, U = 86, F = 82; let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy); const max = U + F - 3; if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    d = Math.max(d, 26);
    const base = Math.atan2(dy, dx), bend = Math.acos(clamp((U * U + d * d - F * F) / (2 * U * d), -1, 1)), e = [1, -1].map(q => [sx + Math.cos(base + bend * q) * U, sy + Math.sin(base + bend * q) * U]);
    const el = e.sort((p, q) => q[0] * side * 0.35 + q[1] - (p[0] * side * 0.35 + p[1]))[0], wx = sx + dx, wy = sy + dy; // elbows point down and out
    const a = Math.atan2(wy - el[1], wx - el[0]), cuff = [wx - Math.cos(a) * 21, wy - Math.sin(a) * 21];
    const path = `M${n(sx)} ${n(sy + 4)}Q${n(el[0] + (el[0] - sx) * 0.03)} ${n(el[1])} ${n(el[0])} ${n(el[1])}L${n(cuff[0])} ${n(cuff[1])}`;
    const wave = shape === 'stop' ? this.wave || 0 : 0;
    return `<path class="p-sleeve-edge" d="${path}"/><path class="p-sleeve" d="${path}"/>${shape === 'none' ? '' : `<path class="p-wrist" d="M${n(cuff[0] + Math.cos(a) * 4)} ${n(cuff[1] + Math.sin(a) * 4)}L${n(wx)} ${n(wy)}"/>`}${hand(wx, wy, shape, ANGLE[shape](side) + wave, side)}`;
  }
  draw(still) {
    const W = this.who, hair = HAIR[W.hair];
    const s = this.s, idle = still ? 0 : 1, br = Math.sin(this.t * 1.7) * 1.2 * idle, up = s.lift * (this.belly ? 0 : 2.4) + br + (this.raise || 0), sy = 212 - up, belly = this.belly ? s.lift * 9 : 0;
    const f = s.look * 11, hx = s.look * 5 + Math.sin(this.t * 0.8) * 1.4 * idle, hy = -up * 0.7 + (s.nodv || 0) * 4 + s.dip * 5, eye = s.eye * 4.2, ey = s.dip * 4, lid = this.blink < 0 ? 0.1 : 1 - s.dip * 0.45;
    const o = s.open * 13, w = 13 + s.wide * 5 + s.smile * 4 - s.open * 3, c = s.smile * 5, my = 163 + s.dip * 3, mx = 200 + f;
    const mouth = o < 1.6 ? `<path class="p-lipline" d="M${n(mx - w)} ${n(my - c * 0.8)}Q${n(mx)} ${n(my + 2 + c * 1.7)} ${n(mx + w)} ${n(my - c * 0.8)}"/>`
      : `<path class="p-mouth" d="M${n(mx - w)} ${n(my - c * 0.4)}Q${n(mx)} ${n(my - 3.5 - o * 0.25)} ${n(mx + w)} ${n(my - c * 0.4)}Q${n(mx)} ${n(my + 3 + o * 1.35)} ${n(mx - w)} ${n(my - c * 0.4)}z"/><path class="p-teeth" d="M${n(mx - w * 0.62)} ${n(my - 1.2)}Q${n(mx)} ${n(my - 2.4 - o * 0.15)} ${n(mx + w * 0.62)} ${n(my - 1.2)}l-2 3h${n(-w * 1.24 + 4)}z"/>`;
    const eyeAt = (x, near) => { const q = x + f * near; return `<g transform="translate(${n(q)} ${n(128 + ey * 0.6)}) scale(1 ${n(Math.max(0.1, lid))})"><ellipse class="p-white" rx="8.4" ry="6.6"/><circle class="p-iris" cx="${n(eye)}" cy="${n(ey * 0.6)}" r="4.7"/><circle class="p-glint" cx="${n(eye + 1.6)}" cy="-1.800" r="1.300"/></g><path class="p-lash" d="M${n(q - 9.5)} ${n(126.500 + ey * 0.8 + (1 - lid) * 5)}Q${n(q)} ${n(119 + ey * 0.8 + (1 - lid) * 9)} ${n(q + 9.5)} ${n(126 + ey * 0.8 + (1 - lid) * 5)}"/><path class="p-brow" d="M${n(q - 10)} ${n(113 - s.brow * 5 + ey * 0.4)}q10 -6 20 -1"/>`; };
    const cross = this.cross ? 1 : 0, step = Math.sin(this.t * 8) * 26 * s.walk, leg = side => { const k = step * side, a = 24 * side; return `<path class="p-leg" d="M${a} 420Q${n(a + k * 0.4)} 560 ${n(a * (cross ? -0.7 : 1.25) + k)} ${n(724 - Math.max(0, k) * 0.25)}"/><path class="p-shoe" d="M${n(a * (cross ? -0.7 : 1.25) + k - 6)} ${n(738 - Math.max(0, k) * 0.25)}h${22 * side}"/>`; };
    this.svg.innerHTML = `${this.full ? `<path class="p-floor" d="M-440 700H840V840H-440z"/><ellipse class="p-shadow" cx="${n(200 + s.x)}" cy="748" rx="92" ry="12"/>` : ''}<g transform="translate(${n(s.x)} 0)">
      ${this.full ? `<g transform="translate(200 0)">${leg(-1)}${leg(1)}</g>` : ''}
      <g transform="translate(${n(hx * 0.8)} ${n(hy)})">${hair.back}</g>
      <path class="p-neck" d="M182 162h36v34q0 18-18 18t-18-18z"/><path class="p-neck-shade" d="M182 178q18 16 36 0v10q-18 14-36 0z"/>
      <path class="p-top" d="M${n(200 - 24)} ${n(194 - up * 0.6)}Q160 ${n(200 - up)} 142 ${n(204 - up)}Q130 212 ${n(136 - belly * 0.4)} 290Q${n(134 - belly)} 340 138 ${this.full ? 440 : 400}H262Q${n(266 + belly)} 340 ${n(264 + belly * 0.4)} 290Q270 212 258 ${n(204 - up)}Q240 ${n(200 - up)} 224 ${n(194 - up * 0.6)}Q200 ${n(222 - up)} 176 ${n(194 - up * 0.6)}z"/>
      ${W.wear === 'crew' ? `<path class="p-collar" d="M176 ${n(194 - up * 0.6)}Q200 ${n(222 - up)} 224 ${n(194 - up * 0.6)}"/>` : WEAR[W.wear](up * 0.6)}${hair.over || ''}
      <g transform="translate(200 0)">${this.arm(-1, s.l, sy)}${this.arm(1, s.r, sy)}</g>
      <g transform="translate(${n(hx)} ${n(hy)}) rotate(${n(s.tilt)} 200 170)">
        ${W.hair === 'scarf' ? '' : `<ellipse class="p-ear" cx="${n(158 - f * 0.3)}" cy="134" rx="7" ry="11"/><ellipse class="p-ear" cx="${n(242 - f * 0.3)}" cy="134" rx="7" ry="11"/>`}
        <path class="p-face" d="M158 116C158 82 178 72 200 72S242 82 242 116C242 152 226 186 200 186S158 152 158 116z"/>
        <ellipse class="p-cheek" cx="${n(174 + f * 0.8)}" cy="147" rx="9" ry="6"/><ellipse class="p-cheek" cx="${n(226 + f * 0.8)}" cy="147" rx="9" ry="6"/>
        ${eyeAt(182, 0.85)}${eyeAt(218, 0.85)}<path class="p-nose" d="M${n(200 + f * 1.1)} 132q${n(3 + s.look * 3)} 9 -1 13q-3 1 -5 0"/>${W.beard ? `<path class="p-beard" fill-rule="evenodd" transform="translate(${n(f * 0.55)} 0)" d="M159 134C161 170 180 188 200 188S239 170 241 134C236 148 229 153 217 152C206 148 194 148 183 152C171 153 164 148 159 134zM${n(181 + f * 0.45)} ${n(my)}a19 10 0 1 0 38 0a19 10 0 1 0 -38 0z"/>` : ''}${mouth}
        ${hair.front(f)}${W.glasses ? `<path class="p-glasses" d="M${n(182 + f * 0.85 - 13)} ${n(128)}a13 12 0 1 0 26 0a13 12 0 1 0 -26 0M${n(218 + f * 0.85 - 13)} ${n(128)}a13 12 0 1 0 26 0a13 12 0 1 0 -26 0M${n(195 + f * 0.85)} 126q5 -4 10 0"/>` : ''}
      </g></g>`;
  }
}

// One still picture of a pose, for lessons and lists. box is the part of the drawing to show.
export function portrait(pose, { box = '-14 40 428 312', cls = '', extra = '', who = 'maya', ...now } = {}) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), P = new Presenter(svg, { full: /^(stand|slouch)$/.test(pose), who }), q = POSES[pose] || HOME;
  P.blink = 9; P.raise = q.raise || 0; P.cross = q.cross;
  for (let i = 0; i < 3; i++) P.step({ pose, look: 'c', x: 0, level: 0, silent: true, ...now }, 0, true);
  svg.setAttribute('viewBox', box);
  svg.setAttribute('style', paint(P.who) + (/\bno\b/.test(cls) ? '' : cloth(P.who)));
  svg.setAttribute('class', `presenter still ${cls}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.querySelectorAll('.p-floor').forEach(f => f.remove());
  svg.insertAdjacentHTML('beforeend', extra);
  if (q.lean) svg.querySelector('g').setAttribute('transform', `rotate(${q.lean} 200 740)`);
  return svg.outerHTML;
}
// A presenter on their own coloured backdrop, for cards and covers.
export const scene = (who, pose = 'open', o = {}) => `<span class="scene" style="background:${CAST[who].back}">${portrait(pose, { who, box: '-20 18 440 348', ...o })}</span>`;
export const face = who => `<span class="face" style="background:${CAST[who].back}">${portrait('home', { who, box: '130 40 140 160' })}</span>`;
