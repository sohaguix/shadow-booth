// Pictures on cards and covers: real speakers, loaded from YouTube. Without a connection the coloured tile stays.
import { esc } from './util.js';
import { CAST } from '../data/cast.js';
import { TALL } from '../data/moments.js';

const url = (id, size) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${size}.jpg`;
const tag = (src, lazy) => `<img src="${src}" alt="" ${lazy ? 'loading="lazy" ' : ''}decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`;
// A photo of a real speaker with their name on it. big: for covers.
export const photo = ([id, n, who], { big = false, credit = true } = {}) => `<span class="photo ${big ? 'big' : ''}">${tag(url(id, big ? (n ? `maxres${n}` : 'maxresdefault') : n ? `sd${n}` : 'sddefault'), !big)}${credit ? `<span class="credit">${esc(who)}</span>` : ''}</span>`;
// A small square one, from the middle of a video.
export const mini = id => `<span class="mini ${TALL.has(id) ? 'tall' : ''}">${tag(url(id, 'hq2'), true)}</span>`;
export const poster = (id, tall) => (tall ? tag(url(id, 'oar2'), false).replace('this.remove()', `this.onerror=null;this.src='${url(id, 'hqdefault')}'`) : tag(url(id, 'sddefault'), false));
// The people who only have a voice get their initial, not a face.
export const initial = who => `<span class="initial" style="--back:${CAST[who].back};--on:${CAST[who].on || '#131C28'}" aria-hidden="true">${CAST[who].name[0]}</span>`;
