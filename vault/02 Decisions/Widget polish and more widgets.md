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

## Polish 2 (2026-11-10, from Mikkei's dark-mode screenshot; built, NOT tested)
Mikkei approved 7 fixes. What each became and why:
- **Gap:** the card can't be shorter than Android's cell, so the leftover height is used instead: padding 12, and "Top today" (up to 3 best sellers, name + ×count) fills the middle when the widget is stretched taller and something was sold. Rows that fit are counted from the widget's `height` (like the Low stock widget). With no sales yet a tall widget still has some space; that's the morning look.
- **Low stock amber:** the theme has no amber for text (orange is 3 : 1 on white, yellow 1.8 : 1), so the widget has its own `lowStockColor`: light `#9a5200` (5.9 : 1 on white, 5.5 : 1 on the yellow tint), dark = the theme's yellow (9 : 1). On a `yellowBg` pill, bold, so it stands out by shape and words too, not color alone. In the Low stock widget: low = amber, sold out = red (two levels), the box sits on the yellow tint.
- **Utang button:** outline, like the app's outline `Button`: card inside, purple 1.5 border, the notebook cartoon alone (no disc), purple words in light (6.5 : 1); in dark the words use the normal text color because purple on the dark card is only 4.1 : 1. Scan to sell is now the one filled button.
- **Sarry's face:** 24 dp (was 20), kept. The PNG is 512 px, so it stays sharp.
- **Money:** `widgetMoney` drops ".00" only on the widgets (₱400; ₱400.50 stays; ₱••• with Hide money). The app's `formatPeso` is untouched: receipts and reports keep the cents.
- **Sarry today small (2x2):** face + "Today", money 28, "5 sold" under it. Tap = open Sarry. Same data read.
- **Preview images:** the library's `previewImage` option exists; left for later with real screenshots (how-to in [[Home screen widget]]). No drawn / fake pictures.
