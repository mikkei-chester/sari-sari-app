---
date: 2026-11-12
---
# Expiry date: chips and a day stepper, no date picker library

## Question
How do I enter a restock's expiry date ("EXP 20 DEC 2026" on the pack)?

## Options
1. `@react-native-community/datetimepicker` (the phone's calendar popup): a new library, an extra popup on top of the restock picker.
2. Quick chips only (1 week … 1 year): fast, but only close to the real date.
3. Chips to get close + a − / + day stepper (hold to keep going) to match the printed date.

## Decision
Option 3. Starts on "No date", so a restock without a date is as fast as before.

## Why
No new library, same pattern as the promise-to-pay chips ([[Customer phone and utang limit]] / `src/promise.ts`) and the same hold − / + as counting. If typing exact far-away dates is slow in real use, option 1 can be added later as a "Pick a date" chip.

## Changed 2026-11-12 (later)
The − / + day stepper is replaced by a Day | Month | Year scroll wheel in a sheet (still no library): see [[Expiry date - a line and a wheel sheet]].
