---
status: done
version: 1.4
---
# PIN pad

Mikkei's idea (2026-10-23): number buttons instead of the keyboard, like GCash / bank apps.
- `src/components/PinPad.tsx`: dots (at least 4; more appear for longer PINs), round keys 1–9, 0, ⌫ and 👆 (fingerprint, when it's on). A tiny tick buzz on every key (`keyTap` in `src/feedback.ts`).
- No OK button: PINs are 4–8 digits, so from the 4th digit every new digit is checked (`checkPin`) and the right PIN goes through at once. Wrong = 8 digits typed, or a 1.3 s pause after a wrong one → the dots shake (Reanimated) + error buzz + "Wrong PIN", and clear.
- Used on the **lock screen** (keys 68 px) and the **PIN popup** (60 px; edit product, void, delete utang, leaving Counter Mode). "Forgot the PIN?" still opens the recovery code box (letters → keyboard).
- Not changed (yet): setting / changing the PIN in Lock & PIN still uses the keyboard (type it twice + recovery code).

## Done when
- [x] Built, released in 1.4.0
- [ ] Phone: unlock with the pad; wrong PIN shakes; fingerprint key; PIN popup before editing a product; leaving Counter Mode
