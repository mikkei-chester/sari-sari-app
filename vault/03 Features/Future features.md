---
status: todo
version: later
---
# Future features (ideas list)

Ideas from Mikkei and from building, kept here so nothing is lost. Each becomes its own feature note when we start it (2 directions → pick → build → screenshot check).

## From Mikkei (2026-10-20)
- **Notifications** → [[Notifications]] (in-app alerts first, then phone notifications).
- **Receipt checking for the shopping list**: photograph the supplier's receipt and tick the items automatically. Needs text recognition (ML Kit / a bigger library, maybe not in Expo Go) → after the simple version in [[Shopping List]] (a restock already ticks the item).
- More "life" in screens: keep adding small motion (fade-ins, count-ups, progress bars) where it helps.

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
