# Week 2 Plan: the Sarry upgrade (v9)

Goal: make Sarry ready for my parents: nothing gets lost, it's easy to read, it speaks their language, and the owner's numbers can be locked.

Rules for every screen: [[Design Brief]].
Users: me and my parents (ages 18–50), one shared phone for now.

## How we work
- **One phase at a time.** I test on my phone after each step, then commit.
- Each phase is split into small steps (one feature note per phase).
- Install libraries only with the Expo server stopped.

## Phases
- [x] **Phase 0: [[Phase 0 - Backup and Restore]]**: all data to a file + restore, with a preview and undo, and a last-backup date
- [x] **Phase 1: [[Phase 1 - Design System and Settings]]**: theme tokens, 8 shared components, System/Light/Dark, text size, i18next (English filled in, Tagalog/Bisaya TODO)
- [x] **Phase 2: [[Phase 2 - Home Redesign]]**: cash card, big Scan/Sell, quick-actions grid, trimmed More
- [x] **Phase 3: [[Phase 3 - Utang Redesign]]**: sorted by amount owed, total on top, big Bayad, timeline, older than 30 days highlighted
- [x] **Phase 4: [[Phase 4 - PIN Lock and Counter Mode]]**: optional lock (biometric + hashed PIN, relock, recovery code) + Counter Mode
- [ ] **Phase 5: [[Phase 5 - Translations and Accessibility]]**: Tagalog, Bisaya, screen reader labels, contrast, large text
- [ ] **Phase 6: [[Phase 6 - APK Size Trim]]**: arm64 only, minify/shrink, remove unused libraries, same package + signing

## Status (2026-10-20)
Phases 0–4 built and tested by Mikkei in Expo Go ("all good"); full redesign from Google Stitch. Version 1.1.0 ready to build. Left: Phase 5, Phase 6.

## Before Phase 0
- v8 is built but ⚠ not tested yet (see [[Roadmap]]). It can be tested together with Phase 0.

Next steps and the checkpoint: [[Roadmap]]
