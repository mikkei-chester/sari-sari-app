---
status: done
version: 1.3
---
# PIN once

From [[Feedback 2026-10-21]] item 4. After the right PIN (or fingerprint, or unlocking the app at the lock screen), protected actions don't ask again for **5 minutes** (`PIN_GRACE_MINUTES` in `src/lock.ts`).

- `rememberPinOk()` / `pinRecentlyOk()` / `forgetPinOk()` in `src/lock.ts`: one variable outside any component, shared by all screens.
- `askPin(action)` skips the popup while it's recent; `askPin(action, { always: true })` always asks (leaving Counter Mode).
- Forgotten again when: away from the app 1+ minute (a quick camera / share trip doesn't count), Counter Mode starts.
- Lock & PIN shows a line explaining it.

## Done when
- [x] Built, released in 1.3.0
- [ ] Phone: Edit product (PIN) → back → Edit another (no PIN) → leave the app 1+ min → Edit (PIN again); Counter Mode → Exit always asks
