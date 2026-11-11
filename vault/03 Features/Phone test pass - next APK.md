---
date: 2026-11-10
status: todo
---
# Phone test pass - next APK (1.8.0)

Everything built since 2026-11-02 is untested on the phone. **NEW** = needs the new APK (native change). **now** = can be tested today on Sarry Dev with `npx expo start`.
Before you start: back up both phones (More → Backup, send the files to Drive). Take screenshots of the Report (Today, 7 days, 30 days), Wallets, the utang totals and the streak, to compare after the update (batch B).
Made from the Roadmap, dev logs 2026-11-02 to 11-10 and open bugs. Older unticked items: [[Release 1.7.0]].

## 0. Blockers (fixed in code 2026-11-10, test these first)
- [ ] **now** First check More → Error log around 8:43 on 2026-11-10: did other screens fail too until Sarry was reopened? (That confirms the cause.)
- [ ] **now** Widget on the home screen, Sarry open: resize the widget 3 times, wait a minute, then Add Product (3 steps, with Snap photos) → Save. It saves, the Snap photos are there, no "Couldn't save ... prepareAsync NullPointerException". Then sell a few items fast. [[Couldn't save - NativeDatabase.prepareAsync NullPointerException]]
- [ ] **now** Shopping list → add a new item through Add → the list row ticks as stocked.
- [ ] **NEW** Widget "Sarry today" (say Sarry or Sarry Dev): shows today's sales, items sold, low stock. If you see the fallback card with error text, screenshot it. Buttons open this Sarry, Hide money hides the amounts, it updates after a sale. [[Widget placed but blank]] [[Home screen widget]]
- [ ] **now** Widget polish (works in the current Sarry Dev, reload JS then leave Sarry): Sarry's face by the title, "Updated" time, bigger money, "No sales yet" before the first sale, 48 px buttons with scan / notebook icons on white discs, Utang words easy to read in dark. Screenshot light + dark. [[Widget polish and more widgets]]
- [ ] **now** Widget polish 2 (Sarry Dev, reload JS then leave Sarry; light + dark screenshots): no empty gap between the stock line and the buttons at 4x2; "3 low on stock" is an amber pill that stands out (set one product low), "Stock is fine" quiet; Utang is an outline button (purple border) and Scan to sell the only green one; Sarry's face readable (24 dp); money shows ₱400 not ₱400.00 (sell something at .50 → ₱400.50); Hide money → ₱•••. Stretch the widget taller: "Top today" with up to 3 names + ×count appears (only after a sale today), none when shorter. [[Widget polish and more widgets]]
- [ ] **NEW APK** The 5 new widgets show in the widget picker (Sarry today small / quick scan / low stock / utang / close the day). Today small (2x2): money + "5 sold", tap opens Sarry, Hide money → ₱•••. Quick scan opens Scan to sell. Low stock: resize it taller and shorter, the rows fit, "+N more" shows, "2 left" amber and "Sold out" red, tap opens Low stock. Utang: total right (no ".00" on whole pesos), tap the name opens that customer, Hide money hides both. Close the day: before 5 PM, after 5 PM (yellow outline + Close opens the Close form), after closing ("Day closed ✓"). Light + dark.

## 1. Data safety
- [ ] **now** Tap one product card 10 times fast → stock down exactly 10, 10 sales in Receipts, no error. Double tap Sell 1 pack → one pack sold. [[2026-11-09]]
- [ ] **now** Add or Edit → Save goes back at once, the change shows after it saves. A double tap on Save makes one product. [[Button effects - ripple and success morph]] [[ScreenStackFragment crash after Save]]
- [ ] **now** Add Item: close the app halfway → Continue / Start over. Start over keeps photos a saved product already uses. [[Add Product]]
- [ ] **now** Type "1,000" in money and count boxes (price, Bayad, GCash, stock, alert level, pack pieces, shelf count, shopping quantity) → 1000, not 1. [[A comma in a money box read 1,000 as 1]] [[Review 1.8.0]]
- [ ] **now** Scan 3 items in Scan to sell (and Counter Mode), close the app from recent apps → reopen: the basket comes back, nothing sold as cash by itself. [[An unfinished basket became cash sales after the app was killed]]
- [ ] **now** Last sale Undo on a utang sale → says no and points to the receipt. A cash sale still undoes. [[Last sale Undo removed a sale on utang]]
- [ ] **now** Void a partly paid utang → warning, extra shows as credit, not −₱. Choose products with a double tap → one utang, stock right. [[Voided utang after a bayad showed a minus balance]] [[Choose products could leave cash sales without the utang]]
- [ ] **now** Utang list and customer balances match your screenshots. [[Utang Tracker]]
- [ ] **now** Restock from Home → toast with Undo, Undo never makes stock negative. Restock picker: close the app → Continue counting. [[Undo restock made stock negative]]
- [ ] **now** Backup: share then cancel → "Last backup" doesn't change; "Yes, it's saved" → it changes. Restore works. Delete all products → safety copy, Undo brings all back. [[Last backup was saved when the share was cancelled]]
- [ ] **now** Automatic backup with many photos → Backup screen says some photos were left out; a manual backup keeps all. [[2026-11-09]]
- [ ] **now** Batch B dates: Report Today / 7 / 30, best-seller, Insights, Low stock days left, streak and activity match your screenshots. A sale just after midnight counts for the new day. [[2026-11-09]]
- [ ] **now** Wallet balances match your screenshots; a GCash sale, GCash bayad and cash-in each change the right wallet. [[GCash and load services]]
- [ ] **now** Error log: names in quotes show as "...". [[2026-11-09]]
- [ ] **NEW** Install over the old app → Play Protect doesn't block it, data still there, no GCash helper row, no wallet inbox on Home. [[Play Protect blocks APK with notification listener]]
- [ ] **NEW** allowBackup off → installs and opens, Sarry's own Backup and restore still work. [[2026-11-09]]

## 2. Security
- [ ] **now** 5 wrong PINs → wait 30 s, then longer; stays after closing the app; right PIN / fingerprint resets it. Recovery codes too; setting the clock back doesn't skip it. [[Review 1.8.0]]
- [ ] **now** Lock & PIN: Change PIN; More sheet has Remove PIN and New recovery code (both ask the PIN); Counter Mode card shows. [[Lock and PIN - everyday action up front]]
- [ ] **now** Sarry Dev (no screen-capture module yet): opens, lock works, Hide in recent apps switch doesn't crash. [[Hide the app in recent apps - expo-screen-capture]]
- [ ] **NEW** Hide in recent apps ON (lock on) → blank card in recents, screenshots blocked. OFF → normal. Not applied in Counter Mode.

## 3. Selling
- [ ] **now** Price later: saves with no price; "Set price" tag on Home card, hold menu, picker, catalogue, product screen. Selling it anywhere asks "What's the price?" first; never sold for ₱0. [[Price later for products]]
- [ ] **now** "Scan to sell" sells; "Find" by the search only opens the item. [[2026-11-04]]
- [ ] **now** Snap, no "Not an item" photo, switch ON → Snap settings says "Waiting"; a known item and your hand / face never sell by themselves (Scan to sell AND Counter Mode, hands-free AND Snap tap). Add ONE empty-counter photo → still asks, "Waiting" still shows. Add a 2nd (hand or face) → known item sells with Undo; your hand / face never does. Switch OFF → nothing sells by itself. [[Snap sells things it shouldn't without Not an item photos]]
- [ ] **now** Snap status words, "Snap knows it" / learning dots, "Snap learned X" after 3 right picks. **NEW:** no "no protocol" lines in the Error log. [[Snap status where you are]] [[no protocol assets_models_snapembedder]]
- [ ] **now** Amount chips in Bayad, GCash & load, Other amount; holding + / − speeds up. [[2026-11-04]]
- [ ] **now** GCash & load: cash-in, cash-out, load, fee ₱10 per ₱500, Undo; "1,000 → 500 after this", orange low, red not saved; history deletes with PIN; drawer count, Close the day, Report, export include it. [[GCash and load services]]
- [ ] **now** Wallets: set balances, + Add a load SIM, + Add a wallet (incl. Other with a name), rename; Load chips only for set SIMs; screen scrolls; Home "Wallets ₱X ›" + low dot; Report tiles. [[Load balance per SIM provider]] [[Home money card - one wallets row, not every wallet]]
- [ ] **now** Product screen tiles (Restock, Count shelf, Snap photos, Print label, Sell 1 case); Edit in header, Remove at bottom. [[Product screen - action tiles]]
- [ ] **now** Pack box sentence fills the puhunan; Dozen = 12; Loose items turns Count the stock off and shows under Loose. [[Pack box as one sentence]] [[Loose items tag doesn't show under Loose]]

## 4. Everything else
- [ ] **now** First run (NOT on the store phone): 2-step Welcome, empty Home with two buttons, tour Show me / Later, round Scan highlight. [[First run - do first, read less]]
- [ ] **now** Category picker: search, chips wrap, "+ Add that name". [[Category picker - search and wrap]]
- [ ] **now** Wrong entries shake their box with the reason below, no popup (Add / Edit jumps to the page with the problem). [[Button effects - ripple and success morph]]
- [ ] **now** Shopping list: pcs | case, tick strikes the name, trip budget, "no price yet" → Save and next / Skip. [[Shopping List]]
- [ ] **now** Restock picker: "What arrived?", pcs/box switch, "Last: 2 box", Clear. [[Restock picker - quieter, keep every chip]]
- [ ] **now** Home shortcuts, tile titles, Fast Sell tile in line; More has the setup checklist. [[2026-11-06]] [[Fast Sell tile stuck lower than its row]]
- [ ] **now** Expenses, Insights, Report, Closing History changes. [[Expenses screen - total card and quick chips]] [[2026-11-06]]
- [ ] **now** Settings regrouped, Look tiles, Snap screen, Tagalog / Bisaya "coming soon". [[Settings - regrouped by purpose]]
- [ ] **now** Learn Sarry; Streak page pills and 5 badges. [[Learn Sarry page and a tip for tomorrow]] [[Streak badges - Sarry poses]]
- [ ] **NEW** Write down the APK size. Watch for "(tabs) was removed natively" and the "state update" warning, and note what you were doing. [[The screen (tabs) was removed natively]]

## 5. Looks and motion (light + dark, Normal + Extra large text, once with Remove animations on)
- [ ] **now** Tab bar sweep and page shift; scan lock-on, sold ✓, receipt rings; Home −1 / +N, Undo bar; Bayad ripple. [[Motion System]]
- [ ] **now** Close the day shutter (tap skips, Back works). [[Day closed - the store shutter]]
- [ ] **now** Close / Cancel / Done close at once; sheets have no gap, Save above the keyboard. [[Sheet had a big empty gap below and the dim stopped short]]
- [ ] **now** Hourglass on Shrink old photos and Speed test; dark mode popups and tiles. [[Darker dark mode background]]
- [ ] **now** Speed test: Home and Report no slower; 500 test products still smooth, then remove them. [[Motion System]]
