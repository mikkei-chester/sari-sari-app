---
status: todo
version: 1.5
---
# Version 1.5 plan

Picked by Mikkei on 2026-10-23, to build **after 1.4 is installed** (1.4 is frozen for testing).

- [x] (⚠ not tested) **PIN pad when setting / changing the PIN**: steps current → new (✓) → again; PinPad create mode (`onSubmit`, ✓ key, `shake`) (Lock & PIN: type it, type it again)
- [x] (⚠ not tested) **Tick vibration when tapping a product card to sell** (+ an error buzz on a sold-out card) (like scanning)
- [x] (⚠ not tested) **× in the search bar** (Home + Catalogue had it; added to Utang) (Home, Utang, Catalogue): clear in one tap
- [x] (⚠ not tested) **Quick Bayad from the Utang list** (hold → customer screen opens with Bayad; Sarry's Utang tip says so): hold a customer → the Bayad sheet
- [~] **Closing reminder**: in-app already (🔔 "close the day" alert after 6 PM, Sarry's evening line); the phone notification comes with expo-notifications: around 7 PM, "Close the day? Count the drawer." (in-app first)
- [x] (⚠ not tested) **Product screen polish** (+ a Restock button right on the product) ([[Design polish backlog]] #1)
- (moved to 1.4, Mikkei 2026-10-23) **App icon = Sarry's head on green** (decision: [[Sarry as the app icon]])

## Opening (2026-10-23)
- [x] Splash logo fits Android's circle ([[Splash logo cut off on Android 12+]])
- [x] [[Animated opening]]: Sarry's greeting on the first open of the day (⚠ not tested; needs a build)

## Tour fixes (from Mikkei's screenshots, 2026-10-23)
- [x] (⚠ not tested) The tour **scrolls Home to each stop** before lighting it up (products, tiles below the fold)
- [x] (⚠ not tested) The tip **never covers its target**: measure the tip's own height (onLayout), place it above/below where there's room, use the FULL screen height (the Modal covers the status + navigation bars; useWindowDimensions doesn't)
- [x] (⚠ not tested) The Scan stop lights up the round button itself (it sticks out above its frame, marginTop −26)
- [x] (⚠ not tested) The products stop lights up the first row of product cards

## Livelier Sarry (all picked by Mikkei)
- [x] (⚠ not tested) **A. Greeting on Home**: Sarry + a speech bubble by time of day ("Magandang umaga! ☀️"); tap = a tip. (Pairs with the gradient top.)
- [x] (⚠ not tested) **B. Tap reactions**: tap Sarry anywhere → a bounce/wave + a random friendly line
- [x] (⚠ not tested) **C. First-time tips**: one short tip the first time each screen opens (Utang, Scan to sell, Low stock, …), then never again
- [x] (⚠ not tested) **D. Celebrations**: first sale of the day, goal reached (confetti), 10 sales in a row, utang fully paid (short, with a buzz)
- [x] (⚠ not tested) **E. The day's story**: on Close the day, "₱2,340 today, 87 items, best seller: Coke 🥤" with celebrating Sarry
- [x] (⚠ not tested) **F. Settings switch**: Sarry's tips and reactions On/Off (quiet mode)
Rule: Sarry never slows down selling; reduce motion respected.

Later, with the look refresh (after 1–2 weeks of the parents' feedback): gradient top + Sarry greeting on Home, older screens, Stitch directions.

## Phone reminders (2026-10-23)
- [x] (⚠ not tested) [[Phone reminders]]: low stock, close the day, backup ([[Local reminders with expo-notifications]]). Closing reminder done this way.

**1.5 complete → version 1.5.0 / versionCode 8.**
