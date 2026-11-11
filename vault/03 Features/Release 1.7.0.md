---
status: doing
version: 1.7.0
---
# Release 1.7.0

`app.json` 1.7.0 / versionCode 11. **An early build exists (EAS, 2026-10-28), not for release.** EAS free builds ran out that day; the real one was planned for **Sun 2026-11-01**, now needs a date, from branch `feature/1.8` (the branch name only; the version stays 1.7.0, Mikkei 2026-10-29). Versions after it start at 1.8. Mikkei (2026-10-28): "we can ship this for now". Holds everything since 1.5.0 (the 1.6.0 build was never shipped as its own release).

## What's in it
**From 1.6 (2026-10-24 to 2026-10-27):** cartoon icons everywhere (tabs, tiles, Settings, Alerts, setup guide, category icons for products without a photo), bubbles with feelings, Sarry's tap reactions, close-the-day card, Products on Home choices, [[Sarado muna]], [[Selling streak]], weekly summary reminder, mint glow on top + tab bar, big-text fixes, one logo (Sarry's face badge) + splash, utang payer badges, Home screen switches, reminder icon, [[Printable labels for no-barcode items]], [[Fast photo grid for no-barcode items]], [[UX audit 2026-10-27]] fixes, no sample products on a new install, speech bubble fixes, bigger Sarry on Home + Report.

**New in 1.7 (2026-10-27 to 2026-10-28):**
- [[GCash QR with the amount]]: the receipt (Scan to sell, Counter Mode) and Bayad show a QR with the amount inside (step 1 tested with GCash).
- [[Other names for products]] (tested) and [[Sell loose items by amount from Home]] (tested).
- [[Snap to identify]]: Photos for Snap on products without a barcode; a Snap pill on every scanner camera ([[One camera for Scan and Snap]]) → top 3 → Open / Sell 1 / Add. On-device model, about +5 MB model + the library.
- More sheet opens at once (no tile-by-tile fade).
- DB migrations v14 (`other_names`), v15 (`snap_photos`), v16 (`snap_photos.embedding`).

**Also in 1.7.0 (built 2026-10-28 to 2026-10-29, first planned as "1.8", see [[Version 1.8 plan]]):**
- **Live camera** (VisionCamera) in Scan to sell, Counter Mode and Find: no photos taken, instant next scan, the Snap model runs on the camera's own thread.
- **Snap:** hands-free, ask mode, auto-sell earned per item (3 right picks), "Not an item" photos (Settings → Scanning), learned photos visible + Forget, the "Looks like Salt" answer card, guided auto-snap photos, photo coach. ([[Snap that calibrates itself]], [[Snap speed and accuracy]])
- **Selling:** Counter Mode and Scan to sell ask before leaving with unsold items; amount QR on the receipt, Bayad and in chat.
- **Look:** Home polish, mint glow in every header, Sarry's fonts everywhere, empty states, [[UX audit 2026-10-29]].
- **Testers:** Error log, Speed test (More → For troubleshooting).
- DB migrations v17 (learned photos), v18 (`snap_nothing`), v19 (`snap_trust`), v20 (`products.pack_price`). **Back up first.**
- **Restock and packs (2026-10-29):** [[Fewer taps to restock]] (one-tap +1 case with UNDO, picker chips, pinned Add bought items to stock), [[Sell a whole pack]] (pack price, Sell 1 pack).

## Known
- Not tested on the phone before the build: checkout QR with the amount, Snap after [[Failed to capture image]], the Snap pill layout, the More sheet speed. Test them on the installed 1.7.0.
- The early `v1.6.0` tag (at `f4c8fd6`) is still on GitHub; Mikkei decides whether to delete it.

## Saturday test pass (Sarry Dev, Mikkei's phone + father's phone)
Write down anything that breaks or confuses; fix Saturday, then freeze (no new features).
- [ ] Scan to sell: barcode sells; Snap pill → "Looks like X" card → Tap to sell; "Not it?" chip; None
- [ ] Hands-free: an item Snap knows (3 right picks in a row; product screen says "Snap knows this item") sells by itself; a new item asks; face / hand / empty counter never sell
- [ ] Undo after a Snap sale; leaving with items asks Stay / Don't sell / Sold
- [ ] Counter Mode: the same + Exit asks after the PIN
- [ ] Find (Home search → Scan pill): barcode opens the item; Snap → Open
- [ ] Add product → Add photo: guided camera takes 3 photos by itself (front / side / top); "Take it now"
- [ ] Product screen: photo coach line (good / may mix up with X / looks like the counter)
- [ ] Settings → Scanning: "Not an item" photos; Show Snap details (Sarry Dev) shows the readout + Snap test
- [ ] More → Speed test: times appear after using Home / selling / Snap; Add 500 → Home still smooth? → Remove test products
- [ ] Header glow on every screen, light + dark; Extra large text on Scan to sell + Report (fonts changed)
- [ ] Backup → restore on Sarry Dev: Snap still recognizes items after the restore
- [ ] Low stock: tap +1 case → UNDO; tap an item → picker with +1 case / +10 / Same as last time; Shopping list: tick items → the pinned Add bought items to stock
- [ ] Packs: Edit a product with a pack (e.g. 20 pcs) → Sell a whole pack for ₱150 → hold it on Home → Sell 1 pack → stock −20, toast UNDO → stock back; product screen button; Report shows ₱150
- [ ] Icons (round 3): Shopping list (bayong card, category icons on items, box / checklist buttons), product screen (Sell, Restock, Count the shelf, Make a label), Low stock, hold menu, More → Error log (ladybug) + Speed test (gauge), Add product scan button; light + dark: nothing looks out of place
- [ ] Sarry marks (round 4): search glass, Hide eye, ⋯ on cards, A–Z, ＋ / −, Share, Undo, ✕, arrows all look hand-drawn like the cartoons; white on green buttons, light + dark; nothing shows a blank square
- [ ] Shopping list: swipe a row right / left → the button is as tall as the row and the row above stays whole; Home money card: "items sold" / "person owes" under the amounts
- [ ] Father: can he sell with Snap without being told how? (what he hesitates on)

### Audit fixes ([[UX audit 2026-10-31]])
- [ ] Scan to sell layout: two button rows (Pick, +1 again, Undo / Utang, Done) fit on your phone and at Extra large text; the list still shows
- [ ] Pick: add 3 of a no-barcode item → total and receipt right; Undo takes back all 3; stock back
- [ ] +1 again: scan an item, tap twice → 3 on the list, "N left" counts down; double tap fast → the list and the report still agree
- [ ] After a sale: tap the ✓ → the camera scans at once
- [ ] Put on utang: type part of a name → list filters; type a new name → "Add … + put on utang" → the person exists and owes the total; double tap a person → utang written once
- [ ] Snap asking "Is this Salt?": no green ✓ on the camera; None → hint comes back and the camera scans
- [ ] Set an item's stock to 0, scan it → "It's here: sell it" sells it, product screen shows the count, stock 0; Undo → stock 1; Skip → nothing sold. Same in Counter Mode and on Snap's sold-out card
- [ ] Transactions: tap a sale that was put on utang → Open Receipts message, no Void. A normal sale still has Void / Change payment
- [ ] Customer: delete a utang line from Scan to sell → popup says it cancels the sale; stock back, Report sales and Cash both go down. A hand-typed line deletes as before
- [ ] Customer: Choose products → it appears in Receipts with the Utang badge; void it there → utang gone, stock back
- [ ] Bayad: double tap Save bayad → one payment. Add utang: double tap → one line. Low stock: double tap +N → one restock
- [ ] Customer → Details: rename → name changes, history stays; a name already taken says so
- [ ] Settings: Snap hint says 3 picks; Welcome's language step says most words stay in English

### Audit fixes, round 2
- [ ] Add product: type a name, press Back → asks Keep editing / Discard. Save → leaves without asking. A barcode already taken → stays, nothing lost. Edit: open and Back with no change → doesn't ask
- [ ] Basket: scan A, B, C, tap × on A → only A leaves, stock back, total right. Same in Counter Mode. × on a hands-free or Snap sale: Snap asks again next time
- [ ] Unknown barcode → Add product → Save → back on Scan to sell it's sold 1. Back without saving → nothing sold
- [ ] Put on utang → the result shows in the pill, no popup
- [ ] Feel: receipt, Pick, customer list open by fading; ✓, popups and hold menu appear quick with no bounce; Welcome Sarry stays still; first opening of the day has no bounce. Say if anything now feels too sudden
- [ ] Scroll Utang and Catalogue: rows don't fade in while scrolling. Alerts open quickly
- [ ] Home: sell the same item 3 times slowly → UNDO stays 4.5 s after the last tap and undoes one
- [ ] Product screen and Low stock → Restock all: toast with UNDO; UNDO takes the stock back
- [ ] Setup guide: Add products opens Essentials; Add my own product works; search nothing → Add it
- [ ] Welcome: I have a backup file opens Backup, and Back returns to Welcome
- [ ] Low stock → Share: says how many to buy ("buy 2 cases")
- [ ] Guided Snap camera: "blurry" isn't green

### Small moments (round 3)
- [ ] Scan an item: the camera shows its photo or icon, name and ✓ during the rest, on a small phone and at Extra large text too. Undo during the rest: the ✓ and name go away
- [ ] Home: sell 3 items quickly → from the 2nd, the toast starts with "Total", and the total is right. UNDO → total goes down on the next sale. Wait 45 seconds → starts over. The toast doesn't slide again for each sale
- [ ] Put on utang: people who owe are on top
- [ ] Low stock: "about N days left" looks believable; no line for items with no recent sales
- [ ] Sheets (Bayad, More, Sukli, quantity): drag the title down → closes; short drag → returns; flick → closes. Text boxes, lists and swipe rows inside still work, with the keyboard open too. Close and tapping outside still work. Reopen: it's in the normal place
- [ ] Taller sheets (Bayad with QR, Details at Extra large): nothing cut off, still scrolls

### From the screenshots (round 4)
- [ ] Close: Close on Home's quantity sheet, × on Last sale, Done on the receipt, Cancel in Pick all go at once. Compare on the real APK: is any still slow? Which?
- [ ] Press feel: tabs (Home, Utang, Report, More), Scan, Home tiles, More tools, every button and list row sink softly, and the next screen still opens without waiting. Too slow, or right? Tapping a product card to sell still feels instant. Simple mode: Report tab stays hidden
- [ ] Home: tap to sell → stock and toast change at once; UNDO appears; sell a sold-out item from a stale card → error toast, stock back
- [ ] Receipt: white Done stands out, Share is clear, ✓ clear of the status bar, with QR too. Dark mode as well
- [ ] Transactions: swipe left on a utang sale → the Open Receipts message; a normal sale still voids
- [ ] Report → Busy hours shows plain numbers; Low stock and Insights agree on days left
- [ ] Last sale: full for 8 seconds, then a small Undo in the corner; Undo still names the sale; × stays closed
- [ ] Add product: price comes right after the name; Snap photos at the end. Edit too. Unsaved Snap photos still save with the product
- [ ] Product screen: Learned from N sales → See them / Hide them; removing and Forget still work
- [ ] Icons: Add item, Restock, Low stock easy to tell apart on Home, light + dark; truck wherever Restock is; Bayad's bill; Print a label's tag. Tour still lights up the Scan button
- [ ] Pick and Restock: confirm button and total are green; Utang's Choose products stays purple; − / + look the same as elsewhere
- [ ] Closing History, Receipts: dates read "Oct 31, 2026"; no red ₱0.00
- [ ] Shopping list: ticking and − / + feel instant; long totals aren't cut off
- [ ] Cameras (Scan to sell, Counter Mode, Find from Home's search): round Snap on the left, controls on the right, nothing touching the box. Snap still works; flashlight, zoom and flip still work; small phone and Extra large text. Guided Snap camera: Take it now under the box
- [ ] Snap asking: None of these is beside the title, 2 customer rows show, and it doesn't touch Counter Mode's total. Snap's button hides until you choose
- [ ] Price check: scan an item → camera stays visible, its photo on the card, the whole basket card fits above the phone's bottom bar with Utang and Done working. Back to Sell: list, Pick, +1 again and Undo return
- [ ] Counter Mode: set a PIN, then start it right away from Home, More and Lock & PIN → asks the PIN or fingerprint every time; wrong PIN or cancel stays out; Exit still asks
- [ ] Graphs (Report + Insights): a sentence above Best days and Busy hours; numbers only on the marked and biggest bars; tap a bar → its number, tap again → gone; Busy hours has the same 8 bars on both screens; How customers paid shows only the ways used; category % adds up about right. Light + dark, Extra large
- [ ] Snap asking: a small picture of what Snap saw beside "Looks like…"; no delay before the answer. Hold the item, tap Snap, move it away: the picture still shows the item. Counter Mode: no empty white strip, chips don't touch Total; the list returns after choosing
- [ ] Report: ⓘ opens a sheet with three parts; before any sale today it says "Nothing sold yet" with yesterday; after a sale, the expenses line returns; Sales · last 7 days says the total. Receipt: sukli reads ₱20 × 2, ₱5, ₱1 × 3
- [ ] Streak: flame → page; More → Streak & badges too. Numbers right; months go back to the first sale, not past this month. Tap a past day with no sales → closed ring, the streak updates; tap again → gone. Days with sales can't be changed. Earned badges in color, others grey with a lock. Dark mode, Extra large, Simple mode
- [ ] "Were you closed?": skip a day (or change the phone's date), open Home → asks once. Yes, closed → streak continues; We were open → asks no more today
- [ ] 500 test products: flame shows your real streak, not 31. Home shows 12 and "See all N products", with Biggest utang right under; Home scrolls and sells smoothly. Search finds Test item 300. Each chip keeps its filter in See all. Catalogue: fling far, how long is blank? Compare on the real APK. Then Remove test products
- [ ] Home: type a search, press back (once to close the keyboard, again) → the search clears, you stay in the app; back with no search leaves as usual. Does the (tabs) error show? Back from a pushed screen still works
- [ ] Start fresh (Sarry Dev, back up first): Backup → Delete all products asks the PIN every time; counts look right; the button stays off until DELETE is typed. After: Home, Report, Low stock empty, no errors; customers still owe the same, and the Report isn't negative. Undo last restore or delete brings everything back, photos too
- [ ] More: Money, Products, Safety & helpers, Settings, Troubleshooting; every row opens the right screen; Expenses and Shopping list there; Never backed up and running low still show. Simple mode hides Transactions, Expenses, Closing history, Insights
- [ ] Counter Mode from More and Home: with a PIN, asks then starts; Cancel stays. No PIN: offers Set a PIN. Exit still needs the PIN

## Sunday checklist
- [ ] Back up on both phones (More → Backup), send the files somewhere safe (Drive)
- [ ] Stop `npx expo start`; `git status` clean on `feature/1.8`
- [ ] `eas build -p android --profile preview` (Mikkei runs it). If it fails: paste the error; the local Sarry Dev build worked, so it's likely a release-only setting
- [ ] Install over the old app on both phones; data stays (same EAS key). Never a locally built release APK
- [ ] **Snap on the real APK:** Snap photos recognized, a Snap sale, More → Error log has no "no protocol" lines ([[no protocol assets_models_snapembedder]])
- [ ] Quick check: a barcode sale, a Snap sale, Undo, the receipt QR, Report numbers
- [ ] More → Speed test on the real app: Home, a sale, a Snap tap (the real numbers for [[Version 1.8 plan]] step 2b, now 1.8)
- [ ] Tag `v1.7.0` on the shipped commit, merge `feature/1.8` into `main`, push (ask first)
- [ ] APK size (it was 188 MB once: [[APK is 188 MB]])
