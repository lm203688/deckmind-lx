/* DeckMind IndexedDB layer. Pure local, zero backend, zero network. */
(function () {
  'use strict';
  const DB_NAME = 'deckmind';
  const DB_VERSION = 1;
  const STORE_CARDS = 'cards';
  const STORE_REVIEWS = 'reviews';

  let _db = null;

  function open() {
    if (_db) return Promise.resolve(_db);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_CARDS)) {
          const cards = db.createObjectStore(STORE_CARDS, { keyPath: 'id', autoIncrement: true });
          cards.createIndex('due', 'due', { unique: false });
          cards.createIndex('state', 'state', { unique: false });
          cards.createIndex('deckId', 'deckId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_REVIEWS)) {
          const reviews = db.createObjectStore(STORE_REVIEWS, { keyPath: 'id', autoIncrement: true });
          reviews.createIndex('cardId', 'cardId', { unique: false });
          reviews.createIndex('time', 'time', { unique: false });
        }
      };
      req.onsuccess = () => { _db = req.result; resolve(_db); };
      req.onerror = () => reject(req.error);
    });
  }

  function tx(store, mode) {
    return open().then((db) => db.transaction(store, mode));
  }

  function addCard(card) {
    return tx(STORE_CARDS, 'readwrite').then((t) => new Promise((resolve, reject) => {
      const r = t.objectStore(STORE_CARDS).add(card);
      r.onsuccess = () => resolve(r.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    }));
  }

  function updateCard(id, changes) {
    return tx(STORE_CARDS, 'readwrite').then((t) => new Promise((resolve, reject) => {
      const s = t.objectStore(STORE_CARDS);
      const get = s.get(id);
      get.onsuccess = () => {
        const cur = get.result || {};
        const next = Object.assign({}, cur, changes, { updatedAt: Date.now() });
        s.put(next);
        resolve(next);
      };
      get.onerror = () => reject(get.error);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    }));
  }

  function removeCard(id) {
    return tx(STORE_CARDS, 'readwrite').then((t) => new Promise((resolve, reject) => {
      t.objectStore(STORE_CARDS).delete(id);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    }));
  }

  function getAllCards() {
    return tx(STORE_CARDS, 'readonly').then((t) => new Promise((resolve, reject) => {
      const r = t.objectStore(STORE_CARDS).getAll();
      r.onsuccess = () => resolve(r.result || []);
      r.onerror = () => reject(r.error);
    }));
  }

  function getCard(id) {
    return tx(STORE_CARDS, 'readonly').then((t) => new Promise((resolve, reject) => {
      const r = t.objectStore(STORE_CARDS).get(id);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    }));
  }

  function addReview(rec) {
    return tx(STORE_REVIEWS, 'readwrite').then((t) => new Promise((resolve, reject) => {
      const r = t.objectStore(STORE_REVIEWS).add(rec);
      r.onsuccess = () => resolve(r.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    }));
  }

  function getAllReviews() {
    return tx(STORE_REVIEWS, 'readonly').then((t) => new Promise((resolve, reject) => {
      const r = t.objectStore(STORE_REVIEWS).getAll();
      r.onsuccess = () => resolve(r.result || []);
      r.onerror = () => reject(r.error);
    }));
  }

  function clearAll() {
    return Promise.all([
      tx(STORE_CARDS, 'readwrite').then((t) => new Promise((resolve, reject) => {
        t.objectStore(STORE_CARDS).clear();
        t.oncomplete = () => resolve();
        t.onerror = () => reject(t.error);
      })),
      tx(STORE_REVIEWS, 'readwrite').then((t) => new Promise((resolve, reject) => {
        t.objectStore(STORE_REVIEWS).clear();
        t.oncomplete = () => resolve();
        t.onerror = () => reject(t.error);
      }))
    ]);
  }

  window.DMdb = { open, getAllCards, getCard, addCard, updateCard, removeCard, addReview, getAllReviews, clearAll };
})();
