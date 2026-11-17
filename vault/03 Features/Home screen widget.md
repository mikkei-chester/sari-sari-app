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
- [ ] More widgets (direction A) built 2026-11-10, NOT tested (needs the new APK): Quick scan (2x1, tap = Scan to sell), Low stock (3x2, the rows that fit + "+3 more", tap = Low stock screen), Utang (4x1, total + who owes most, tap the name = their page), Close the day (4x1, 4 states, yellow outline + green Close from 5 PM like Home). [[Widget polish and more widgets]]
- [ ] Polish 2 (2026-11-10 from the dark-mode screenshot, built, NOT tested; shows in Sarry Dev after a JS reload): no empty gap, amber "3 low on stock" pill, outline Utang button, Sarry's face 24 dp, money without ".00", "Top today" (3 best sellers) when the widget is stretched taller and something was sold. [[Widget polish and more widgets]]
- [ ] NEW widget "Sarry today small" (2x2: money + "5 sold", tap = open Sarry, ₱••• with Hide money). Built 2026-11-10, NOT tested: needs the new APK.
- [ ] Clean pass (2026-11-13, built, NOT tested): one header, same sizes, no empty spaces, Close the day useful before 5 PM, redraw after a sale. [[Widget clean pass]]
- [ ] Week strip on both Today widgets + NEW "Sarry streak" calendar widget (2026-11-13, built, NOT tested; the streak widget needs a new build). [[Widget clean pass]]
- [ ] Fonts: Inter / Plus Jakarta on the widgets (built 2026-11-13, `WText` + the plugin's `fonts` list; needs the new build, an old build shows the phone font)
- [ ] Sarry's line by the moment next to her face on Sarry today (built 2026-11-13 instead of a pose: the week strip took the pose's space, and a pose at 24 dp is unreadable)
- [ ] Low stock as tiles with the product photo / category cartoon (built 2026-11-13)
- [ ] NEW "Sarry expiring soon" widget (built 2026-11-13, needs the new build)

## Widgets phone test (after a new Sarry Dev build)
Step 0 (2026-11-15): the new widgets did NOT show in the picker on the installed Sarry Dev, although the 11-14 APK has all 8. Sort this first: [[New widgets missing from the widget picker in Sarry Dev]].
1. Long-press the home screen → Widgets → Sarry: the list has **Sarry streak** and **Sarry expiring soon**.
2. Every widget's text is in Inter / Plus Jakarta (rounder than before), nothing cut off at the bottom of a row.
3. Sell something, stay in Sarry, wait 3 s: Sarry today / small / streak show the new total.
4. Sarry today: week strip under the money, low stock pill on the money row, Sarry's line changes (morning greeting before the first sale, "X is sold out", "Almost closing time" after 5 PM).
5. Streak: today ringed, sold days green, a closed day grey, the 3 numbers right; tap → streak page.
6. Low stock: photos look right (not stretched; gallery photos may not be square), items without a photo show their category cartoon; "See all ›" opens Low stock.
7. Expiring soon: shows the same item as the bell's "expiring soon"; tap opens that product.
8. Dark mode: no black text, everything readable. Hide money: ₱••• everywhere.
- [ ] Widget picker preview pictures from REAL screenshots (see below), after the test pass.

## Preview pictures in the widget picker (later, from real screenshots)
The library supports it: each widget in app.json's `react-native-android-widget` list can have `"previewImage": "./assets/widget-previews/sarry-today.png"` (a path that starts with `./`). The plugin copies the file into the Android build as a drawable and sets `android:previewImage`, so the picker shows it instead of Sarry's app icon. Steps, once the widgets look right on the phone: 1. screenshot each widget on the home screen (light mode), 2. crop to just the card (PNG, about 2x the dp size, e.g. 500×220 px for 4x2), 3. save under `assets/widget-previews/`, 4. add the `previewImage` line per widget, 5. new APK (native change). Never a drawn / fake picture: the picker must show what the widget really looks like.
