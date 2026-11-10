---
status: doing
version: later
group: Later
---
# Home screen widget

Part of [[Future Roadmap]] (Later). Mikkei asked for it on 2026-11-03.

## Why it matters
See today's sales and cash without opening the app.

## What exists now
Built 2026-11-03: [[Android widget with react-native-android-widget]]. `src/widget/` (data, look, task handler, refresh), `index.ts` entry. Only in a new Sarry Dev / APK build, never in Expo Go.

## Done when
- [x] Mikkei asked (2026-11-03) and picked "Today + 2 buttons"
- [x] Today's sales, items sold, low stock; Scan to sell / Utang buttons; tap opens Sarry; ₱••• with Hide money; light + dark
- [x] Shows on the phone with real numbers (2026-11-10 screenshot: not blank any more)
- [ ] Polish (2026-11-10, built, NOT tested on the phone): 48 px buttons with cartoon icons on white discs, Sarry's face by the title, money 32, "No sales yet", "Updated 6:05 PM", Utang text readable in dark. [[Widget polish and more widgets]]
- [ ] Shows in the widget picker after a new build, and updates after a sale (leave Sarry → it changes)
- [ ] APK size before / after written down
- [ ] More widgets (direction A, needs a new APK): Quick scan (2x1), Low stock list (4x2, tap = restock), Utang (total owed + who owes most). [[Widget polish and more widgets]]
