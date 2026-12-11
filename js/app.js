/* DeckMind app: UI bindings. ES module — vendor FSRS is imported via importmap. */
import { newCard } from './fsrs-core.js';
import { getDueCards, review, getStats, stateName } from './study.js';
import { exportCSV, exportJSON, download } from './export.js';
import { isPro as proActive, verifyLicense, openCheckout } from './license.js';

const $ = (id) => document.getElementById(id);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function fmtDue(iso) {
  const d = new Date(iso);
  const now = new Date();
  if (d.getTime() <= now.getTime()) return 'now';
  const diff = d.getTime() - now.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 60) return mins + 'm';
  const hours = Math.round(diff / 3600000);
  if (hours < 24) return hours + 'h';
  return Math.round(diff / 86400000) + 'd';
}

function showError(msg) { const el = $('form-error'); el.textContent = msg; el.classList.remove('hidden'); }
function hideError() { $('form-error').classList.add('hidden'); }

/* Tabs */
function switchTab(name) {
  document.querySelectorAll('nav button[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('main .tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
  if (name === 'study') loadStudy();
  if (name === 'decks') renderCards();
  if (name === 'stats') renderStats();
}
document.querySelectorAll('nav button[data-tab]').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

/* Cards */
let editingId = null;

async function renderCards() {
  const all = await window.DMdb.getAllCards();
  $('card-count').textContent = all.length + (all.length === 1 ? ' card' : ' cards');
  const list = $('card-list');
  if (!all.length) {
    list.innerHTML = '<p class="muted">No cards yet. Add your first card above.</p>';
    return;
  }
  const sorted = [...all].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  list.innerHTML =
    '<table><thead><tr><th>Front</th><th>Back</th><th>State</th><th>Due</th><th></th></tr></thead><tbody>' +
    sorted.map((c) => (
      '<tr class="row-card"><td>' + escapeHtml(c.front) + '</td><td>' + escapeHtml(c.back) + '</td>' +
      '<td>' + stateName(c.state) + '</td><td>' + fmtDue(c.due) + '</td>' +
      '<td><button class="btn-inline" data-edit="' + c.id + '">Edit</button> ' +
      '<button class="btn-inline danger" data-del="' + c.id + '">Delete</button></td></tr>'
    )).join('') + '</tbody></table>';
  list.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editCard(Number(b.dataset.edit))));
  list.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteCard(Number(b.dataset.del))));
}

function fillForm(card) {
  $('field-deck').value = card.deckId || '';
  $('field-front').value = card.front;
  $('field-back').value = card.back;
  $('field-hint').value = card.hint || '';
}

async function editCard(id) {
  const card = await window.DMdb.getCard(id);
  if (!card) return;
  editingId = id;
  fillForm(card);
  $('add-form').querySelector('button[type=submit]').textContent = 'Save changes';
  $('add-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.scrollTo(0, 0);
}

async function deleteCard(id) {
  if (!window.confirm('Delete this card?')) return;
  await window.DMdb.removeCard(id);
  renderCards();
}

$('ai-placeholder').addEventListener('click', () => openCheckout());
$('rs-verify').addEventListener('click', async () => {
  const st = $('rs-status');
  st.textContent = 'Verifying…';
  const r = await verifyLicense($('rs-key').value);
  st.textContent = r.valid ? 'Pro is active.' : (r.error || 'Invalid license key.');
});

$('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const front = $('field-front').value.trim();
  const back = $('field-back').value.trim();
  if (!front || !back) { showError('Both front and back are required.'); return; }
  if (editingId) {
    await window.DMdb.updateCard(editingId, { front, back, hint: $('field-hint').value.trim() || null, deckId: $('field-deck').value.trim() || null });
    editingId = null;
    $('add-form').querySelector('button[type=submit]').textContent = 'Add card';
  } else {
    const card = newCard(front, back, $('field-hint').value, $('field-deck').value.trim() || null);
    await window.DMdb.addCard(card);
  }
  $('add-form').reset();
  hideError();
  renderCards();
});

/* Study */
let queue = [];
let queueIdx = 0;

async function loadStudy() {
  queue = await getDueCards();
  queueIdx = 0;
  const due = queue.length;
  $('due-count').textContent = due + (due === 1 ? ' card' : ' cards') + ' due';
  if (!due) {
    $('study-empty').classList.remove('hidden');
    $('study-card').classList.add('hidden');
    return;
  }
  $('study-empty').classList.add('hidden');
  $('study-card').classList.remove('hidden');
  showCurrent();
}

function showCurrent() {
  const c = queue[queueIdx];
  $('study-front').textContent = c.front;
  $('study-answer').classList.add('hidden');
  $('show-answer').classList.remove('hidden');
  $('due-count').textContent = (queue.length - queueIdx) + (queue.length - queueIdx === 1 ? ' card' : ' cards') + ' due';
}

$('show-answer').addEventListener('click', () => {
  const c = queue[queueIdx];
  $('study-answer').classList.remove('hidden');
  $('show-answer').classList.add('hidden');
  $('study-back').textContent = c.back;
  $('study-hint').textContent = c.hint ? 'Hint: ' + c.hint : '';
  $('study-hint').classList.toggle('hidden', !c.hint);
});

document.querySelectorAll('[data-rating]').forEach((b) => b.addEventListener('click', async () => {
  const c = queue[queueIdx];
  await review(c, b.dataset.rating);
  queueIdx += 1;
  if (queueIdx < queue.length) showCurrent();
  else loadStudy();
}));

/* Stats */
async function renderStats() {
  const s = await getStats();
  $('stat-due').textContent = s.due;
  $('stat-reviewed').textContent = s.reviewedToday;
  $('stat-streak').textContent = s.streak;
  const names = ['New', 'Learning', 'Review', 'Relearning'];
  $('stat-state-body').innerHTML = names.map((n, i) => '<tr><td>' + n + '</td><td>' + (s.states[i] || 0) + '</td></tr>').join('');
}

/* Export */
$('export-csv').addEventListener('click', async () => {
  const csv = await exportCSV();
  if (!csv.includes('\r\n')) { window.alert('No cards to export.'); return; }
  download('deckmind-cards.csv', csv, 'text/csv');
});
$('export-json').addEventListener('click', async () => {
  const json = await exportJSON();
  if (json === '[]') { window.alert('No cards to export.'); return; }
  download('deckmind-cards.json', json, 'application/json');
});

switchTab('study');
