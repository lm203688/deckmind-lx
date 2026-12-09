/* DeckMind FSRS core: thin wrapper around the vendored ts-fsrs v6 scheduler.
   ts-fsrs@6.0.1 is MIT, official org open-spaced-repetition. */
import { createEmptyCard, fsrs, Rating, State, generatorParameters } from '../vendor/ts-fsrs/index.mjs';

export { Rating, State, createEmptyCard };

/* Match the design-spike parameters: fuzz off, 10-year max interval. */
const BASE = generatorParameters();
const PARAMS = { enable_fuzz: false, maximum_interval: 36500, w: BASE.w };

let _scheduler = null;
function scheduler() {
  if (!_scheduler) _scheduler = fsrs(PARAMS);
  return _scheduler;
}

/* Build a fresh card record with FSRS scheduling state attached. */
export function newCard(front, back, hint, deckId) {
  const base = createEmptyCard(new Date());
  return {
    front: String(front || '').trim(),
    back: String(back || '').trim(),
    hint: hint && String(hint).trim() ? String(hint).trim() : null,
    deckId: deckId || null,
    source: 'manual',
    due: base.due.toISOString(),
    state: base.state,
    stability: base.stability,
    difficulty: base.difficulty,
    scheduled_days: base.scheduled_days,
    reps: base.reps,
    lapses: base.lapses,
    learning_steps: base.learning_steps,
    last_review: base.last_review ? base.last_review.toISOString() : null,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

/* Grade a card with the four FSRS ratings and return the updated scheduling fields. */
export function grade(card, rating, now) {
  const s = scheduler().next(card, now || new Date(), rating);
  const next = s.card;
  return {
    due: next.due.toISOString(),
    state: next.state,
    stability: next.stability,
    difficulty: next.difficulty,
    scheduled_days: next.scheduled_days,
    reps: next.reps,
    lapses: next.lapses,
    learning_steps: next.learning_steps,
    last_review: next.last_review ? next.last_review.toISOString() : null
  };
}

/* Due cards: due time is at or before now, excluding cards already scheduled far out. */
export function isDue(card, now) {
  return new Date(card.due).getTime() <= (now || new Date()).getTime();
}
