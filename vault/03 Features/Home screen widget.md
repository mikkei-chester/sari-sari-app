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
- [ ] **More life: "Both"** ([[Widgets - the store's day plus the awning]], 2026-11-19). Step 1, the open bugs (built, NOT tested, needs a new Sarry Dev build): "Last sale 12:13 PM" instead of "Updated" (true even when Android doesn't redraw), the week strip only when it really fits (`FIT_SPARE` 16 dp, a thin bars-only strip in between), streak calendar month name not cut and the 29 / 30 under their columns, Utang a soft purple button. Bug 4 (tall one-line widgets) comes with step 3.
- [ ] Step 2 (built 2026-11-19, NOT tested): big Today = the moment's tint (`backgroundGradient`) + Sarry's pose 64 dp top right (as tall as the two rows next to it, so the week strip still fits); goal = green card with white words, a white Scan button, light bars; the low stock pill moved next to Sarry's line; a normal selling day's line = "Last sale 12:13 PM".
- [ ] Step 3 (built, NOT tested): the awning (`AwningCard`) on Today small, Utang, Close the day, Expiring, over the moment's tint, only when the widget has room for it (numbers first). Close the day lost its yellow outline (the evening tint + orange awning say it now).
- [ ] Step 4 (built, NOT tested): wooden SARADO sign (`SaradoCard`, Sarry asleep) on big Today, Today small and Close the day when the store is marked closed; Utang and Expiring keep their info with a wood awning; Quick scan, Low stock and Streak stay as they were.
- [ ] Goal ring (built 2026-11-19, NOT tested): [[Widgets - goal ring on the Today widgets]]. Big Today: ring around Sarry + "43 sold · 64%"; small Today: small ring in the title row; only with a daily goal. SARADO sign has Scan to sell + Utang under it.
- [ ] Phone check for steps 1-4 + the ring (new Sarry Dev build): see "More life phone test" below.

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

## More life phone test (after a new Sarry Dev build)
Drawn preview of all 8 to compare with: https://claude.ai/artifact/QEtsacJhPHrzypjsJmpRWS
1. Morning, nothing sold: big Today has a mint corner, Sarry waving, "Good morning"-style line. Today small: green awning.
2. Sell 1 item, wait 3 s: big Today says "Last sale" + the time, Sarry busy.
3. Set a daily goal below today's sales: big Today turns green, white words, white Scan button; Today small gets a gold awning.
4. After 5 PM: warm tint, Sarry pointing; Close the day has an orange awning + the green Close pill.
5. Close the day: night tint, Sarry asleep, "Day closed" line.
6. Mark the store closed on Home: big Today, Today small, Close the day show the wooden SARADO sign; tap opens Sarry.
7. Awning corners are round (nothing square poking out at the top corners), the stripes reach both edges.
8. Nothing overlaps: the week strip never sits on the buttons; calendar 29 / 30 under S / M; "November" in full.
9. Dark mode: every word readable; Hide money: ₱••• everywhere (and no "64%").
10. Goal ring: set a daily goal (e.g. ₱2,000). Big Today: ring around Sarry, filled about as far as the % says, starting at the top; small Today: small ring by "Today". At the goal: a full gold ring on the green card. No goal: no ring.
11. Store closed: the SARADO sign has Scan to sell + Utang under it, and both open their screens.

## Preview pictures in the widget picker (later, from real screenshots)
The library supports it: each widget in app.json's `react-native-android-widget` list can have `"previewImage": "./assets/widget-previews/sarry-today.png"` (a path that starts with `./`). The plugin copies the file into the Android build as a drawable and sets `android:previewImage`, so the picker shows it instead of Sarry's app icon. Steps, once the widgets look right on the phone: 1. screenshot each widget on the home screen (light mode), 2. crop to just the card (PNG, about 2x the dp size, e.g. 500×220 px for 4x2), 3. save under `assets/widget-previews/`, 4. add the `previewImage` line per widget, 5. new APK (native change). Never a drawn / fake picture: the picker must show what the widget really looks like.
