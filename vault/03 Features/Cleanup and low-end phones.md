---
status: todo
version: 1.3.1
---
# Cleanup and low-end phones

Planned 2026-10-22, to do **after 1.3.0 is built and installed** (Mikkei's call).

## Low-end phones
Already fine: Hermes, React Compiler on, offline SQLite, Reanimated on the UI thread, armeabi-v7a kept for old 32-bit phones, R8 minify + shrink, Home list memo + windowing ([[VirtualizedList large list slow to update]]).
- [ ] **Photos:** `src/photos.ts` crops square at quality 0.5 but never resizes (12 MP camera → ~3000 px → ~36 MB in memory when shown). Resize to ~600 px with `expo-image-manipulator` (ask Mikkei first: new library) + a one-time "shrink old photos".
- [ ] **Automatic backup:** `autoBackupIfDue` runs as Home opens and reads the database + every photo into memory → start it a few seconds later (after Home is ready).
- [ ] Measure start time on a cheap phone if one can be borrowed.

## Dead code
- [ ] `npx knip` (unused files, exports, dependencies; run once, nothing installed)
- [ ] Unused i18n keys in `src/i18n/en.ts` and unused style names (small scripts)
- [ ] Template leftovers: the `example/` folder (the old tsc errors), unused template images / fonts
- [ ] Expo Atlas (`EXPO_ATLAS=1 npx expo export`) to see what takes space
- [ ] After each removal: tsc, bundle, expo-doctor, phone test
