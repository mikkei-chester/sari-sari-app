---
date: 2026-12-13
status: fixed
---
# Monthly cards stuck faded

## Error message
No error. Gemini's QA screenshot (Infinix, Sarry Dev, light): on the Monthly report, the 4 tiles (Sales, Tubo, Expenses, Pieces sold) and the Day by day card were half see-through with thick grey rings around them. The green hero above them was fine.

## Cause
Each card slid in with `FadeInDown.delay(...)` (Reanimated). The delayed ones stopped partway, so they stayed at part opacity. On Android, a half see-through view with `elevation` (from `cardShadow`) draws its shadow as a thick grey ring. The hero had no delay and finished. Same family as [[Fast Sell tile stuck lower than its row]].

## Fix
No slide-in on Monthly's cards any more (`monthly.tsx`): plain `View`s. It was the only screen with delayed `FadeInDown`.

## Lesson
Don't put an entering animation with a delay on a card that has a shadow. If it gets cut off, the card stays faded and Android draws ugly rings. Two bugs from cut-off entering animations now: prefer no slide-in.
