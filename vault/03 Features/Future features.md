---
status: todo
version: later
---
# Future features (ideas list)

Ideas from Mikkei and from building, kept here so nothing is lost. Each becomes its own feature note when we start it (2 directions → pick → build → screenshot check).

## From Mikkei (2026-10-20)
- **Notifications** → [[Notifications]] (in-app alerts first, then phone notifications).
- **Receipt checking for the shopping list**: photograph the supplier's receipt and tick the items automatically. Needs text recognition (ML Kit / a bigger library, maybe not in Expo Go) → after the simple version in [[Shopping List]] (a restock already ticks the item).
- **Faster item names** (2026-12-20) → [[Faster item names]]: name from the barcode, suggestions, copy a similar item, read the pack.
- More "life" in screens: keep adding small motion (fade-ins, count-ups, progress bars) where it helps.

## Ideas list (2026-10-21, for Mikkei to pick)
**At the counter (fastest wins)**
1. ✅ built → [[Change calculator (sukli)]]. **Change calculator (sukli)** on the receipt + Counter Mode: tap ₱100 / ₱500 → change + which bills (Stitch "Quick Punch In").
2. **Hold a basket**: park one customer's scan list, serve the next, come back (busy rush hour).
3. ✅ built → [[Price check]]. **Price check mode**: scan → shows price + stock big, sells nothing (for customers asking "magkano?").
4. **Haptic + sound on a good scan** (expo-haptics; a short beep) so you don't have to look.
5. **Loose items by amount from Home** (₱5 of ice) without opening the product.

**Stock**
6. **Expiry dates** per restock + an alert 7 days before ("3 Yakult expire Fri").
7. **Price change history** (puhunan went ₱14 → ₱15 on Oct 3) and a warning when puhunan rises above the selling price.
8. **Barcode labels / price list** to print or share for tingi items.
9. **Supplier per product** + the shopping list grouped by supplier (one trip per supplier).

**Utang**
10. ✅ built → [[Promise to pay]]. **Promise-to-pay date** + reminder on that day (Stitch partial payment).
11. ✅ built → [[Customer phone and utang limit]]. **Utang limit** per customer: warn before adding more.
12. ✅ built → [[Customer phone and utang limit]]. **Customer phone number** → the 💬 reminder goes straight to their SMS.
13. ✅ built → [[Bawas Utang receipt]]. **Bawas Utang receipt** to share after a payment (before / paid / remaining).

**Money**
14. ✅ built → [[Daily goal]]. **Daily goal** on the money card ("₱1,250 of ₱2,000 today") with a progress bar.
15. **Monthly report** (this month vs last month) + best day of the week.
16. ✅ built → [[End-of-day summary]]. **End-of-day summary** to share (Z-reading text): sales, cash, GCash/Maya, utang, expenses.

**App & safety**
17. **Backup from the Alerts screen** in one tap, and a weekly reminder.
18. **Phone notifications** (expo-notifications): close the day, backup, low stock ([[Notifications]] step 2).
19. **Tagalog / Bisaya** words (Phase 5) + a "first time" guide (3 swipe cards: Scan, Utang, Report).
20. ✅ built → [[Undo in the Sold toast]]. **Undo in the Sold toast** for quick sells from the grid ("Sold 1 Coke · UNDO").

**Fixes / polish noticed**
- Hard-coded English left in Scan to sell, Report details, Close the day, Expenses, Low stock → move to i18n.
- Older screens still on thin Ionicons + old sizes (product screen, transactions, insights, expenses, low stock, backup) → filled Material icons + Stitch sizes.
- Counter Mode: buttons right under the total when the list is empty (no big gap).

## Selling extras (still open from v8)
- **Change calculator (sukli)**: Stitch "Quick Punch In" (`design/stitch/v2/cashier-sheet.png`): tap what the customer gave (Sakto / ₱100 / ₱200 / ₱500 / ₱1k) → the change and which bills to give.
- Bundle prices (3 for ₱25).
- Sell by amount from Quick sell / the grid for loose items.

## Utang
- Promise-to-pay date per customer ("Biyernes, sahod day") with a reminder (Stitch partial-payment screen).
- "Bawas Utang" receipt after a payment (before / paid / remaining, % paid) to share.
- Customer phone number + one-tap SMS to that number.
- Utang limit per customer (warn before giving more).

## Reports
- Monthly report (this month vs last month), price history, profit per product.
- Printable / shareable end-of-day summary (Z-reading).

## Store & data
- Store name + owner name in Settings (shown on More, receipts, statements).
- Expiry dates, suppliers / purchase orders.
- Two phones sharing data (needs a server: big decision, see [[Local SQLite, no server]]).

## Finishing (from the v9 plan)
- [[Phase 5 - Translations and Accessibility]] (Tagalog, Bisaya, screen reader, big text check).
- [[Phase 6 - APK Size Trim]] (and build a new APK with everything).
