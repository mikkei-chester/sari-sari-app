---
date: 2026-12-19
type: audit
---
# Sarry Audit 2026-12-19

> **Fixed later the same day and tested on Sarry Dev:** B1-B5, B20-B23, P1, P2, P13, B6-B9 and B28 (B7, the small QR, is not tested: Sarry Dev has no QR saved) (B2 only partly: see [[Camera kept scanning behind the receipt]]). See [[2026-12-19]].

> **Batch 1, fixed and tested on Sarry Dev:** B14, B15 (a double tap could also stock bought items twice), B18 (deleting a QR is not tested: none saved there).
> **Batch 2, fixed and tested on Sarry Dev:** B10, B11, B12, B25, B26, B27, P14 (tap area 48; the buttons still look 34).

Checked on the phone (Infinix, Sarry Dev over ADB) and by reading code. No code was changed. The [[Sarry Audit 2026-11-02|earlier audit]] is separate.
Two Claude sessions did this: pass 1 (most screens) and pass 2 (selling, receipt, customer, Edit, Welcome, troubleshooting pages). This is the one merged report.

**How to read it**
- A screenshot link = seen on the phone. The pictures are in `sarry_pics/audit-2026-12-19/` (git-ignored, only on this laptop).
- **Not checked on the phone (confirmed in code)** = the code was read and shows the problem.
- **Not checked on the phone (lead)** = one code pass pointed at it. Look again before building.
- The grey gear in the pictures is Expo's developer button, not part of Sarry.

Effort: S = about an hour, M = a few hours, L = a day or more.

## Do these 5 first

1. **Close the day can use 7 or 30 days of cash (B1).** It can save a big false "short".
2. **The receipt: Done disappears at Extra large, and the card jumps while you tap (B20, B21).** It's the last step of every basket.
3. **Money mistakes at the counter (B2, B3).** The camera can sell items behind the receipt or Sukli sheet; after Undo, Sukli can ask for the undone item's price.
4. **Buttons and cards in the wrong place on Utang (B4, B22).** The top card sometimes sits too low, and Cancel is under Android's gesture bar.
5. **Home shows no product without scrolling (P1).** Selling is the main job.

## Bugs

| ID | Screen | What I saw | Why it matters | Fix | Effort | Priority |
|---|---|---|---|---|---|---|
| B1 | Close the day | With Report left on 30 days, Close on Home expected ₱2,682 while today's drawer showed ₱0 ([30 days](../../sarry_pics/audit-2026-12-19/pass-1/84-report-30.png), [close form](../../sarry_pics/audit-2026-12-19/pass-1/86-close-after-30.png); cancelled, not saved) | A saved close would show a false shortage | Close the day always loads today's totals (`today.tsx`) | S | high |
| B2 | Counter Mode, Scan to sell | Not checked on the phone (confirmed in code). The camera is not paused while the Sukli sheet or Snap switches are open (Counter), or after Done while the receipt is open (Sell) | An item in view can be sold without anyone seeing | Pause the camera whenever any sheet or receipt is open | S | high |
| B3 | Home, Last sale strip | Not checked on the phone (confirmed in code). Undo resets the running total but keeps the last amount, so Sukli then asks for the undone sale's price | Wrong change at the counter | Clear the last amount in `handleUndo` | S | high |
| B4 | Utang, More | Top card stuck about 25 points low, covering the search box or the next heading; happens sometimes ([Utang dark](../../sarry_pics/audit-2026-12-19/pass-1/61-dk-utang.png), [Utang XL](../../sarry_pics/audit-2026-12-19/pass-1/71-xl-utang.png), [More](../../sarry_pics/audit-2026-12-19/pass-1/90-more-hidden.png); [correct Utang](../../sarry_pics/audit-2026-12-19/pass-1/05-utang.png)) | Looks broken, can hide the search box | No slide-in on cards with shadows, as in [[Report green card covered by the next card]] | S | high |
| B5 | More | Sales today, utang and drawer cash still show while Hide money is on ([Home hidden](../../sarry_pics/audit-2026-12-19/pass-1/89-hidden.png), [More](../../sarry_pics/audit-2026-12-19/pass-1/90-more-hidden.png)) | A customer can read the numbers Hide was for | Use the same hidden setting on More | S | high |
| B6 | Restock | Not checked on the phone (confirmed in code). Android Back on the restock list throws away all the counts, the same as Cancel | A long delivery count is lost by one swipe | Back closes but keeps the draft | S | high |
| B7 | Customer, pay online | Not checked on the phone (confirmed in code). Tapping the small QR opens the big one without setting the wallet or amount first (the button next to it does) | Customer may scan with the wrong wallet or amount showing | Make both do the same thing | S | high |
| B8 | Transactions, Sales records | Not checked on the phone (confirmed in code). 7 and 30 day totals add up only the rows loaded (limit 500 sales, 300 receipts) | Totals are too low in a busy month | Sum in the database, keep the limit for the list only | M | high |
| B9 | Transactions | Not checked on the phone (confirmed in code). Changing how a sale was paid updates the sale but not its receipt | Records and drawer cash can disagree | Update the receipt's method too | M | high |
| B10 | Insights | Not checked on the phone (confirmed in code), number seen here: [screen](../../sarry_pics/audit-2026-12-19/pass-1/16-insights.png). "Up 39% vs last week" is computed with under 14 days of history | Compares a full week with a few days | Show the trend only after 14 days | S | med |
| B11 | Insights | "Sun is your best day" sits above "Shows up after a few more days of sales" ([screen](../../sarry_pics/audit-2026-12-19/pass-1/17-insights-2.png)) | Contradicts itself | One or the other | S | med |
| B12 | Streak, Extra large | The last day circle runs past the card edge ([screen](../../sarry_pics/audit-2026-12-19/pass-1/77-xl-streak.png)) | Cut off for large-text users | Let the 7 days shrink to fit | S | med |
| B13 | Snap check-up | Not checked on the phone (lead). Buttons may sit under the Android navigation bar | Could not be tapped | Add the bottom safe area | S | med |
| B14 | Settings | Not checked on the phone (lead). Store name and goal are lost on Android Back | Silent loss of a change | Save on leaving the field | S | med |
| B15 | Shopping list, Close the day | Not checked on the phone (lead). No guard against a double tap | Duplicate entries | Ignore the second tap while saving | S | med |
| B16 | Receipts, Shopping trips | Not checked on the phone (lead). Detail sheets do not scroll | Long lists get cut off | Put the lines in a scroll view | S | med |
| B17 | Add, Sell, Product | Not checked on the phone (lead). A removed product's barcode does not offer "Bring back"; a failed photo save loses the draft | Duplicate products, retyping | Offer Bring back; keep the draft | M | med |
| B18 | Payment QR, Error log | Not checked on the phone (lead). A saved QR or the log is deleted with no confirm | One tap loses it | Confirm, or offer Undo | S | med |
| B19 | Many | Not checked on the phone (lead). A failed database read shows blank or "nothing yet" | Owner thinks data is gone | Show an error with Retry | M | med |
| B20 | Receipt, Extra large | Once Sukli shows, Share and Done are pushed off the bottom, with nothing to show you can scroll ([before](../../sarry_pics/audit-2026-12-19/67-xl-receipt.png), [after](../../sarry_pics/audit-2026-12-19/68-xl-sukli.png)) | The way to finish the sale is hidden for large-text users | Pin Share and Done at the bottom; only the card scrolls (`ReceiptModal.tsx`) | S | high |
| B21 | Receipt | The card is centered, so it jumps about 50 dp up when Sukli opens and moves again for GCash. A tap aimed at GCash hit ₱20 ([before](../../sarry_pics/audit-2026-12-19/40-receipt-2.png), [Sukli](../../sarry_pics/audit-2026-12-19/41-receipt-sukli.png), [GCash](../../sarry_pics/audit-2026-12-19/43-receipt-gcash2.png)) | Wrong payment or amount by accident | Keep the top of the card still; build it with B20 | S | high |
| B22 | Scan to sell, utang picker | Cancel runs to the screen edge under the gesture bar ([light](../../sarry_pics/audit-2026-12-19/35-utang-sheet.png), [dark](../../sarry_pics/audit-2026-12-19/59-dk-utang-sheet.png)). In dark, its white text on light grey looks hard to read (not measured) | Easy to swipe out of the app by mistake | Add the bottom safe area; use the outline Cancel | S | high |
| B23 | Customer | "Good payer" showed after one ₱5 payment on a ₱20 utang about 2 minutes old ([screen](../../sarry_pics/audit-2026-12-19/50-customer-after.png)) | The badge helps decide who gets more utang | Need a real record first, such as one utang fully paid (`payerBadge`) | S | med |
| B24 | Speed test, Extra large | "Clear the times" runs off the right edge ([screen](../../sarry_pics/audit-2026-12-19/74-xl-speed.png)) | Cut off | Let it wrap under the title | S | low |
| B25 | Scan to sell | After saving utang, the message is cut at "QA Test Customer's utan…" and its pill is wider than the cards ([screen](../../sarry_pics/audit-2026-12-19/38-utang-saved-2.png)) | The confirmation is the part you need to read | Allow two lines, or shorten it | S | med |
| B26 | GCash receipt, no QR saved | Still says "Scan to pay ₱10.00", and "More → GCash / Maya QR" is plain text ([screen](../../sarry_pics/audit-2026-12-19/43-receipt-gcash2.png)). Pay online has a real button ([screen](../../sarry_pics/audit-2026-12-19/51-cust-Payonline.png)) | Nothing to scan and nothing to tap | Hide the scan line; add the same "Add my QR" button | S | med |
| B27 | Edit and Customer, Extra large | First digits of the barcode are cut off ([Edit](../../sarry_pics/audit-2026-12-19/72-xl-edit.png)); "Add phone …" and "No credi…" are cut ([Customer](../../sarry_pics/audit-2026-12-19/70-xl-customer.png)) | Cannot check the code or read the row | Give each its own line at large text | S | med |
| B28 | Transactions | Not checked on the phone (confirmed in code). A sale put on utang counts as Cash, and its payment counts again later | Cash looks higher than what came in | Leave utang sales out of the three totals (ask first) | S | high |

## Inconsistencies

| ID | Screen | What I saw | Why it matters | Fix | Effort | Priority |
|---|---|---|---|---|---|---|
| I1 | All tools sheet | Names differ from the pages: Buy list / Shopping list, Wallets / GCash & load, Products / All products, Summary / Report, History / Transactions, Counter / Counter Mode, My QR / GCash-Maya QR ([screen](../../sarry_pics/audit-2026-12-19/pass-1/47-all-tools.png)) | Harder to learn and to explain to a helper | One name per thing | S | med |
| I2 | Report, Transactions, Closing History | Three different period filters: sliding switch, filled chips, pale chips ([Report](../../sarry_pics/audit-2026-12-19/pass-1/06-report.png), [Closing History](../../sarry_pics/audit-2026-12-19/pass-1/15-closings.png), [Transactions](../../sarry_pics/audit-2026-12-19/pass-1/33-transactions.png), [Sales records](../../sarry_pics/audit-2026-12-19/pass-1/34-receipts.png)) | Looks like three apps | Use the Report switch everywhere | M | med |
| I3 | Page titles | Title Case and sentence case mixed: "Closing History", "Scan to Sell" but "All products", "Sales records"; tab "Report" opens "Sales Report" | Unpolished | Sentence case everywhere | S | med |
| I4 | Stack screens | Tabs have the mint glow, other screens have flat headers ([tab](../../sarry_pics/audit-2026-12-19/pass-1/72-xl-report.png), [stack](../../sarry_pics/audit-2026-12-19/pass-1/74-xl-product.png)), though DESIGN.md says every screen has it | Design rule not met | Fix the header background, or change the rule | S | med |
| I5 | Money colors | Not checked on the phone (lead). Utang is orange on Report, Monthly and Receipts but purple elsewhere; Maya is purple or blue; expenses use two reds | Color stops meaning anything | Follow DESIGN.md colors | S | med |
| I6 | Dates | Not checked on the phone (lead). Some screens show raw dates like 2026-12-19 14:05 | Reads like a database | One date format helper | S | med |
| I7 | Home | Bell shows two red dots ([screen](../../sarry_pics/audit-2026-12-19/pass-1/88-home.png)) | Looks like a glitch | Keep one | S | low |
| I8 | Words | Not checked on the phone (lead). "item(s)", some English typed straight into screens, old names ("More → Price check"); Setup guide text does not match what it covers ([screen](../../sarry_pics/audit-2026-12-19/pass-1/26-settings-4.png)) | Unpolished, blocks translation | Move to `en.ts`, fix the old names | M | low |
| I9 | Learn | Says tap "Put on utang" but the button says "Utang" ([screen](../../sarry_pics/audit-2026-12-19/pass-1/40-learn.png)) | New user looks for a button that is not there | Match the words | S | low |
| I10 | Monthly | Sales shows twice ([screen](../../sarry_pics/audit-2026-12-19/pass-1/14-monthly.png), already known) | Wasted space, doubt | Remove one (ask first) | S | low |
| I11 | Save buttons | Purple, purple outline and green ([promise](../../sarry_pics/audit-2026-12-19/53-cust-Setapromise.png), [utang](../../sarry_pics/audit-2026-12-19/52-cust-Addutang.png), [phone](../../sarry_pics/audit-2026-12-19/54-cust-Phone.png), [Edit](../../sarry_pics/audit-2026-12-19/26-edit-1.png)); DESIGN.md says blue for save | The main button should be easy to spot | Pick one rule and write it in DESIGN.md | S | med |
| I12 | Paid by | Pills on the receipt, square tiles in Bayad ([receipt](../../sarry_pics/audit-2026-12-19/40-receipt-2.png), [Bayad](../../sarry_pics/audit-2026-12-19/46-bayad.png)) | Same choice, two looks | One shared component | S | low |
| I13 | Customer words | "Utang limit" in the sheet, "credit limit" on the row; "Edit ›" on things not set yet ([sheet](../../sarry_pics/audit-2026-12-19/54-cust-Phone.png), [page](../../sarry_pics/audit-2026-12-19/45-customer.png)) | Two names for one thing | "Utang limit" everywhere; "Add ›" when empty | S | low |
| I14 | Avatars | "QT" in blue on Utang, "Q" in purple in the picker ([Utang](../../sarry_pics/audit-2026-12-19/44-utang.png), [picker](../../sarry_pics/audit-2026-12-19/59-dk-utang-sheet.png)) | Same person looks different | One avatar | S | low |
| I15 | Error log | Raw dates like 2026-12-13 01:48:04 ([screen](../../sarry_pics/audit-2026-12-19/25-error-log.png)); elsewhere "Dec 19, 5:22 PM" | See I6 | Same date helper as I6 | S | low |

## Polish

| ID | Screen | What I saw | Why it matters | Fix | Effort | Priority |
|---|---|---|---|---|---|---|
| P1 | Home | No product visible until you scroll; the logo header stays fixed ([top](../../sarry_pics/audit-2026-12-19/pass-1/46-home-fresh.png), [scrolled](../../sarry_pics/audit-2026-12-19/pass-1/03-home-scroll1.png)) | Selling needs a scroll first | Header slides away on scroll; smaller greeting and close-the-day card. Nothing removed | M | high |
| P2 | Product | "Puhunan ₱80 · Tubo −₱24 each" in plain grey ([screen](../../sarry_pics/audit-2026-12-19/pass-1/44-product3.png)). The product form already shows a red "you lose" line (confirmed in code), but the product page does not, and Monthly shows −₱8 net tubo with no reason | Selling at a loss is easy to forget | Same red line on the product page; name the items on Monthly | S | med |
| P3 | Backup (fixed 2026-12-20) | Big red "Never backed up" above a list of today's and yesterday's automatic backups ([screen](../../sarry_pics/audit-2026-12-19/pass-1/28-backup.png)) | Sounds like nothing is saved | Say "No copy outside this phone yet" | S | med |
| P4 | Close the day (fixed 2026-12-20) | Cancel looks disabled; the cash box does not open a keyboard ([screen](../../sarry_pics/audit-2026-12-19/pass-1/45-close-day.png)) | Extra taps at night | Darker Cancel text; auto-focus with number pad | S | med |
| P5 | Shopping list | "Past trips" twice, "Low stock" chip plus "Add low stock", two Sarry messages ([screen](../../sarry_pics/audit-2026-12-19/pass-1/18-shopping.png)) | Busy, unclear | One of each | S | med |
| P6 | Scan to sell | Large empty basket area; Utang and Done look heavy when disabled ([screen](../../sarry_pics/audit-2026-12-19/pass-1/11-scan.png)) | Looks unfinished | Lighter disabled style; Sarry hint in the empty area | S | med |
| P7 | Extra large | Scan hint cut to "scan a barc...", category cut to "Dri...", Home tool labels shrink unevenly ([scan](../../sarry_pics/audit-2026-12-19/pass-1/76-xl-scan.png), [products](../../sarry_pics/audit-2026-12-19/pass-1/75-xl-catalogue.png), [Home](../../sarry_pics/audit-2026-12-19/pass-1/79-xl-home2.png)) | Large text is for the people who need it | Shorter hint, two lines allowed | S | med |
| P8 | Sarry tips | Tip bubbles push content down on Report and All products; Report's is headed "Ulat Kita" under "Sales Report" ([Report](../../sarry_pics/audit-2026-12-19/pass-1/06-report.png), [products](../../sarry_pics/audit-2026-12-19/pass-1/37-catalogue.png)) | Daily users have read them | Show once, then a small "?" | M | med |
| P9 | Report | Chart labels only the tallest bar; two days look highlighted; Close the day is far down ([screen](../../sarry_pics/audit-2026-12-19/pass-1/07-report-2.png)) | Hard to read a day | Tap a bar for its amount; one highlight | M | low |
| P10 | Small cuts | "What GCash and l...", "Other amount, open...", "Drink" chip off the edge ([tools](../../sarry_pics/audit-2026-12-19/pass-1/47-all-tools.png), [hold menu](../../sarry_pics/audit-2026-12-19/pass-1/49-hold-menu.png)) | Unpolished | Shorter words | S | low |
| P11 | Small tap targets | Not checked on the phone (lead). Several buttons under 48 points (Transactions, Customers, Settings, More, receipt) | Mis-taps with one hand | `hitSlop` or taller buttons | M | low |
| P12 | Scan to sell list | Not checked on the phone (lead). Loose items show "0 left", price-later items show ₱0.00 in places | Looks sold out or free | Hide the count; show "price later" | S | low |
| P13 | Scan to sell | Done and Utang, the main buttons, are 34 dp tall, also at Extra large; the rule is 48 ([normal](../../sarry_pics/audit-2026-12-19/34-basket.png), [Extra large](../../sarry_pics/audit-2026-12-19/66-xl-basket.png)) | Tapped all day with one hand | Use the normal or big button size | S | high |
| P14 | Product picker | − and + are still 34 dp: item 6 of [[Design polish backlog]] is not fixed ([screen](../../sarry_pics/audit-2026-12-19/32-pick.png)). A chosen row also shifts its buttons about 3 px ([screen](../../sarry_pics/audit-2026-12-19/33-pick-2.png)) | Mis-taps when counting fast | 44 dp or more; keep room for the border | S | med |
| P15 | Welcome (fixed 2026-12-20) | "I have a backup file" is below the fold ([screen](../../sarry_pics/audit-2026-12-19/78-welcome.png)) | Someone changing phones may start an empty store | Put it above Next | S | med |
| P16 | Customer history | Tapping a line is for deleting: "Tap a line to delete a mistake" ([screen](../../sarry_pics/audit-2026-12-19/45-customer.png); not tapped) | A normal tap should show details | Open the details first, with Delete inside | M | med |
| P17 | Utang picker, Promise | Buttons touch the box above them ([Add name](../../sarry_pics/audit-2026-12-19/36-utang-typed.png), [Save promise](../../sarry_pics/audit-2026-12-19/53-cust-Setapromise.png)); "No customers yet. Type a name above" stays after typing | Looks unfinished | Add the usual gap; hide the line once typing starts | S | low |
| P18 | Bayad | All sits lower than the amount box, more so with an error, and did the same as the ₱20 chip ([screen](../../sarry_pics/audit-2026-12-19/46-bayad.png), [error](../../sarry_pics/audit-2026-12-19/47-bayad-empty.png)) | Uneven | Line them up; keep one of the two (ask first) | S | low |
| P19 | Scan to sell / Price check | Switching makes the camera shorter and moves its buttons ([Sell](../../sarry_pics/audit-2026-12-19/30-sell.png), [Price check](../../sarry_pics/audit-2026-12-19/31-price-check.png)) | Buttons move under your finger | Keep the camera one height | S | low |
| P20 | Lock & PIN | "Set a PIN first" only has OK ([screen](../../sarry_pics/audit-2026-12-19/77-counter-needs-pin.png)) | A dead end | Add a Set a PIN button | S | low |

## Suggestions

| ID | Screen | Idea and where it comes from | Why it matters | Fix | Effort | Priority |
|---|---|---|---|---|---|---|
| S1 | Home money card | "vs yesterday" next to today's sales (dashboards seen on Pinterest) | One glance says good or slow day | One small line | S | med |
| S2 | Scan to sell, Counter | Total and Done fixed at the bottom while the list scrolls (POS designs seen on Pinterest) | Never hunt for the total | Sticky bottom bar (check what a long basket does first) | M | med |
| S3 | All products | "Out of stock (n)" tab next to Low stock, with status words on cards (inventory designs seen on Pinterest) | Out and low need different action | Add one filter chip | S | med |
| S4 | Counter Mode | Screen stays awake (from memory: common in POS apps) | Phone does not sleep mid-customer | `expo-keep-awake` (new library: your OK needed) | S | med |
| S5 | Transactions, Sales records | Search and pick a date (from memory: most POS apps) | "What did they buy last Tuesday?" | Search box and date chip | M | med |
| S6 | Sale finish | Change (sukli) as the biggest thing on screen (payment success screens seen on Pinterest) | Read at arm's length | Bigger number on the finish screen | S | low |
| S7 | Lock screen | Large round number keys with dots (seen on Pinterest; Sarry's lock screen was not opened) | Easier one-handed | Compare first | S | low |

Pass 2 added no suggestions. Ideas marked "from memory" have no source behind them.

## Dark mode and Extra large
- Dark: no black text or pure black background on Home, Utang, Report, More, a product, Expenses, Insights, Backup, Scan to sell, the picker, basket, receipt, customer, Add utang or Edit ([receipt](../../sarry_pics/audit-2026-12-19/60-dk-receipt.png), [customer](../../sarry_pics/audit-2026-12-19/61-dk-customer.png)). Faults seen: B4 and B22.
- Extra large: Home, Utang, Report, More, a product, All products, Scan to sell, Streak, basket, receipt, customer, Bayad, Edit, Error log and Speed test. Faults: B12, B20, B24, B27, P7, P13.

## Checked and working
- Receipt torn edge and BAYAD stamp from 2026-12-08, light and dark ([light](../../sarry_pics/audit-2026-12-19/40-receipt-2.png), [dark](../../sarry_pics/audit-2026-12-19/60-dk-receipt.png)).
- "1 item to check" on Snap check-up, fixed 2026-12-18 ([screen](../../sarry_pics/audit-2026-12-19/22-snap-checkup.png)).
- Bayad with no amount shows the error under the box; a part payment adds up ([screen](../../sarry_pics/audit-2026-12-19/49-bayad-done.png)).

## Not reached
- Counter Mode inside, and every PIN screen: Sarry Dev has no PIN, and one was not set.
- Snap check-up and Snap test past their first screen; Snap with a real item.
- Welcome step 2, saving Edit, deleting a customer line, the phone's share sheet, Shopping trips with data, Price changes, restore.
- Home screen widgets, Small and Large text.
- "Sell 1 · ₱0.00" on Price later items (fixed 2026-12-18): no such item in Sarry Dev, so still not seen on the phone.

## Test data left in Sarry Dev
Customer "QA Test Customer" (₱20 utang, ₱5 paid, owes ₱15); sales records R-000003 (GCash), R-000004 and R-000005 (cash), ₱10 each; Wallet stock 15 → 10. Pass 1 also sold and undid items on Home.
