// The list of recordings: who says which rows into which file. Used by voice.py and measure.mjs.
import { createHash } from 'crypto';
import { SCRIPTS } from '../data/demos/scripts.js';
import { castOf } from '../data/cast.js';
import { VOICE_LINES, lineRows } from '../data/voices.js';

const rowsOf = id => SCRIPTS[id].split('\n').map(r => { const [act, text, gap] = r.split('|').map(s => s.trim()); return { act, text, gap: +gap }; });
const job = (kind, id, who, rows, file, gain) => ({ kind, id, who, rows, file, gain, key: createHash('md5').update(JSON.stringify([who, rows.map(r => [r.text, r.gap]), gain])).digest('hex').slice(0, 12) });
// Lines that are the lesson about volume are made softer or louder on purpose.
const GAIN = { 'l-vt-steps': { 0: 1, 1: 0.75, 2: 0.45, 3: 0.5, 4: 1.6, 5: 0.75 }, 'sk-monotone': { 0: 0.8 } };
export const jobs = () => [
  ...Object.keys(SCRIPTS).map(id => job('demos', id, castOf(id), rowsOf(id), `audio/demos/${id}.mp3`, GAIN[id])),
  ...VOICE_LINES.map(l => job('lines', l.id, l.who, lineRows(l).map(r => ({ act: r.pose, text: r.text, gap: r.gap })), l.audio)),
];
