---
confidence: 1
---
# AppState and secure storage

## In my own words
- **AppState** tells the app when it goes to the background (home button, another app) and comes back ("active"). The app lock remembers WHEN it left, and when it comes back it checks: gone longer than the relock time → lock.
- **expo-secure-store** keeps small secrets in the phone's locked keychain, outside the database.
- **A hash** (expo-crypto, SHA-256) is a scrambled fingerprint of a text. Same text → same hash, but you can't get the text back. So we save the PIN's hash, and check a typed PIN by hashing it too. A random **salt** is mixed in first.

## Smallest example
```ts
const subscription = AppState.addEventListener("change", (state) => {
  if (state === "background") leftAt = Date.now();
  if (state === "active" && Date.now() - leftAt > 5 * 60 * 1000) lock();
});
return () => subscription.remove(); // cleanup in useEffect

await SecureStore.setItemAsync("pin_hash", await Crypto.digestStringAsync(SHA256, salt + ":" + pin));
```

## Where I used it
- `src/lock.ts` (PIN, recovery code, lock settings, fingerprint), `src/components/AppLock.tsx` (lock screen + AppState), `src/components/PinGate.tsx`.

## Gotchas
- The fingerprint popup can make some phones say "background": a flag (`isAskingBiometrics`) stops that from counting.
- The AppState listener is made once, so it can't see new state: it reads Counter Mode from a **ref**.
- Secure-store is NOT in the backup file (on purpose): after a restore on another phone, set the PIN again.
- Don't name a normal function `useSomething`: React thinks it's a hook (that's why it's `redeemRecoveryCode`).
