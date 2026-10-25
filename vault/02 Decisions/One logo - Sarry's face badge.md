---
date: 2026-10-25
---
# One logo: Sarry's face badge + the word

## Question
Sarry had two marks: the ₱ price tag (logo, header, splash) and Sarry's face (app icon). Mikkei: "what would be our main logo… for simplicity". Which one symbol?

## Options
- A · Cartoon tag: the tag + ₱ redrawn in the icon style (Fredoka).
- B · Sarry badge: her face in a round green badge + "Sarry" (Baloo 2).
(Preview: `design/logo/sarry-logo-directions.html`)

## Decision
**B**, Mikkei 2026-10-25 ("easy to remember"). One symbol + the name, like a mascot app (Duolingo: the owl + the word). The symbol alone = app icon, splash, Play icon; symbol + word = header, receipts, banner. The ₱ tag stays only as a small secondary mark (a one-color notification icon later).

## Why
Her face is ALREADY the app icon on the family's phones and she's all over the app (poses, tour, bubbles); the logo now matches what people see. Claude first recommended A, changed to B once the question was "one symbol for simplicity".

## How
`design/scripts/make-face-logo.mjs` renders `sarry-logo-light/dark/white.png` at the old sizes (729×240, 560×197) so `Logo.tsx` and the opening didn't change; `splash-icon.png` = the white logo centered on 1024 (fits Android 12's round mask). The splash only changes in a new build.
