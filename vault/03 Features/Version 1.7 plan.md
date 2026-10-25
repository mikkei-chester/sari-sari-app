---
status: todo
version: 1.7
---
# Version 1.7 plan

Mikkei's ideas (2026-10-23, with a food-app reference picture), after 1.5 + 1.6 ship. Each: describe → OK → build → phone test.

## Quick wins
1. [x] (pulled into 1.5.0, ⚠ not tested: Low stock 6–10 AM chips like Close the day; no "At"; shorter Settings hints; calm grey Expo Go note. Backup keeps 10 AM) **Reminder times** — Low stock and Backup get a time choice like Close the day (Low: 6–10 AM). Settings → Reminders tighter: one card, one row per reminder (switch + time).
2. [x] (pulled into 1.5.0, ⚠ not tested: `SpeechBubble` + `SarrySays`; Home greeting, first-time tips, empty screens) **Sarry talks in a speech bubble** — her greeting / tips in a rounded bubble with a tail pointing at her (not a square box).
3. [x] (⚠ not tested: `payerBadge` in src/utang.ts, a pill next to the name on the Utang list; uses the new `lastPaidAt`) **Utang payer badges** (owner only, hidden in Counter Mode, never on receipts / reminders, neutral words): 🟢 Good payer (pays regularly, kept last promise) · 🟡 Slow (no payment 30+ days) · 🔴 Promise missed. From data we already have (payment dates, promise date).

## Bigger
4. [x] (⚠ not tested: done as a Settings choice; the Catalogue is the full list with search + chips) **Home shows a short list, plus a Products screen** — the Home grid now holds EVERY product (500 = endless scrolling; a friend called it redundant). Home: Quick sell + low stock + this week's best sellers (~12) + "See all N products ›". New Products screen: search, category chips, A–Z / best seller sort, letter jump. Tap = sell 1 and hold menu stay.
5. [x] (⚠ not tested: Settings → Home screen: Money card / Fast operations switches + Products on Home) **Choose what Home shows** — Settings: show / hide money card, fast actions, Quick sell, products (helps Dad's simpler phone).
6. [x] (pulled into 1.5.0, ⚠ not tested: each doing pose moves by itself in `Mascot` (`still` turns it off). Report + Insights: investigating with what she found; Low stock: counting; Price check + no search results: searching; tips + tour: pointing; overdue strip, Close the day short, dangerous popups: worried; pull-to-refresh: busy) **Sarry's 6 new poses in the app, with small animations** (Reanimated, no new library). The poses are already in `Mascot` ([[Mascot Sarry]]): investigating (Reports / Insights / Close the day: the glass sways), searching (no results, Price check), counting (Low stock, Count shelf), pointing (tips, tour), worried (overdue utang, sold out), busy (pull-to-refresh: sweeps).

**Parked with all prompts:** [[Sarry's own look - icons, bubbles, poses]] (own icon set, bubbles with feelings, 8 more poses). Item 2's bubble is the stand-in until then.

Look refresh (gradient top + big greeting with one colored word, floating pill tab bar, from the reference) stays a separate step; real users' feedback first.
