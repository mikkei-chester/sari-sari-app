---
updated: 2026-10-30
---
# Roadmap history

The old "Where we are" part of [[Roadmap]], moved here word for word on 2026-10-30 when the work was split into [[Conversations]].

## Where we are
**Version 1.1.0 is ready to build** (2026-10-20, `app.json` version 1.1.0 / versionCode 3). Mikkei tested the redesign on the phone in Expo Go ("all good").
What's in it since the 1.0 APK: v8 (payment methods, transactions, GCash/Maya QR, essentials, keyboard + 3-button fixes, smaller-APK settings) and v9: backup preview/undo, light/dark + text size + language (English; Tagalog/Bisaya TODO), app lock + Counter Mode, and the Stitch "Clean & light" redesign (Plus Jakarta Sans + Inter, filled icons, gradients): Home (alerts bell, store name, money card, 12 fast operations, product grid), Catalogue, Shopping list, Alerts, Utang (paid bars, overdue, reminders, Pay online QR), Sales Report (Ulat Kita), More (tool cards), new product form (pack calculator, live tubo).
**2026-10-21:** [[Change calculator (sukli)]] step 1 built on the cash receipt (⚠ not tested). Step 2: Counter Mode.
**2026-10-21:** also built: sukli in Counter Mode, [[Undo in the Sold toast]], [[Daily goal]] (⚠ not tested). Next idea: beep + vibrate on scan (#4, needs `npx expo install expo-haptics` with the server stopped).
**2026-10-21:** also built: [[Customer phone and utang limit]] (db v11), [[End-of-day summary]] (⚠ not tested).
**2026-10-21: RELEASE 1.2.0 PLAN** (branch `release/1.2.0`): [[Release 1.2.0 - Ready for the store]] (14 items, in order). After it: [[Future Roadmap]] (feedback from real use first).
**Saved for the next feature round:** [[Feedback 2026-10-21]] (restock from Low stock / sold-out, Counter receipt, reuse shopping lists, PIN once).
**2026-10-22: 1.2.0 RELEASED** (merged to `main`, tag `v1.2.0`, installed on Mikkei's phone). Size of the APK: not reported yet.
**2026-10-22: 1.3.0 RELEASED** (PIN once, restock shortcuts, Counter Mode receipt, Buy these again, other-phone fixes, Home/Catalogue polish; installed over 1.2.0; tag `v1.3.0`).
**2026-10-23: 1.3.1 RELEASED** (built from `05674ba`: cleanup, 600 px photos + Shrink old photos, later backup, patch updates; tag `v1.3.1`). The reduce-motion fix (`4a3ceba`) goes in 1.4.
**2026-10-23: 1.4.0 RELEASED** (built from `e9b98b3`, installed on both phones; tag `v1.4.0`): Price check, Bawas Utang receipt, Promise to pay, Sarry the mascot, Small text + auto-fit, setup checklist, feature tour, PIN pad, reduce motion, Sarry app icon + new logo.
**2026-10-23:** 1.5 started: splash fix + [[Animated opening]] (⚠ not tested).
▶ **Next (resume here):** branch `feature/1.7` (name only), **release 1.6.0 / versionCode 10** = everything since 1.5.0, incl. today's: mint glow, one logo (Sarry's face badge) + splash, big-text fixes, utang payer badges, Home screen switches (⚠ none tested on the phone). + reminder icon, version number in More, payer badge on the customer screen, Most tubo in Insights. + cartoon icons on the setup guide / alerts / lists, [[Printable labels for no-barcode items]], [[Fast photo grid for no-barcode items]]. (⚠ A too-early `v1.6.0` tag at `f4c8fd6` is still on GitHub: move it when 1.6.0 really ships.) ▶ Mikkei tests → backup → `eas build -p android --profile preview` → install both phones → tag `v1.6.0` on the shipped commit, merge into `main`. Then 1.7: Tagalog / Bisaya, monthly report, profit per product, optional Sarry Dev build. [[UX audit 2026-10-27]]: all 7 fixes built (⚠ not tested). Also built 2026-10-27 (⚠ not tested): no sample products on a new install, cartoon Scan button / bell / small icons / product category icons, new scan icon, speech bubble fixes, Sarry 88 on Home and Report. ▶▶ **Next: Mikkei checks it in Expo Go → build 1.6.0 → ship** (see the dev log 2026-10-27). After that: [[Monthly report]] step 1 (spec agreed); "Help & words" screen waiting for an OK.
**2026-10-27 (1.7):** [[GCash QR with the amount]] step 1 built (⚠ not tested): Test box on the QR screen. ▶ Mikkei tests ₱10 with GCash on another phone → step 2 (checkout buttons) → step 2 (if ₱10 shows). Done + tested 2026-10-28: [[Sell loose items by amount from Home]], [[Other names for products]] (DB v14). Built 2026-10-28 (⚠ not tested): [[Snap to identify]] step 1, reference photos (DB v15 `snap_photos`). Sarry Dev build works. 3a done + tested (model works on the phone, egg snap → Egg first). 3b + 3c built, then moved into the camera ([[One camera for Scan and Snap]], ⚠ not tested): Snap shutter on every scanner. [[GCash QR with the amount]] step 2 built (⚠ not tested): receipt + Bayad QR carry the amount. ▶ Mikkei tests Snap + the checkout QR.
**2026-10-28: RELEASE 1.7.0 PLAN** → [[Release 1.7.0]] (`app.json` 1.7.0 / versionCode 11, everything since 1.5.0). ▶ Mikkei: back up → `eas build -p android --profile preview` → install both phones → test Snap + checkout QR → tag `v1.7.0` + merge into `main`.
**2026-10-28: 1.8 on `feature/1.8`** → [[Version 1.8 plan]]: More sheet state, indexes, Snap Phase 1 + learning + habits + auto-sell, Report fix, amount QR in chat, error log built (⚠ not tested). ▶ Mikkei tests in Sarry Dev → speed on the APK → visual review.
**▶ RESUME HERE (2026-10-29, branch `feature/1.8`):** local Sarry Dev build works (live camera on the phone). Fixed + tested by Mikkei: [[Camera is not active]] errors, Snap tap registers the item (on by default), leaving Scan to sell asks Stay / Don't sell / Sold, hands-free only looked at 1 frame (barcode callback bug), empty counter as Egg + repeat after Undo (Undo = `wasWrong()`). See dev logs 2026-10-28 / 2026-10-29. Snap accuracy test done (25/30). Built (⚠ not tested): [[Snap that calibrates itself]] step 1 ("Not an item" photos, DB v18 `snap_nothing`; Undo forgets the learned photo; Forget learned photos) + step 1b after [[Snap sells my face as Salt]] (ask mode by default `snap_sells_itself`, learned photos visible, learning guard, no single-frame sells). 1b tested ✓. Step 2 built (⚠ not tested): auto-sell earned per product (DB v19 `snap_trust`, `snapKnows`, `recordSnapPick`, `snapWasWrong`, `EARN_PICKS` 3). Built (⚠ not tested): [[Snap speed and accuracy]] batch 1 (`SNAP_BOX` box, `lookAtFrame` thumbnail still check, `timesNote` speed numbers, mixAverage default). Batch 2 built (⚠ not tested): model on the camera thread (`deliverEmbedded`, `BOX_RESIZE`, `modelFailed` fallback), motion-tolerant `decideLive` (3 of 4 frames). Built (⚠ not tested): Snap answer card + header glow ([[Header glow and Snap answer card]]), guided auto-snap photos (`src/components/SnapCapture.tsx`, `SnapPhotoGuide`, `saveCapturedBox`, `addCapturedPhoto`; LiveScanner `pillLabel`). ▶ **Next:** Mikkei tests step 2 + both speed batches + the design changes + auto-snap, sends the readout numbers, tries a phone stand → step 3 (auto-calibrate + photo coach). ▶ **After that: [[Polish and launch plan]]** (skills review → look → real-world fixes → website + thumbnails). Built 2026-10-29 (⚠ not tested): Counter Mode Exit asks Stay / Don't sell / Sold after the PIN. Not pushed to GitHub yet (ask first). **Website 2026-10-29** ([[Website]]): store-front look ([[Website look - tindahan window hero]]), cleaned real screenshots in, try-it demo + scroll touches ([[Website interactive parts]], `website/demo.js`), round 2 from Mikkei's references ([[Website references round 2]]). Still needs: download link (+ QR card, written but commented out), contact, hosting, Mikkei reads every sentence.
**▶ PLAN TO SUNDAY 2026-11-01 = RELEASE 1.7.0 (branch `feature/1.8` is only a name; it includes the Home polish):** 1. merge ✓ · 2. Find on the live camera ✓ (⚠ not tested) · 3. speed test kit ✓ (More → Speed test; 500 test products in Sarry Dev; ⚠ not tested) · 4. Snap photo coach ✓ (`adviseSnapPhotos`, ⚠ not tested; auto-calibrate after 1.8) · 5. UX audit leftovers ✓ (no `fontWeight` left, `scanSell.*` words; ⚠ not tested) · ▶ 6. Saturday: one test pass ([[Release 1.7.0]] checklist) (Mikkei's + father's phone in Sarry Dev), fixes, freeze · 7. release prep ✓ (stays 1.7.0 / versionCode 11, [[Release 1.7.0]]) → Sunday EAS build = 1.7.0; 1.8 = after Sunday. Added Friday: [[Fewer taps to restock]] ✓ (⚠ not tested) · [[Sell a whole pack]] ✓ (DB v20 `pack_price`, `sellPack`; ⚠ not tested) · icons round 3 ✓ ([[Cartoon for things, Material for actions]]: Shopping list, product screen, Low stock, hold menu, More; new `bug` + `speed` cartoons; round 4: every small icon drawn as a Sarry mark, `src/icons/sarryMarks.ts`; ⚠ not tested) · ▶ Saturday test pass ([[Release 1.7.0]]) → Sunday EAS build on both phones.
**Home polish (2026-10-29, branch `design/home-polish`, checkpoint tag `checkpoint/home-before-polish`):** Home polish steps 1–7 + fixes, empty states, UX audit #1–3, load-in-one-go + photo placeholders: Mikkei "all good" (2026-10-29). Then built (⚠ not tested): audit #6 roles, #4 pop-up texts in `en.ts`, #5 More "For troubleshooting" group. Open: [[UX audit 2026-10-29]] #1b (+ #4 / #6 leftovers in `sell.tsx` / Counter Mode, after the Snap work); load times from the Expo terminal. ▶ Mikkei sends screenshots (light + dark, Extra large) → fixes → merge into `feature/1.8`.
(Older:) 1.1.0 is installed on the phone. [[Home and shopping feedback 2026-10-20]] steps 1–5 all built, ⚠ NOT TESTED (Home 5 tiles + More, product cards; shopping prices + total; new items → Add product; Receipts; Past trips). → Mikkei starts the server (new routes `/receipts`, `/shopping-trips` clear the tsc route errors), tests, sends screenshots. Then [[Notifications]] step 2 (stop the server first to install expo-notifications), Phase 5, Phase 6.
Open bugs: [[APK is 188 MB]], [[Cannot connect to Expo CLI]] (dev-only).

## The step lists v1-v9 (moved from the Roadmap on 2026-11-05)
Each step: small, testable on the phone, then commit. ▶ = next up.

### v1 — core (week 1) · see [[Week 1 Plan]]
- [x] Product list from SQLite, red low stock → [[Product List]]
- [x] Sell 1 and Restock, saved with `sales` / `restocks` rows → [[Sell and Restock]]
- [x] Add Product screen with checks → [[Add Product]]
- [x] Low Stock screen + count on the list → [[Low Stock List]]
- [x] **Product detail screen** `src/app/product/[id].tsx`: tap a row → shows the product. New concept: route params (`useLocalSearchParams`)
- [x] **Edit a product** on that screen (name, price, low-stock level). Reuse the Add form checks → [[Add Product]] last box
- [x] **Remove a product** = archive (`archived` column, [[Archive products instead of deleting]]). Remove button + confirm on the detail screen
- [x] **Removed products screen** `/removed` (link at the bottom of the list): bring a product back
- [x] **Sell more than 1** (quantity picker on the detail screen) → [[Sell and Restock]] UI
- [x] **Undo last sale** (wrong tap at the counter happens a lot)
- [x] Search bar on the list → [[Product List]]
- [x] Use the app in the store, write down what's annoying → became v1.5 below

### v1.5 — store feedback (2026-10-18) · see [[Store feedback 2026-10-18]]
- [x] **Backup button** (moved up from v3, [[Backup before barcode and utang]]): share the `.db` file to Drive / Messenger. Needs `expo-sharing`
- [x] **Barcode 1 — test the camera:** a scanner screen that just shows the scanned code. Needs `expo-camera`
- [x] **Barcode 2a — barcode in the form:** reusable `BarcodeScanner` component in a Modal; Scan button in Add / Edit fills the barcode (column already exists). One barcode = one product
- [x] **Barcode 2b — scan to find:** Scan screen looks up the code → opens the product, or "Add this product?" with the code filled in
- [x] **Barcode 3 — scan to sell:** `/sell` screen every scan sells 1 (Undo bar fixes mistakes). Unknown code → "Add this product?" with the code and starting stock filled in
- [x] **Stock count:** "Count" on the detail screen. Type what's really on the shelf; the difference is saved in a new `stock_counts` table as unrecorded sales (when I'm not in the store)
- [x] **Loose items** (ice, repacked dried fish): "Don't track stock" option. Sales still count for totals, no stock number, never low stock
- [x] Decided (2026-10-18): start v2 utang (some real products already in)
- [x] **Product photo** (Take photo / Retake / Remove in the form; small on the list, big on the product screen). Migration 4: `products.photo`
- [x] Photos inside backups (`backup_photos` BLOB table in the backup copy only; restore writes them back, then DROP TABLE). Older backups still restore
- [x] Delete old photo files after Retake/Remove (unsaved ones right away; the saved one only after Save)
- [x] **Restore a backup file** (file picker → check → replace → migrations). Tested on the phone 2026-10-18

### v2 — utang tracker · see [[Utang Tracker]]
- [x] Create `customers`, `utang_entries`, `utang_payments` tables in `setUpDatabase` ([[Data Model]] v2)
- [x] Customers screen `/customers`: list + add a customer (no duplicate names, `COLLATE NOCASE`)
- [x] Customer screen `/customer/[id]`: add utang entry (description + amount), history, total
- [x] Record a payment (partial or full, "Full" button, can't overpay). History mixes utang + payments (`UNION ALL`)
- [x] Total owed per customer on the Customers list + "Utang outside" total (SQL subqueries)
- [x] "Sell on utang" from Scan to sell: Put on utang → pick customer → one entry ("Coke Mismo ×2, Skyflakes")
- [x] ~~Add Graphify~~ → skipped, the code map above does the job ([[Skip Graphify for now]]). Maybe later if the code gets much bigger


### v3 — reports and extras
- [x] Today's sales total (pesos + items), using local time: `/today` + "Today: ₱… ›" line on the list. Includes today's best-sellers (GROUP BY)
- [x] **Fix utang mistakes:** tap a history row → confirm → delete (`deleteHistoryItem`)
- [x] Cash expected in the drawer (sales − put on utang + payments received) on `/today`. `utang_entries.from_sale` marks Put on utang (migration 3)
- [x] Best-sellers this week: Today / 7 days switch on the report screen
- [x] ~~Barcode scanning~~ → moved to v1.5 (done)
- [x] ~~Backup~~ → moved to v1.5 (done)
- [x] CSV export for spreadsheets (products, sales). Tested 2026-10-18
- [x] **CSV export improvements**: BOM for ñ/Chinese, Date + Time columns, products stock value + Status + TOTAL row, new Daily summary export. Tested 2026-10-18

### v4 — store money and daily routine (planned 2026-10-18)
- [x] **Share the shopping list:** Low Stock screen → "Share list" (RN `Share`, text). Tested 2026-10-18
- [x] **Cost price and profit (tubo):** `products.cost`, `sales.cost_each` (migration 5, NULL = not entered), Cost box in the form, profit on the report (`CASE WHEN`), cost/profit each on the product screen. Tested 2026-10-18
- [x] **Sell by amount for loose items:** "Sell by amount" box on a loose item's screen → `sell(db, product, 1, amount)` (optional `amount?`; price = amount, cost = null). Tested 2026-10-18
- [x] **Close the day:** `drawer_counts` table; Today view → Close the day (Modal: starting change remembered, cash in drawer) → short/over/matches line. Tested 2026-10-18. Was: count the drawer at closing; the app saves counted vs. Cash expected (like Count shelf, but for money)

### v5 — helpers, money in/out, real app (planned 2026-10-18)
- [x] **Share an utang statement:** customer screen → "Share statement" (RN `Share`, newest 10 lines). Tested 2026-10-18
- [x] **Restock with new cost:** optional "cost" box in the restock row (placeholder shows the current cost) → `restock(db, id, qty, newCost?)` also updates `products.cost`. Tested 2026-10-18
- [x] **Closing history:** `/closings` (newest count per day, short/over totals), "Closing history ›" link on Today; Daily summary export gets Drawer counted + Short/over columns. Tested 2026-10-18
- [x] **Expenses:** `/expenses` (add what/amount + "Paid from the drawer" switch, tap row to delete); report shows − expenses = net profit; Cash expected subtracts drawer-paid expenses (Today, 7 days, Daily summary export). Tested 2026-10-18
- [x] **Helper lock (PIN):** `settings` table + owner PIN (`/pin`: set/change/remove, "Owner PIN" footer link). `usePinGate()` hook asks for it before: Edit product, Remove product, Restore backup, delete utang/payment, delete expense. No PIN = nothing locked. Tested 2026-10-18
- [x] (done: built with EAS since 1.0; releases 1.2–1.4 installed) **Real Android app (APK):** planned, **needs Mikkei** (Expo account + permanent package name). Guide: [[Build the Android app]], decision: [[Build a real Android app with EAS]] (proposed). ⚠ Move data with backup → restore (separate database)

### v6 — look and feel (planned 2026-10-18)
Mikkei: "tighten up the UI, more usable and pleasing". And the money report is confusing (sales vs profit vs cash expected).
- [x] **Theme:** `src/theme.ts` (all colors in one place), lock to light mode, app name "Sarry" + package `com.mikkei.sarry`, white screens
- [x] **Peso format:** `₱1,234.50` everywhere (`formatPeso` in `src/theme.ts`)
- [x] **Clear money report:** 3 sections (1 Sales, 2 Cash in the drawer, 3 Tubo) each with one plain sentence, receipt-style lines (`Line` component), whole screen scrolls (`ListHeaderComponent`), close form shows what the drawer should have. Explained in [[Money words in the app]]
  ⚠ Theme, peso format and report: **NOT TESTED yet**
- [x] **Shared Button component** `src/components/Button.tsx` (color by job, big/normal/small, outline, disabled, fades when pressed, min 44 px). Used on the main screen so far
- [x] **Restyle every other screen** with `Card`, `Button` (+icons) and the theme: product (top card, sell card, stat tiles), Add/Edit form (3 cards, 2 columns), Customers (purple summary, avatars, pills), customer (balance card, history icons), Scan to sell (rounded camera, message pill, customer sheet), More (icon rows in cards), Low stock, Removed, Closing history, Expenses, Owner PIN, PIN popup, Scan, report (section icons), camera permission
  ⚠ All v6 screens: **NOT TESTED yet** → **ready for Mikkei to test**
- [x] **Mikkei's feedback (2026-10-18):** search shows results right under the search bar (dashboard hides while typing, searches all products); **compact** main screen (slim Today card, 4 tiles in one row, smaller cards/buttons everywhere); **calmer report** (3 number tiles, details and ⓘ explanations on tap); **scanner** aiming frame that turns green, 1×/2× zoom, flashlight. ⚠ **NOT TESTED yet**
- [x] **From the GCash / reference-7 / reference-8 pictures:** Home Today card like GCash's balance card (👁 hides the money, remembered in `settings` as `hide_money`; white "Report" pill), the 4 actions as an icon grid in one card; **7-day bar chart** on the report (`BarChart` component, plain Views; `getSalesPerDay`); **receipt after Scan to sell** ("Done" → ✓ card with items, total, time, Ref. S-000123, Share). ⚠ **NOT TESTED yet**
- [x] **GCash-style bottom tab bar** ([[Bottom tab bar with a Scan button like GCash]]): Home · Utang · ⬤ Scan · Report · More. Home grid now: Add, Low, Find (scan lookup), Expenses. ⚠ **NOT TESTED yet**
- [x] **Logo "Sarry" (choice B):** the S is a green price tag (diamond point, punched hole, yellow string) + "arry". `src/components/Logo.tsx`, made of Views; shown in the Home header. ⚠ **NOT TESTED yet**. App icon PNG comes with the APK build
- [x] (settled: tested by using the released builds 1.2–1.4) **Mikkei tests everything ⚠** (checklist in the dev log), then fixes (can test in the APK too)
- [x] **Real Android app "Sarry"** built with EAS (2026-10-19) and installed on the phone → [[Build the Android app]]
- [x] (settled: 101 MB since 1.3, [[APK is 188 MB]] fixed; more trimming → Phase 6, parked) **Make the APK smaller** (188 MB → aim 30–60 MB): arm64 only + R8 shrinking → [[APK is 188 MB]] (see v8)
- [ ] **Selling extras:** change calculator ✓, sell by amount ✓ (loose items); **still open: bundle prices (3 for ₱25)**
- [ ] Still open from v7 — done since: utang limit + overdue + reminder ✓, daily goal ✓, backup reminder ✓ (1.5), dark mode ✓. **Still open:** monthly report, price history, profit per product, purchase orders, expiry dates, Tagalog / Bisaya words (only a stub now)
- [x] Later: dark mode (done: Settings → Theme)
- [x] **Tidy main screen:** Today card, big Scan to sell + Utang, small + Add / Low (N) / Scan / More, rows with photo or first letter, price on the right. New `/more` screen (Sales report, Expenses, Closing history, Removed, Back up, Restore (PIN), Export, Owner PIN)
  ⚠ Button + main screen + More: **NOT TESTED yet**
- [x] **Icons:** installed `@expo/vector-icons` (Ionicons); `Button` has an optional `icon` (type `IconName`)
- [x] **Theme v2 + main screen from the reference pictures** ([[Look and feel from the reference pictures]]): soft background, white cards + shadow, clean header, search bar with scan button, green Today card (sales, items, cash in drawer), 2×2 action tiles, filter chips (All / Low / Loose), product cards with stock pills, ⋯ in the header → More
  ⚠ Theme v2, icons, new main screen: **NOT TESTED yet**

### v7 — ideas for more features (proposed 2026-10-18, Mikkei picks)
Store work first:
- [x] **Favorites / Quick sell:** ☆ in the product screen header (`setFavorite`); Home "Quick sell" row of ★ products, tap = sell 1, long press = open. ⚠ **NOT TESTED yet**
- [x] **Customer receipt** (text) after Scan to sell
- [x] **Insights & forecast** (`/insights`, from Report and More): next-7-days forecast (average day × 7, % vs last week), **running out soon + how many to order** (speed from the last 14 days), best weekdays, busy hours, sales by category, slow movers. Queries: `getProductMovement` ([[LEFT JOIN]]), `getSalesByWeekday`, `getSalesByHour`, `getSalesByCategory`, `getFirstSaleDate`. Helpers `src/dates.ts`. ⚠ **NOT TESTED yet**
- [x] (done: utang limit + promise-to-pay date) **Utang limit + due date:** warn before giving more utang to someone who owes a lot / for too long
- [x] **Categories:** migration 6 (`products.category`, also `favorite`); form picker (ready-made chips + own ones + "+ Other"); Home category chips (sideways scroll); category pill on the product screen. ⚠ **NOT TESTED yet**
Money and reports:
- [x] **Chart:** sales per day, last 7 days (more charts later)
- [ ] **Monthly report** (this month vs last month)
- [ ] **Price history:** see when a price or puhunan changed
Running the app:
- [x] (done) **Real Android app (APK)** "Sarry" with its own icon and splash screen (needs Mikkei's Expo account)
- [x] (done in 1.5: [[Phone reminders]]) **Daily backup reminder** (a notification)
- [ ] Later / big decision: **two phones share the same data** (needs a cloud server; see [[Local SQLite, no server]])

### v8 — Mikkei's list after using the real app (2026-10-19)
Fixes first:
- [x] **Bottom bar vs 3-button navigation:** tab bar height = 64 + `insets.bottom` ([[Safe area]]); Scan to sell's bottom buttons too. ⚠ **NOT TESTED yet**
- [x] **Keyboard covers input fields:** `KeyboardSafe` (built-in `KeyboardAvoidingView`) around the screens with text boxes; restock scrolls its row to the top ([[Keyboard handling without a library]]). ⚠ **NOT TESTED yet**
- [x] (settled: 101 MB) **APK size**: settings done (`expo-build-properties`: ARM only, R8, shrink resources; v1.0.1). Mikkei builds + checks size → [[APK is 188 MB]]
**Working mode (2026-10-19):** Mikkei asked Claude to keep building v8 features one by one, each committed + ⚠ NOT TESTED, Roadmap ▶ updated after each (to resume after a context compaction). No installs while the server runs.
Features (in this order):
- [x] **Utang: choose the products they took:** "Choose products" on the customer screen → `ProductPicker` popup (search, – / + per product, total) → `sell()` each (stock down, sales saved) → one utang entry (`fromSale` true). ⚠ **NOT TESTED yet**
- [x] **Payment method per sale:** migration 7 (`sales.method`, `utang_payments.method` + `reference`; 'cash' | 'gcash' | 'maya'); Cash / GCash / Maya chips on the Scan to sell receipt (`setSalesMethod`); Cash in the drawer = sales − utang − GCash − Maya + utang paid IN CASH − drawer expenses (report, Close the day, daily export). Sell 1 / product screen sales stay cash. ⚠ **NOT TESTED yet**
- [x] **Transaction history:** `/transactions` (More → Transactions, Report details → All transactions): sales + utang payments newest first, day headers, chips Today/7/30 days + All/Sales/Utang payments, totals per method; tap a sale → change payment / void (PIN), tap a payment → delete (PIN). `getTransactions` ([[UNION ALL]]). ⚠ **NOT TESTED yet**; tsc shows 2 `/transactions` route errors until the Expo server runs once (route list refresh)
- [x] **Pay utang by GCash/Maya QR:** `/payment-qr` (More → GCash / Maya QR, PIN): pick my QR screenshot from the gallery (`pickImageFromGallery`, saved in `settings` as `qr_gcash` / `qr_maya`, included in backups). Customer Payment card: Cash/GCash/Maya chips, Show QR (full screen with the amount), reference no. → `addPayment(…, method, reference)`. No server / gateway ([[Local SQLite, no server]]). ⚠ **NOT TESTED yet**; tsc: route errors for `/transactions`, `/payment-qr` until the server runs once
- [x] **Essentials catalog:** `/essentials` (More → Essentials): ~55 well-known sari-sari products in `src/essentials.ts` (names + categories, loose flag), grouped with [[SectionList]], search, "✓ added". Tap → `/add?name=…&category=…&loose=1` (ProductForm `startName`, `startCategory`, `startLoose`). **No prices** on purpose. ⚠ **NOT TESTED yet**
- [x] (settled: in use since the 1.2 release) **Mikkei tests all of v8 in Expo Go** (start the server once → the route errors for `/transactions`, `/payment-qr`, `/essentials` go away), then **build APK v1.0.1** (has the size settings) and check the size

### v9 — the Sarry upgrade for my parents (planned 2026-10-19) · see [[Week 2 Plan]]
**Design (2026-10-20):** look = Direction A "Clean & light" ([[Look - Direction A Clean and light]]). Stitch mockups in `design/stitch/` (Stitch MCP). ▶ Home rebuilt from them ([[Home from the Stitch design]], ⚠ not tested) → Mikkei's screenshot → then Utang, customer + Bayad sheet, Counter Mode the same way. Icons: new `Icon` (MaterialIcons, filled); move screens off Ionicons one by one.
**Resume here (2026-10-20):** Phases 0–3 built + i18n done, ⚠ none tested. Libraries installed (i18next, react-i18next, expo-localization, expo-local-authentication, expo-secure-store, expo-crypto). Phase 4 built too. ▶ **Mikkei tests Phases 0–4** (start the server once: `/security` route errors go away), then Phase 5 (translations + accessibility) and Phase 6 (APK size).
Rules for every screen: [[Design Brief]]. One phase at a time, tested on the phone after each.
- [x] **Phase 0: backup and restore** → [[Phase 0 - Backup and Restore]] — all built (0a label + time in the file name, 0b preview + safety copy + undo, 0c `/backup` screen), ⚠ NOT TESTED. Mikkei tests Phase 0 on the phone (+ v8 if there's time)
- [x] **Phase 1: design system + settings** (theme, text size, i18next) → [[Phase 1 - Design System and Settings]] — done: tokens (light/dark), `useTheme`, 10 components, `/settings` (theme + text size), every screen + component follows the theme and text size (⚠ not tested; the fixed `colors` export is gone). i18n: `src/i18n/` + Language setting; translated: tabs, titles, Settings, More, Home, Utang, customer (rest in Phase 5)
- [x] **Phase 2: Home redesign** → [[Phase 2 - Home Redesign]] — built (⚠ not tested): money card (cash in drawer, count-up), big Scan to sell, 6 tiles (Add, Restock, Utang, Expenses, Low stock, Report), Quick sell, Products + search; More trimmed
- [x] **Phase 3: Utang redesign** → [[Phase 3 - Utang Redesign]] — built (⚠ not tested): sorted by amount owed, 30+ days highlighted, Bayad + Add utang sheets, timeline history
- [x] **Phase 4: PIN lock + Counter Mode** → [[Phase 4 - PIN Lock and Counter Mode]] — built (⚠ not tested): hashed PIN in secure-store, recovery code, app lock with fingerprint + relock time, Counter Mode ([[PIN in secure-store, not in backups]])
- [ ] **Phase 5: translations + accessibility** → [[Phase 5 - Translations and Accessibility]] (English words all in `en.ts`; Tagalog / Bisaya still open)
- [ ] **Phase 6: APK size trim** → [[Phase 6 - APK Size Trim]] (parked at 101 MB)
