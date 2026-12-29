---
status: doing
version: 1.2.0
---
# First-time setup

Release item 7 ([[Release 1.2.0 - Ready for the store]]). `src/app/welcome.tsx`: 4 steps with dots, Back / Next, **Skip** on every step.
1. Welcome + store name
2. Language (Same as the phone / English / Tagalog / Bisaya)
3. PIN (optional): "Set a PIN" opens Lock & PIN; coming back shows "✓ PIN is set". Otherwise "Not now".
4. How to sell: 3 cards (Scan button, tap/hold a product, Utang → + Utang / Bayad) → **Start selling**

- Opens by itself from Home only when `setup_done` isn't "1" AND no store name is saved (`needsSetup` in `src/setup.ts`), so a phone already in use skips it.
- Finish or Skip saves the store name (if typed) and `setup_done = 1`.
- Reopen: Settings → Lock & PIN card → **Setup guide**.

## 2026-12-28 · Three pages on 1.11
- [x] Clarify the store description, Simple mode, weekly backup. ("Type it in" went back to "Add an item", Mikkei's wording.) Keep [[Onboarding look - color blocks in the store]].
- [x] A failed save says so and stays on the page; the chosen answer is read out as checked.
- [x] Check wrapping in Sarry Dev in both themes with normal and extra-large text. (2026-12-29, Infinix)

## Done when
- [x] 4 steps, skippable, reopenable from Settings
- [ ] Tested on the phone (fresh install: clear Expo Go's data, or Settings → Setup guide)

## 2026-11-03: 2 steps, do first
[[First run - do first, read less]]
- [x] Step 1: store name, Just selling / Everything (Simple mode), where the data lives, I have a backup file
- [x] Step 2: Scan your first item / Pick from common items / Later (+ how selling works)
- [x] Language and PIN out of Welcome (Settings, setup checklist)
- [ ] Tested on the phone (clear the app's data for a true first run)
