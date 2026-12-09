# DeckMind

**DeckMind** is a local flashcard study app with the **FSRS spaced-repetition scheduler**. Create cards manually and review them with the four FSRS ratings (Again / Hard / Good / Easy); the app schedules the next review for you.

- **Local only**: cards and review history live in IndexedDB on your device. No servers, no accounts, no telemetry.
- **FSRS algorithm**: uses the open-source [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) v6 (MIT) scheduler, vendored locally — the same scheduler generation used by Anki.
- **Manual cards now**: Phase 1 is zero-config and fully usable without any key. AI generation with your own key is planned for a later version (coming soon button is disabled).
- **Export**: CSV (deck,front,back,hint,state) and JSON for backup or Anki interop.

## Install

- **PWA**: deploy to any static host (e.g. GitHub Pages) and open in a browser. Installable from the browser (standalone, Education + Productivity categories).
- **Microsoft Store**: packaged via PWABuilder (MSIX) in a release step.

## Development

```
# Serve locally for browser testing (ES modules + service worker need http/https, not file://)
npx http-server -p 8080

# Self-check (syntax, JSON validity, CJK=0, banned words, FSRS scheduling smoke test)
node test/verify.cjs
```

## Tech

- Vanilla HTML/CSS/JS single-page PWA (zero framework).
- `vendor/ts-fsrs` + `vendor/srs-kit` (ESM, MIT / BSD-3) loaded via an import map — offline, no CDN.
- IndexedDB: DB `deckmind` v1, stores `cards` (FSRS scheduling state) and `reviews` (review log).

## Phase 2 (planned, not in this version)

- AI card generation with a bring-your-own-key Gemini call (v1 supports Google Gemini browser-direct only; no proxy).
- 3 card types (Q&A / explanation / comparison), JSON schema validation, editable confirm before saving.

## License

MIT.
