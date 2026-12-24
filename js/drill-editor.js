// Create or edit a practice script.
import { $, uid } from './util.js';
import { putItem } from './state.js';

let editing = null;
export function openDrillEditor(d = null) {
  editing = d;
  $('#dd-h').textContent = d ? 'Edit script' : 'New script';
  $('#dd-title').value = d?.title || '';
  $('#dd-lines').value = d?.lines.join('\n') || '';
  $('#dd-cue').value = d?.cue || '';
  $('#drill-dlg').showModal();
}
export async function saveScript({ title, lines, cue = '' }) {
  const d = { id: 'd:' + uid(), kind: 'drill', skill: 'My script', createdAt: Date.now(), updatedAt: Date.now(), title, lines, cue };
  await putItem(d);
  location.hash = `#/practice/drill/${encodeURIComponent(d.id)}`;
}
export function initDrillEditor(reload) {
  $('#dd-cancel').onclick = () => $('#drill-dlg').close();
  $('#dd-ins').onclick = e => {
    const mark = e.target.closest('[data-ins]')?.dataset.ins, box = $('#dd-lines');
    if (!mark) return;
    const [a, z] = [box.selectionStart, box.selectionEnd];
    box.setRangeText(mark === '**' ? `*${box.value.slice(a, z).trim() || 'word'}*` : ` ${mark} `, a, z, 'end');
    box.focus();
  };
  $('#drill-form').onsubmit = async e => {
    e.preventDefault();
    const lines = $('#dd-lines').value.split('\n').map(l => l.trim()).filter(Boolean), title = $('#dd-title').value.trim();
    if (!title || !lines.length) return;
    const d = editing || { id: 'd:' + uid(), kind: 'drill', skill: 'My script', createdAt: Date.now() };
    await putItem(Object.assign(d, { title, lines, cue: $('#dd-cue').value.trim(), updatedAt: Date.now() }));
    $('#drill-dlg').close();
    const to = `#/practice/drill/${encodeURIComponent(d.id)}`;
    if (location.hash === to) reload(); else location.hash = to;
  };
}
