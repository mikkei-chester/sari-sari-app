---
date: 2026-11-10
status: fixed
---
# Couldn't save - NativeDatabase.prepareAsync NullPointerException

## Error message
Popup "Couldn't save" on Add Product, step 3 of 3 (Category and stock), after pressing Save product:
`Call to function 'NativeDatabase.prepareAsync' has been rejected. -> Caused by: java.lang.NullPointerException: java.lang.NullPointerException`
Seen by Mikkei on his phone 2026-11-10, 8:43. Which build (Sarry or Sarry Dev) and the exact steps are not noted yet.

## Cause
Found by reading the code (2026-11-10), not yet seen on the phone: **the home screen widget broke the app's database connection.** Only in builds with the widget (Sarry Dev / the APK), not Expo Go.
- `src/widget/taskHandler.tsx` opened `sari-sari.db` with no options. When Sarry is open, expo-sqlite then hands the widget the app's own native connection (`SQLiteModule.kt:113-116`, the cached database).
- Later, when the widget's JS copy is thrown away, expo-sqlite closes that native connection (`NativeDatabase.sharedObjectDidRelease` → `ref.close()` → `resetNative()`), while the app still uses it.
- Every database call after that fails in `prepareAsync` with the doubled `NullPointerException`. Save on step 3 is just the first one you notice.
- Ruled out: the transaction queue (Add Product didn't use it), `pendingSave.ts`, backups, `undefined` values.
- Prediction: once it happens, ALL saving fails until Sarry is fully closed and opened again. The Error log around 8:43 should show other screens failing too.

## Fix (built, NOT tested on the phone)
- `taskHandler.tsx`: the widget opens the database with `{ useNewConnection: true }`, its own connection.
- `add.tsx`: the product, its Snap photos and the shopping-list tick are saved in one `runInTransaction` (now exported from `db.ts`): all or nothing, never half-saved. The Snap model reads the photos after the transaction.
- Small risk: two real connections can rarely give "database is locked" if the widget reads at the exact moment the app writes. Widget errors are caught (it shows "Open Sarry").
- Test: [[Phone test pass - next APK]] item 0. Keep the widget on the home screen, resize it a few times with Sarry open, then add a product with Snap photos.

## Lesson
Two parts of the app opening "the same" database can share one connection without knowing it. Anything that runs outside the screens (widget, background task) gets its own connection. See [[Code that runs while the app is closed]].

Related: [[Widget placed but blank]], [[Roadmap]]

## 2026-12-21
Mikkei hasn't seen "Couldn't save" since, with 6 store-app widgets on the home screen since 1.9.0 (2026-11-19), but hasn't checked on purpose. Claude can't run the test alone: it needs a Sarry Dev widget placed on the home screen, and Claude only looks at the home screen. Next: Mikkei places one Sarry Dev Today widget, then Claude resizes nothing, just adds products with Snap photos in Sarry Dev while the widget refreshes.

**Tested 2026-12-21 (Claude, adb, Sarry Dev + Metro):** placed a Sarry Dev Today widget, sold the test Wallet twice (widget redraws), added "Test Dustbin" with 3 Snap photos through all 3 steps, sold once more. Saved every time, no popup, no `prepareAsync` / `NullPointerException` / `database is locked` in logcat, same app process; the widget showed ₱30 · 3 sold · 3 low, same as the app. Resizing the widget was not tried.
