---
status: doing
version: 1.3.1
---
# Cleanup and low-end phones

Planned 2026-10-22, to do **after 1.3.0 is built and installed** (Mikkei's call).

## Low-end phones
Already fine: Hermes, React Compiler on, offline SQLite, Reanimated on the UI thread, armeabi-v7a kept for old 32-bit phones, R8 minify + shrink, Home list memo + windowing ([[VirtualizedList large list slow to update]]).
- [x] **Photos** (done: [[Shrink photos with expo-image-manipulator]]): `src/photos.ts` crops square at quality 0.5 but never resizes (12 MP camera → ~3000 px → ~36 MB in memory when shown). Resize to ~600 px with `expo-image-manipulator` (ask Mikkei first: new library) + a one-time "shrink old photos".
- [x] **Automatic backup** (done: starts 5 s after Home appears): `autoBackupIfDue` runs as Home opens and reads the database + every photo into memory → start it a few seconds later (after Home is ready).
- [ ] Measure start time on a cheap phone if one can be borrowed.

## Dead code
- [x] `npx knip`: removed `clearBoughtShopping`; `splitIntoBills`, `suggestedQuantity`, `DEFAULT_RELOCK_MINUTES`, `packWord` no longer exported (used only inside their file); `spacing` + `weight` from theme.ts. Kept `@expo/ngrok` (the tunnel needs it; knip can't see that).
- [x] 68 unused i18n keys + 15 unused styles removed (scripts; no keys are used through variables)
- [x] Template leftovers: 8 images + `tabIcons/` deleted, `reset-project` script removed; `example/` deleted (Mikkei: yes); tsc fully clean.
- [ ] Expo Atlas (`EXPO_ATLAS=1 npx expo export`) to see what takes space
- [ ] After each removal: tsc, bundle, expo-doctor, phone test

- [x] Patch updates (`expo` .31, `expo-router` .29, `expo-sharing` .24; SDK stays 57); expo-doctor 21/21.
- Version **1.3.1 / versionCode 6**.
