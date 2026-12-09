/* DeckMind review + stats logic. FSRS scheduling via fsrs-core. */
import { grade, Rating, State } from './fsrs-core.js';

export function stateName(s) {
  const map = { 0: 'New', 1: 'Learning', 2: 'Review', 3: 'Relearning' };
  return map[s] || 'New';
}

export async function getDueCards(now) {
  const all = await window.DMdb.getAllCards();
  const t = (now || new Date()).getTime();
  return all
    .filter((c) => new Date(c.due).getTime() <= t)
    .sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime());
}

/* Grade a card and persist the new scheduling state + a review log entry. */
export async function review(card, ratingName) {
  const now = new Date();
  const rating = Rating[ratingName];
  if (rating === undefined) throw new Error('Invalid rating: ' + ratingName);
  const fields = grade(card, rating, now);
  const next = await window.DMdb.updateCard(card.id, fields);
  await window.DMdb.addReview({ cardId: card.id, rating: ratingName, time: now.toISOString(), state: fields.state });
  return next;
}

function dayKey(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function calcStreak(reviews) {
  if (!reviews.length) return 0;
  const days = new Set(reviews.map((r) => dayKey(new Date(r.time))));
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  // If not reviewed today, start from yesterday so an unfinished day does not break the count.
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export async function getStats(now) {
  const all = await window.DMdb.getAllCards();
  const reviews = await window.DMdb.getAllReviews();
  const base = now || new Date();
  const t = base.getTime();
  const todayStart = new Date(base);
  todayStart.setHours(0, 0, 0, 0);
  const due = all.filter((c) => new Date(c.due).getTime() <= t).length;
  const reviewedToday = reviews.filter((r) => new Date(r.time).getTime() >= todayStart.getTime()).length;
  const states = { 0: 0, 1: 0, 2: 0, 3: 0 };
  all.forEach((c) => { if (states[c.state] !== undefined) states[c.state] += 1; });
  return { due, reviewedToday, streak: calcStreak(reviews), states, total: all.length };
}
