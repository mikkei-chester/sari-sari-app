---
date: 2026-11-02
type: audit
method: read the code and the vault only. Nothing run on a phone, no app code changed.
---
# Sarry Audit 2026-11-02

Read-only audit of Sarry 1.7.0 (branch `feature/1.8`, commit 797816e) against the store owner's problems.
Where the code and the notes disagree, the code wins (see "Notes vs code" at the end).
"Unverified" = I couldn't confirm it from the code alone.

> ⚠ **The research note is missing.** `vault/06 Reference/Sari-Sari Owner Research.md` doesn't exist anywhere
> in the repo. This audit uses the list of problems from Mikkei's request (2026-11-02) as the yardstick.
> It does not quote any research numbers, because there are none to quote. If the note lives somewhere
> else, add it to the vault and re-check section 1.

## 1. The app against each problem

| Problem or gap | Does Sarry address it today? | What's missing | Suggested fix | Effort | Impact |
|---|---|---|---|---|---|
| **Utang with weak records** | **Yes.** Per-customer history with utang and payments (`getUtangHistory`, `customer/[id].tsx`), utang limit with "Add anyway" (`isOverLimit`, `src/utang.ts`), SMS reminder (`smsLink`), promise date, payer badge, share statement, Bayad receipt, 30+ days in red | Reminders go by SMS only and need a saved number. Unverified: whether customers read SMS. No "who to remind today" list (Alerts may cover part of it, unverified) | A Messenger share button next to SMS (same text, uses `Share`). Wait for Mikkei's answer on how customers are reached | S | Med |
| **Inventory guesswork** | **Yes.** Stock per piece, low-stock level, Low stock list with days left, shelf count saves the difference (`countStock`, `stock_counts`), Insights "Running out soon, order N" | Loose items have no stock at all (decision [[Loose items do not track stock]]), so "how much rice is left" is a guess | Keep it for now. Revisit only if the loose share is big (question 1) | M | Med |
| **Tingi / loose items, unit conversion** | **Partly.** Loose items sell by peso amount (hold a card → ₱ chips, `AMOUNT_CHIPS`); packs → pieces for restock (`pack_size`, `src/packs.ts`); sell a whole pack (`sellPack`) | No kilo or liter selling ([[Sell by kilo or liter]] is `todo`). No "1 pack = 20 pieces, sell 3 pieces" price per piece for repacked items beyond the pack fields | Leave it until question 1 is answered | M | Med |
| **GCash / Maya cash-in, cash-out, e-load float** | **Partly.** Sales and utang payments can be marked GCash or Maya and are kept out of the drawer total (`setSalesMethod`, `getSalesTotals`); my QR with the amount (`src/qrph.ts`, `PaymentQr`) | **No cash-in / cash-out service or e-load at all.** No "load wallet balance" or fee earned. Nothing in `src/` mentions e-load | Ask first (question 4). If they do it: a small "Load / GCash service" log (amount, fee, wallet) that changes the drawer but not product sales | M | High if they do it, none if not |
| **Store money vs household money ("kuha sa tindahan")** | **Partly.** Expenses with "Paid from the drawer" (`expenses.tsx`, `from_drawer`) lower the drawer total | Taking money or goods for the family is recorded as an *expense*, which also lowers net tubo. That makes the store look less profitable than it is. Goods taken for the house have no button at all | A "Kinuha (family)" kind: lowers the drawer, not the tubo; goods taken lower stock without a sale. Wait for question 6 | M | High |
| **Sukli errors** | **Partly.** Change calculator with bills and coins on the Scan to sell receipt (cash only) and Counter Mode (`ChangeCalculator.tsx`) | Home's tap-to-sell (the most used sell) makes no receipt, so there's no sukli helper there | A small "Sukli" link in Home's Sold toast that opens the same calculator with the running total | S | Med |
| **Data loss and backup safety** | **Partly.** Daily automatic copy, newest 7 kept (`autoBackupIfDue`), Back up now → share to Drive, restore with preview + PIN + undo (`restoreDatabase`), photos inside the backup, optional backup reminder (`src/notify.ts`) | Automatic copies live **only inside the app folder** (lost phone or uninstall = all gone). "Last backup" is saved even when the share menu was cancelled (`backUpDatabase`, comment line 124), so the screen and the reminder can say "backed up today" when nothing left the phone. One shared safety copy for Restore **and** Start fresh. See risks 2 and 3 | See top 5, task 3 | S | High |
| **Shared phone (PIN and Counter Mode)** | **Yes, once a PIN is set.** Hashed PIN + recovery code in secure-store (`src/lock.ts`), app lock, fingerprint, PIN on edit / remove / restore / delete / voids, Counter Mode needs the PIN to start and leave | With no PIN set, nothing is locked (by design, `isLockEnabled`). The setup guide already has a "pin" step (`src/setupChecklist.ts`), but it can be skipped | Nothing new. Ask who uses the phone (question 2) before pushing harder | – | Med |
| **Low-end Android speed and APK size** | **Partly.** Home shows 12 products, indexes on sales and utang, speed log. minSdk 26, R8 + shrink on | Home is one 3,484-line component. Speed numbers so far are from the dev build only (Home 288–604 ms). **APK size is unverified**: the last note says 101 MB (1.3), but VisionCamera, ML Kit barcodes, fast-tflite and the 4 MB model came after. The build packs both `arm64-v8a` and `armeabi-v7a`. The daily automatic backup copies the whole database and every photo into memory when Home opens | Write down the real size of the new APK and the APK speed numbers before touching anything | S (measure) | Med |
| **Language (English / Tagalog / Bisaya)** | **No.** `src/i18n/tl.ts` and `ceb.ts` are empty (`// TODO: translate`). Settings still offers Tagalog and Bisaya, which show 100% English | Every string. Also about 30 English strings typed straight into screens (not in `en.ts`): Report "Close the day" sheet and its lines (`today.tsx` 537–650), Backup screen (`backup.tsx` 341–431), Insights card titles, Expenses, Transactions chips, Payment QR buttons, the share title "Save the backup somewhere safe" (`backup.ts`) | First move those 30 strings into `en.ts`. Then label Tagalog / Bisaya "(soon)" until a real speaker checks them. Translation itself needs Mikkei or the parents | S + L | High for the parents |
| **Accessibility (big text, contrast, tap size)** | **Partly.** 4 text sizes up to 1.3× (`textScales`), `minTap` 48, 136 `accessibilityLabel`s on 166 pressables, 72 `hitSlop`s | 45 places use `font(9)`–`font(11)` (small even at 1.3×). GCash blue vs Maya purple are hard to tell apart for color-blind users (found 2026-11-01, labels carry it). Some 32–38 px round things on Home (unverified whether they are tap targets) | The [[Accessibility pass]]: one screen at a time, starting with the counter screens | M | Med |
| **Shopping List (in progress?)** | **Yes.** Built and tested by Mikkei 2026-10-20 ("all good"); `restock` ticks items off; trips saved | Nothing found. The note says `done`, and the code agrees | Nothing now | – | – |
| **Snap to Sell (in progress)** | **Partly, and not proven in a real APK.** Live camera + model + learning + hands-free (`LiveScanner.tsx`, `src/snap.ts`) | The model didn't load in the real APK ([[no protocol assets_models_snapembedder]], fix not confirmed). Accuracy 25–26 of 30 (83–87%). **Face, hand or an empty counter can get sold as a product** (open problem in [[Version 1.8 plan]]). Hands-free is on by default | Wait. Confirm the APK fix only; turn hands-free off by default until the "sold a face" problem is fixed | S (default) / L (accuracy) | Low today |
| **Streak (in progress)** | **Built, not tested.** `src/streak.ts`, `/streak` page, "Were you closed?" | Nothing a store owner needs to run the store | Wait | – | Low |

## 2. "Simple by default": taps for the 5 most common jobs

Counted from Home, best case (the product is visible, no typing). Typing a name or amount is extra.

| Job | Path | Taps |
|---|---|---|
| Sell a scanned item | Scan tab (1) → scan sells it (0) → Done (2) → close the receipt (3). GCash: +1. Sukli: +1–2 | **3** (4–5 with GCash or sukli) |
| Same, in Counter Mode | scan (0) → Next customer (1) | **1** per customer (PIN once to start) |
| Sell a loose item | Hold the card (1) → ₱ chip (2). Not in the first 12: search + typing first | **2** |
| Record utang at the counter | Scan tab (1) → scan → Put on utang (2) → pick the customer (3) → close (4, unverified) | **3–4** + search |
| Record utang typed by hand | Utang tab (1) → customer (2) → Add utang (3) → type amount → Save (4) | **4** + typing |
| Record an utang payment | Utang tab (1) → tap the row: Bayad opens by itself (2) → All or type (3) → Save bayad (4) → close receipt (5, unverified) | **4–5** |
| Restock | Restock tile (1) → pick + count (2+) → Confirm (3) → OK on the "Added to stock" popup (4) | **4** + picking |

**More than 2–3 taps:** utang by hand (4), Bayad (4–5), restock (4). The receipt close on Scan to sell
adds one tap to every basket. The restock popup is a tap that does nothing; a toast with Undo would do.

**Already behind More or Simple mode:** Expenses, Report tile, Transactions, Insights, closing history
(Simple mode hides them, [[Simple mode]]). Speed test, Error log, Snap test sit under "For troubleshooting".

**Should move behind More (suggestion only, nothing moved):**
- **Add item** tile on Home: daily at setup, rare after. Swap it for Counter Mode or Shopping list once there are ~30 products.
- **Streak flame** on Home and "Were you closed?": not a store job. Keep the page, quiet the Home entry.
- **Snap** (pill on the scanners, hands-free): behind a Settings switch, off by default, until it's proven.
- **Price check, Labels, Essentials, Shopping trips, Payment QR setup**: one-time or rare. Keep them in More.
- Consider **Simple mode on by default** for a new install, with the owner turning it off (it's already built).

## 3. Risks, most serious first

| # | Risk | Where | What can go wrong | Severity |
|---|---|---|---|---|
| 1 | **Undo on Home's Last sale bar can undo a sale that was put on utang** | `getRecentSale` (db.ts 792) picks the newest sale of the last 5 minutes from anywhere; `undoSale` (821) deletes it and puts stock back without looking at `receipt_id` | Put a basket on Ana's utang, go Home, tap Undo: the item is back on the shelf, the sale is gone, **Ana still owes for it**, and the report subtracts utang from a sale that no longer exists. The 2026-10-31 fix ([[Utang sale changed outside its receipt]]) covered Transactions and swipe, not this bar | **High** (verified in code) |
| 2 | **"Backed up" when nothing left the phone** | `backUpDatabase` sets `last_backup_at` after the share menu, even if it was cancelled (Android doesn't say) | The Backup screen, the backup reminder and the setup guide's backup step (`setupChecklist.ts`) all count it as done. The only copies are in the app folder, which an uninstall, a factory reset or a lost phone wipes | **High** |
| 3 | **One safety copy for two jobs** | `before-restore.db` is written by both Restore and Start fresh (`saveSafetyCopy`) | Start fresh, then restore the wrong file: the Start-fresh undo copy is gone. Two restores in a row: the first undo is gone. The copy has no photos | **High** (rare, but total) |
| 4 | **An unfinished basket becomes cash sales** | Scan to sell and Counter Mode save each sale on scan; the receipt is saved on Done (`finishCustomer`, sell.tsx 653) | App killed, crash, battery dies, or a phone call while items are on the list: they stay as cash sales with no receipt. The drawer looks short, and an intended utang is never written. `usePreventRemove` only covers leaving the screen | **Med-High** |
| 5 | **Typed amounts with a comma** | 17 `decimal-pad` boxes, all read with `parseFloat` and no comma removal (Bayad, Add utang, sell by amount, expenses, drawer count) | `parseFloat("1,000")` = **1**. A ₱1,000 bayad saved as ₱1. Unverified whether the phone keyboards here can type a comma; some Android keyboards show one on `decimal-pad`. Amounts are also never rounded to centavos | **Med** |
| 6 | **Voiding a utang receipt after a partial bayad** | `voidReceipt` (db.ts 2417) deletes the utang entry; payments stay | Ana paid ₱50 of a ₱100 basket, then the receipt is voided: she now "owes" −₱50. Unverified how a negative balance shows on screen | **Med** |
| 7 | **Choose products on the customer screen isn't all-or-nothing** | `handlePicked` (customer/[id].tsx 211): sells one by one, then the receipt, then the utang, each separately; no double-tap guard in that function | If the utang line fails after the sales, the items count as cash sales. Low chance | **Med-Low** |
| 8 | **Overlapping transactions** | Every `withTransactionAsync` shares one connection. Unverified: expo-sqlite's docs say this kind of transaction isn't exclusive, so quick taps on Home (optimistic, no wait) could mix two transactions | One sale's failure could roll back another's step. Not seen so far | **Low-Med** (unverified). **Fixed 2026-11-09 for `sell` and `sellPack`** (`runInTransaction` queue in db.ts); the other transactions still use `withTransactionAsync`. NOT tested on the phone yet. |
| 9 | Undo restock can make stock negative | `undoRestock` (db.ts 887) has no `stock >= ?` check | +1 restock, sell it, then Undo the restock: stock −1 | **Low** |
| 10 | Pack prices that don't divide | `sellPack`: `price_each = packPrice / pieces` (₱100 / 3 = 33.333…) | Centavo drift in totals. Unverified how visible | **Low**. Checked 2026-11-09: price_each is stored unrounded, so totals are exact; only a receipt line like 3 x 33.33 can look off. No fix needed. |
| 11 | Big automatic backup on a cheap phone | `autoBackupIfDue` runs from Home on first open each day and holds the database + every photo in memory | Slow first open or an out-of-memory crash on a 2–3 GB phone with many photos. Unverified ("Shrink old photos" exists) | **Low-Med**. Still open 2026-11-09 (idea: photo size limit for the automatic copy only). |
| ✓ | Selling below zero | `sell`: `UPDATE … WHERE stock >= ?` | Safe. "It's here: sell it" fixes the count honestly | – |
| ✓ | Double taps on utang / Bayad / Done | `savingRef` guards | Safe in the places checked | – |

## 4. Top 5 to do next (each under an hour to test on the phone)

Order: data safety, then daily pain, then new features.

1. **Last sale Undo respects utang** (risk 1). If the sale has a receipt with a customer, the bar says "This was put on Ana's utang: open the receipt to void it" (the same message Transactions already shows). Test: put a basket on utang → Home → Undo. *S*
2. **Comma-safe money boxes** (risk 5). One small helper that removes commas and spaces and rounds to centavos, used by the money boxes only (Bayad, Add utang, sell by amount, expenses, drawer count, limit). Test: type "1,000" in Bayad. *S*
3. **Honest backups** (risks 2 and 3). After the share menu, ask "Did it save to Drive?" and only then set "Last backup". Give Start fresh its own safety file. Test: cancel the share → the screen still says the old date. *S*
4. **An unfinished basket survives a crash** (risk 4). Save the basket's sale ids in `settings` as they're scanned; clear them on Done / Put on utang / Don't sell. When Scan to sell or Counter Mode opens and some are left: "Last customer wasn't finished: ₱45. Done (cash) / Put on utang / Don't sell". Test: scan 2 items, swipe the app away, open again. *M (about 1 hour)*
5. **Restock without the extra popup** (daily pain). Replace "Added to stock" with the toast + UNDO used on Low stock. Test: restock 2 items, tap Undo. *S*

Next after these: void-after-bayad (risk 6), move the ~30 English strings into `en.ts`, label Tagalog / Bisaya "(soon)", Sukli link in Home's toast.

**What should wait, and why**
- **Snap to Sell**: not proven in a real APK, 83–87% right, and it can sell a face or a hand. A wrong sale costs more trust than a slow one. Only confirm the APK fix; think about hands-free off by default.
- **Streak** (livelier streak, badges): doesn't protect money or save taps.
- **Add Item in steps, calmer product screen, page motion** (today's picks): real but cosmetic next to risks 1–5.
- **E-load / GCash service, family withdrawals, kilo selling**: new features. Build only after the questions below say they matter.
- **Website, limited testers**: after the test pass and build, as planned ([[APK download for limited testers]]). Fixes 1–4 should ship before outside testers get the app.

## 5. Notes vs code (the code wins)
- **Research note**: named in the request, doesn't exist.
- [[Utang reminders and credit limit]] says `todo` / "Don't build yet", but the code already has the utang limit, SMS reminder, promise date and payer badge (see [[Customer phone and utang limit]]).
- [[Accessibility pass]] says `todo` with nothing done; the code has text sizes, 48 px tap minimum and many labels. It's partly done.
- Roadmap says the APK is 101 MB; that's from 1.3, before the camera and Snap libraries. Today's size is unknown.
- [[Change calculator (sukli)]] is `doing`; the code is complete in both places, only the phone test is open.
- Mikkei calls the Shopping List in progress; the note says `done` and Mikkei tested it 2026-10-20. Nothing missing in the code.
- The Roadmap says words are "all in `en.ts`"; about 30 aren't (section 1, Language).

## Open questions for Mikkei
1. About how many of your sales are loose or repacked items (ice, rice, oil, sugar, kakanin) vs things with a barcode?
2. Who uses the phone at the counter: only you and your parents, or helpers or kids too? Is a PIN set right now?
3. How many people owe at one time, and how do you remind them now: face to face, SMS, or Messenger?
4. Do you do GCash or Maya cash-in / cash-out, or sell e-load? If yes, from which wallet, and do you charge a fee?
5. Is there internet at the store all day, or only sometimes (mobile data, Wi-Fi)?
6. Does the family take money or goods from the store for the house? How often, and do you want to see it?
7. Where are your backups now: Google Drive, Messenger, nowhere? When did you last check a backup opens?
8. What phones do you and your parents use (model, RAM, free storage)?
