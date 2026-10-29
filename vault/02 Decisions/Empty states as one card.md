---
date: 2026-10-29
---
# Empty states as one card

## Question
Mikkei's screenshot of the empty Utang screen: "u need to work in this visual". The empty state was a 110 px Sarry, a heavy outlined bubble under her, and a green button floating below; the text was the phone's system font in bold (`fontWeight`), not Sarry's fonts; the button was green on the purple Utang screen; and "Overdue (0)" / "Paid up (0)" chips showed with nobody to filter.

## Options
- A: one card, Sarry (smaller) on the left + the bubble beside her (like the Home greeting), full-width button in the screen's color.
- B: keep the centered stack, lighter (Sarry 80, no outlined bubble).
- A + a name box right in the Utang card.

## Decision
A (Mikkei). `EmptyState` (all 24 empty lists): card with `cardShadow`, Sarry 72 + `SpeechBubble tail="left"`, title `fonts.title` 16, line `fonts.body` 13 `textSoft`; button full width, `actionColor` (default green) + `actionIcon`. Utang: purple "Add first customer" (+ person icon; a name typed in the search comes along), the "Add “…” as a customer" button purple too, filter chips hidden while there are no customers.

## Why
One look for "nothing here yet" across the app, in the brand fonts; color says the job (purple = utang); compact, so it sits under the screen's hero instead of floating in the middle. Same bubble-beside-Sarry layout as Home keeps Sarry consistent.

Links: [[Add customers from the Utang search]] · [[Home polish 2026-10-29]] · [[Mascot - Sarry the Tindera]]
