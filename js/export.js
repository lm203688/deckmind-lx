/* DeckMind export: CSV + JSON for backup / Anki interop. */
import { stateName } from './study.js';

function esc(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export async function exportCSV() {
  const all = await window.DMdb.getAllCards();
  const rows = [['deck', 'front', 'back', 'hint', 'state']];
  all.forEach((c) => {
    rows.push([esc(c.deckId || ''), esc(c.front), esc(c.back), esc(c.hint || ''), stateName(c.state)]);
  });
  return rows.map((r) => r.join(',')).join('\r\n');
}

export async function exportJSON() {
  const all = await window.DMdb.getAllCards();
  return JSON.stringify(all, null, 2);
}

export function download(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
