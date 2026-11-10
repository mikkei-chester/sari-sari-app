---
date: 2026-11-10
---
# Widget polish and more widgets

## Question
How to make the home screen widget faster to use and more "Sarry", and how to offer more widgets?

## Options
- Polish: keep the layout; bigger buttons, cartoon icons, Sarry's face, bigger money, an "Updated" time. Or polish without the face.
- More widgets: **A** a few fixed widgets in the widget list (Quick scan, Low stock, Utang), or **B** one widget you configure (long-press > Configure, choose what it shows).

## Decision
Polish with the face (built 2026-11-10). More widgets: **A**, built after the phone test pass, shipped in the next APK (new widgets are native, Android reads them from the install).

## Why
- 40 px buttons were easy to miss at the counter; 48 px is our minimum. Cartoon icons follow [[Icon rule - cartoon names a thing, mark does an action]].
- The icons are drawn with the library's `SvgWidget` from the same SVG text as `SarryIcon`, so no PNG copies to keep in sync.
- Purple on the dark purple tint was about 3.9 : 1 (under 4.5); the notebook icon keeps the purple, the words use the normal text color.
- A over B: no setup, every tap goes straight to work, and much less code (no configuration screen). B can come later if A isn't enough.
- Not done: Inter / Plus Jakarta fonts (needs the plugin's `fonts` option and a new build) and text size (widgets can't follow the app's Large setting).

## Later the same day: the final set (Mikkei: "your call")
- **Built:** Quick scan, Low stock, Utang, Close the day. Close the day was added because it's the same evening reminder as Home's card, and you see it without opening Sarry.
- **Not built:** Counter Mode (starting it always asks the PIN, so a home-screen button saves almost nothing and would need changes in the lock code), GCash / wallets and Best seller (too many widgets in the picker; "Sarry today" already shows sales).
- The widgets only READ the database (the closed state is read straight from the setting, because `getClosedState` also saves).
- With Hide money on, the Utang widget shows ₱••• and hides who owes the most (a name next to an amount is private too).
