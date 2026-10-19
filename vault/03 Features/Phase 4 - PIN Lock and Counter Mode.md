---
status: doing
version: v9
phase: 4
---
# Phase 4: PIN Lock and Counter Mode

## What it does (one sentence)
An optional app lock (fingerprint first, PIN as the fallback) and a Counter Mode that can only sell.

## Why the store needs it
There's one shared phone: anyone at the counter can sell, but only the owner sees tubo, utang, reports and settings.

## Screens / UI
**App lock**
- **Off by default**; turned on in Settings.
- Unlock with biometrics first (`expo-local-authentication`), with the PIN as the fallback.
- The PIN is stored **hashed** in `expo-secure-store` (not in the database).
- Relocks after time in the background: immediately / 1 / 5 / 15 min (default 5).
- A **one-time recovery code** is shown when the lock is set up.

**Counter Mode**
- Only the scanner, the cart and a big total. No reports, tubo, utang or settings.
- Leaving Counter Mode needs the PIN.

## Data it reads or writes
- `expo-secure-store`: the PIN hash and the recovery code hash.
- `settings`: lock on/off, relock time, Counter Mode on/off.

## Done when
- [x] The lock is off by default; Settings → Lock & PIN (`/security`) turns it on (set the PIN + the recovery code is shown once). ⚠ NOT TESTED
- [x] Fingerprint unlock (lock screen + PIN popup), with the PIN as the fallback; "Forgot the PIN?" → recovery code removes the PIN (works once), on the lock screen AND in the PIN popup (so Counter Mode can't trap you). ⚠ NOT TESTED
- [x] Relocks after the chosen background time (Right away / 1 / 5 / 15 min, default 5; `AppState` in `AppLock.tsx`). ⚠ NOT TESTED
- [x] Counter Mode shows only the scanner + list + big total (+ Pick product, Undo last, Cash/GCash/Maya, Next customer); Exit needs the PIN. Needs a PIN to start. Never locked by the app lock. ⚠ NOT TESTED
- [x] The old owner PIN (`settings.owner_pin`, plain text) is moved to the new hashed PIN at start (`moveOldPin`); it has no recovery code yet → the Lock & PIN screen says so. ⚠ NOT TESTED

## Notes / links
- ⚠ Today's owner PIN (`usePinGate`, [[Custom hooks and useRef]]) is stored as plain text in `settings`. This phase replaces it.
- ⚠ Secure-store is NOT inside the backup file. After restoring on another phone, the lock must be set up again.
- New libraries: `expo-local-authentication`, `expo-secure-store`, maybe `expo-crypto` (for the hash).
- [[Week 2 Plan]] · [[Design Brief]]
