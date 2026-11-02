---
date: 2026-11-02
status: fixed
---
# A comma in a money box read 1,000 as 1

## Error message
No error. `parseFloat("1,000")` is `1`, so a ₱1,000 bayad could be saved as ₱1. Found in [[Sarry Audit 2026-11-02]] (risk 5). Unverified whether the phone keyboards here can type a comma.

## Cause
Every money box read its text with `parseFloat`, which stops at the first character that isn't part of a number.

## Fix
`parsePeso(text)` in `src/theme.ts` (next to `formatPeso`): removes spaces, ₱ and thousands commas ("1,000"), reads "12,50" as 12.5 (a decimal comma), gives NaN for anything unclear ("12,5,0", "-5"), rounds to centavos. Used by every money box (Bayad, utang, sell by amount, expenses, drawer count, product prices, shopping prices, change calculator, daily goal). Commit 93bf313.

⚠ Not tested on the phone yet. Test: type "1,000" as a Bayad.

## Lesson
Typed text is never a number until one function has checked it. Unclear text should say "invalid", not guess.
