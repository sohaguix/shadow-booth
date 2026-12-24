// Small helpers shared by every module.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const cancelled = () => Object.assign(new Error('cancelled'), { cancelled: true });

export function fmtTime(t, dec = 1) {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(dec).padStart(dec ? 3 + dec : 2, '0')}`;
}
export function parseTime(str) {
  const parts = String(str).trim().split(':').map(p => (p.trim() === '' ? NaN : Number(p)));
  return parts.some(isNaN) ? NaN : parts.reduce((acc, p) => acc * 60 + p, 0);
}
export const dayStart = ts => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export function daysBack(n) { // the last n days, oldest first, as local midnights
  const t = new Date();
  return Array.from({ length: n }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() - (n - 1 - i)).getTime());
}
export function fmtAgo(ts) {
  const mins = (Date.now() - ts) / 60000;
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${Math.floor(mins)} min ago`;
  const hm = new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const diff = Math.round((dayStart(Date.now()) - dayStart(ts)) / 86400000);
  if (diff === 0) return `Today ${hm}`;
  if (diff === 1) return `Yesterday ${hm}`;
  return `${new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' })} ${hm}`;
}
export const fmtDay = ts => new Date(ts).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtLength = s => (!s ? '' : s < 90 ? `${s} s` : `${Math.round(s / 60)} min`);

const ICONS = {
  plan: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8.5 15l2.3 2.3 4.7-4.3"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', flag: '<path d="M6 20.5v-16M6 5h11.5l-2.5 4 2.5 4H6"/>', star: '<path d="m12 4.5 2.3 4.9 5.2.700-3.8 3.7.900 5.3-4.6-2.6-4.6 2.6.900-5.3L4.5 10.1l5.2-.700z"/>', camera: '<rect x="3.5" y="7" width="12" height="10.5" rx="2"/><path d="m15.5 11 5-2.5v7.5l-5-2.5"/>', shuffle: '<path d="M4 7h3.5l8 10H20M4 17h3.5l2.3-2.9M13.3 9.7 15.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>',
  learn: '<path d="M12 7.500C10 6 7 5.500 4 5.700v12.300c3-.2 6 .3 8 1.800 2-1.500 5-2 8-1.800V5.700C17 5.500 14 6 12 7.500zM12 7.500v12.300"/>', print: '<path d="M7 9V4.500h10V9M7 16.500H4.500V9.500h15v7H17M7 14h10v5.500H7z"/>', sound: '<path d="M5 10v4h3l4.500 3.500v-11L8 10zM16 9.500a4 4 0 0 1 0 5M18.500 7a7.500 7.500 0 0 1 0 10"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.500 19c.400-3.500 2.700-5.300 5.500-5.300s5.100 1.800 5.500 5.300M15.500 5.700a3 3 0 0 1 0 5.700M17 14c2 .600 3.300 2.300 3.600 5"/>', more: '<path d="M4.500 7h15M4.500 12h15M4.500 17h15"/>', form: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.500 9h7M8.500 12.500h7M8.500 16h4"/>', chat: '<path d="M5 5.500h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7.500L7 20v-3.500H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/>',
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  path: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" transform="translate(0 1)"/>',
  library: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/>',
  chart: '<path d="M4 20h16M7 16v-4M12 16V7M17 16v-7"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<path d="M8.500 6v12M15.500 6v12" stroke-width="3"/>', eye: '<path d="M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.600"/>', upload: '<path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 20h14"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>',
  mic: '<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>',
  replay: '<path d="M5 5v5h5M5.5 10A7.5 7.5 0 1 1 4.6 14"/>',
  loop: '<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16 3l3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M8 21l-3-3 3-3"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>', right: '<path d="m9.5 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  external: '<path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>', edit: '<path d="M5 19h3.5L18 9.5 14.5 6 5 15.5z"/>',
  download: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>', file: '<path d="M7 4h7l4 4v12H7zM14 4v4h4"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.01"/>',
};
export const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.750" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

let toastTimer;
export function toast(msg, action) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) $('button', el).onclick = () => { el.hidden = true; action.run(); };
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, action ? 7000 : 4200);
}
export function confirmBox({ title, body, yes, danger = true }) {
  const d = $('#confirm');
  d.innerHTML = `<form method="dialog" class="dlg"><h2>${esc(title)}</h2><p>${esc(body)}</p>
    <div class="acts"><button class="btn" value="no">Cancel</button><button class="btn ${danger ? 'danger-fill' : 'primary'}" value="yes">${esc(yes)}</button></div></form>`;
  d.returnValue = 'no';
  d.showModal();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}
export function sizeCanvas(c) {
  const w = c.clientWidth, h = c.clientHeight, dpr = window.devicePixelRatio || 1;
  if (!w || !h) return null;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h };
}
export function tickStep(span, w) {
  return [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800].find(s => (s / span) * w >= 56) || 3600;
}
