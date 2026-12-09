/* DeckMind self-check: JSON validity, CJK=0, banned words, module graph parse, FSRS scheduling smoke test. */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');
let pass = 0;
let fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass += 1; console.log('PASS ' + name); }
  else { fail += 1; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

// --- 1. Manifest JSON valid + required fields ---
try {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  ok('manifest json valid', true);
  ok('manifest display standalone', m.display === 'standalone');
  ok('manifest categories', JSON.stringify(m.categories) === JSON.stringify(['education', 'productivity']), JSON.stringify(m.categories));
  ok('manifest icons 3', m.icons && m.icons.length === 3);
  ok('manifest icons maskable', m.icons.some((i) => i.purpose && i.purpose.includes('maskable')));
} catch (e) { ok('manifest json valid', false, e.message); }

// --- 2. CJK = 0 across user-visible files ---
const textFiles = ['index.html', 'manifest.webmanifest', 'sw.js', 'css/styles.css', 'README.md',
  'js/db.js', 'js/fsrs-core.js', 'js/study.js', 'js/export.js', 'js/app.js'];
let cjkHits = [];
for (const f of textFiles) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) { cjkHits.push(f + ' (missing)'); continue; }
  const s = fs.readFileSync(p, 'utf8');
  const re = /[\u4e00-\u9fff]/g;
  let m; while ((m = re.exec(s))) cjkHits.push(f + '@' + (s.slice(0, m.index).split('\n').length));
}
ok('CJK=0 across user-visible files', cjkHits.length === 0, cjkHits.slice(0, 5).join('; '));

// --- 3. Banned words / absolute claims ---
{
  const banned = ['photos never leave', 'data never leaves', 'tax deduction', 'tax savings', 'file your taxes', 'accounting-grade'];
  let hits = [];
  for (const f of textFiles) {
    const s = fs.readFileSync(path.join(root, f), 'utf8').toLowerCase();
    for (const b of banned) if (s.includes(b)) hits.push(f + ':' + b);
  }
  ok('banned words = 0', hits.length === 0, hits.join('; '));
}

// --- 4. Icons + vendor present ---
ok('icon-44 exists', fs.existsSync(path.join(root, 'icons/icon-44.png')));
ok('icon-192 exists', fs.existsSync(path.join(root, 'icons/icon-192.png')));
ok('icon-512 exists', fs.existsSync(path.join(root, 'icons/icon-512.png')));
ok('vendor ts-fsrs index.mjs', fs.existsSync(path.join(root, 'vendor/ts-fsrs/index.mjs')));
ok('vendor srs-kit index.js', fs.existsSync(path.join(root, 'vendor/srs-kit/index.js')));
ok('vendor srs-kit chrono/date', fs.existsSync(path.join(root, 'vendor/srs-kit/chrono/date/index.js')));
ok('vendor srs-kit chrono/numeric', fs.existsSync(path.join(root, 'vendor/srs-kit/chrono/numeric/index.js')));
ok('vendor srs-kit chrono/temporal-instant', fs.existsSync(path.join(root, 'vendor/srs-kit/chrono/temporal-instant/index.js')));

// --- 5. Module graph parse + FSRS smoke (import validates syntax + links + scheduling) ---
(async () => {
  for (const f of ['js/fsrs-core.js', 'js/study.js', 'js/export.js']) {
    try { await import(pathToFileURL(path.join(root, f)).href); ok('module-parse ' + f, true); }
    catch (e) { ok('module-parse ' + f, false, e.message); }
  }
  try {
    await import(pathToFileURL(path.join(root, 'js/app.js')).href);
    ok('module-parse js/app.js', true);
  } catch (e) {
    // app.js runs top-level DOM code; a ReferenceError (document not defined) proves it parsed and linked.
    ok('module-parse js/app.js', e instanceof ReferenceError, e.message);
  }

  try {
    const { createEmptyCard, fsrs, Rating, generatorParameters } = await import(pathToFileURL(path.join(root, 'vendor/ts-fsrs/index.mjs')).href);
    const base = generatorParameters();
    const f = fsrs({ enable_fuzz: false, maximum_interval: 36500, w: base.w });
    const t0 = new Date('2026-12-09T08:00:00Z');
    let card = createEmptyCard(t0);
    ok('fsrs new card state 0', card.state === 0);
    const seq = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy, Rating.Good];
    let prev = t0.getTime();
    let monotonic = true;
    let enteredReview = false;
    for (const r of seq) {
      const s = f.next(card, new Date(prev), r);
      const due = s.card.due.getTime();
      if (due <= prev) monotonic = false;
      if (s.card.state === 2) enteredReview = true;
      prev = due;
      card = s.card;
    }
    ok('fsrs intervals monotonic increasing', monotonic);
    ok('fsrs enters review state', enteredReview);
    ok('fsrs stability grows', card.stability > 0.5, String(card.stability));
    ok('fsrs difficulty in range', card.difficulty > 1 && card.difficulty < 10, String(card.difficulty));
    ok('fsrs uses snake scheduled_days field', 'scheduled_days' in card);
  } catch (e) {
    ok('fsrs smoke test', false, e.message);
  }

  console.log('\nRESULT: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
