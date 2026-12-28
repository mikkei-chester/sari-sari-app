---
updated: 2026-12-28
---
# Sarry Features: what Sarry can do

**The one list of what is built.** Check here before writing posts, website words or interview
answers. The website can be behind the app. Update this note when a feature ships or changes.
The live website's files are on the `website` branch; the `website/` folder here can be old.

- **1.10** = the version testers have (EAS build of 2026-12-21).
- **1.11** = built on `feature/1.11`, **not tested on the phone yet**, release planned 2027-01-04
  ([[Version 1.11]]).

Sarry is an Android app for sari-sari stores. No account, no server, works without internet.

## Selling
- Tap a product on Home to sell 1; hold it to sell 5 or 10, or one whole pack
- Scan to sell: barcodes with the phone camera, a basket, and a total
- Items with no barcode: tap the photo, use Snap, or print a barcode label
- Loose items (ice, rice): sell by amount, with no stock count
- Sukli (change) calculator
- Cash, GCash / Maya, or utang; your own payment QR, with the amount in it when Sarry can read it
- Undo the last sale; void an older one (PIN), kept in the list crossed out
- Sales records per customer, to share as text (1.11: or as a picture)

## Snap (recognizes items by camera, on the phone, offline)
- Take 3 or more photos of an item once, from different sides
- Point the camera at it: Snap shows its best guesses and you tap the right one
- Learns from the items you pick; hands-free mode keeps looking without a tap
- Train Snap (a small game) and a guided check-up of its photos
- "Not an item" photos (empty counter, hand, face) so it ignores them
- 1.10 has a switch to sell known items without asking; **1.11 removes it** (always asks)
- Needs the installed app, not Expo Go. It can guess wrong, which is why you tap to confirm

## Products and stock
- Add a product in steps: scan, name and price, category and stock, photos
- Selling price, puhunan and tubo per piece; "price later"
- Cases or boxes: restock by the pack, sell a whole pack
- Other names for search ("yelo", "ice tubig")
- Name suggestions; optional online name lookup by barcode (the only step that uses internet)
- Restock one or many at once; count the shelf to correct stock
- Low stock list and alerts
- Expiry dates per delivery, with "expiring soon" alerts and pulling out expired pieces
- Price change history
- Catalogue, common-items starter list, removed products can be brought back
- Shopping list with a trip budget, and past shopping trips
- 1.11: "Kuha sa tindahan", goods the family takes (stock goes down, not counted as a sale)

## Utang
- Customers with balances, biggest first, old utang highlighted
- Add utang by amount or from a sale's basket
- Partial or full bayad, with a payment record to share
- Promise to pay, utang limit per person, SMS reminder and utang summary
- 1.11: a one-time privacy note, and deleting a fully paid customer

## GCash, Maya and load
- Record cash-in, cash-out and load, with the fee. **Typed by hand: not connected to GCash or Maya**
- Balances for GCash, Maya, other wallets (including your own-named one) and load SIMs
- 1.11: name, number and reference on a record; fee by amount range; remove a wallet;
  "Did you see it in GCash?" check for wallet sales
- **Switched off:** reading GCash / Maya notifications (Play Protect blocked the APK)

## Money and reports
- Today / 7 days / 30 days: sales, net tubo, cash in drawer, how customers paid
- Close the day: count the drawer and see short or over; closing history
- Expenses
- Charts, best sellers, busy hours, best days, running out and forecast
- Monthly report, shareable as a PDF
- Daily sales goal, selling streak and badges
- 1.11: starting cash for the drawer

## Safety and helpers
- Owner PIN, fingerprint app lock, recovery code, hide money
- Counter Mode: a helper can sell; leaving it needs the PIN
- Backup to a file (with photos), automatic backup on the phone, restore
- Export products, sales and daily summary as spreadsheets (CSV)
- Hide the app's screen in recent apps

## Easy to use
- Simple mode (only selling, products, stock and utang)
- Four text sizes, light and dark
- Short setup, first tour, screen tips, Learn Sarry how-tos
- Sarry the mascot, with tips that can be turned off
- Reminders: low stock, close the day, backup, weekly summary
- 8 home screen widgets: today (2 sizes), quick scan, low stock, utang, close the day,
  expiring soon, streak
- 1.11: new 3-page setup, tablet and unfolded-phone layouts, Report a problem /
  Suggest a feature (opens Messenger)

## Not yet
- Tagalog and Bisaya (English only today)
- iPhone (settings only, no build)
- Public download and Google Play
- Practice store (planned for 1.12)
- Two phones sharing data, staff accounts
- Not a BIR POS: no official receipts or invoices
