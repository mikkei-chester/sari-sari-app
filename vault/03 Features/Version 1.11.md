---
status: doing
version: 1.11
updated: 2026-12-29
---
# Version 1.11

Branch `feature/1.11`. Release to testers planned **Mon 2027-01-04**. The practice store moved to 1.12 (Mikkei, 2026-12-28).
Everything below is built and passes the PC checks (`npm test`, `npx tsc --noEmit`), but is **NOT tested on the phone yet**.

## What's in it
| Part | Where | Commit says |
|---|---|---|
| Package security updates (still SDK 57) | `package.json` | "Package security updates" |
| Snap never sells by itself | Scan to sell, Counter Mode, Settings → Snap | "Snap never sells by itself" |
| Kuha sa tindahan | product screen → Stock, Monthly report + its PDF | "Kuha sa tindahan" |
| GCash check | receipt (GCash / Maya), a row on Home | "GCash check" |
| Report a problem / Suggest a feature | More → Help & fixes | "Report a problem" |
| Utang privacy | first new customer, customer → Phone & utang limit | "Utang privacy" |
| GCash record details + share a sale as a picture | built 2026-12-23 / 12-25, merged in | "Merge GCash record details" |
| Starting cash (feedback 12-23) | Home's money card, Report, Close the day | "Starting cash" |
| GCash fee by amount range + remove a wallet (feedback 12-23) | GCash & load: "Change" under the fee; a wallet's sheet | "GCash fee by amount range" |
| Black camera: Try again, a switch, error log (feedback 12-23) | Scan to sell, Counter Mode | "Black camera" |
| Tablets, unfolded and very small phones | the whole app | "Tablets and unfolded phones" |
| iPhone settings only, no build | `app.json`, `app.config.js` | "iPhone settings" |
| Readable dates, tidier Transactions popup | Transactions, Sales records, GCash & load, Shopping trips, customer, product | "Dates people can read" |
| New first-time setup (3 pages) + Add an item by typing | first open; Settings → Setup guide | "New first-time setup" |
| Add item asks how + Save and add next (added 2026-12-30) | Home → Add item, the form's last step | "Add item asks how" |

To undo one part: `git revert <its commit>`. The tables and rules are in one commit before the screens; they can stay.

## Phone test (Sarry Dev first, then the APK over 1.10)
**Before installing 1.11 over the store app: make a backup and save it to Drive.** The new Sarry changes the database (v24).
- [ ] Upgrade: old products, utang, sales and wallet balances are all still there (Sarry Dev 2026-12-29: OK, but no wallets were set there; again on the store app)
- [x] (Sarry Dev 2026-12-29, real items by Mikkei) Snap: an item Snap knows, hands-free and with the Snap button, in Scan to sell AND Counter Mode: it only shows choices, nothing is sold until a tap. A barcode still sells at once
- [x] (Sarry Dev 2026-12-29) Kuha: take 2 of a product: stock −2, Sales and the drawer on Home don't change, Undo puts them back; more than the stock left = the box says so; the row is grey at 0 stock
- [x] (Sarry Dev 2026-12-29, PDF by Mikkei) Kuha in the Monthly report: pieces and amount at puhunan, net tubo unchanged, also in the shared PDF
- [x] (Sarry Dev 2026-12-29) GCash check: sell with GCash: "Did you see it?" starts at Not yet; Done → Home shows "1 GCash / Maya payment to check"; I saw it → Undo → I saw it; close = the row is gone. Yes on the receipt = no row. Cash = no question
- [ ] (Sarry Dev 2026-12-29: OK with Messenger; left: a phone without Messenger) Report a problem: Messenger opens to Sarry's page with the message filled in. Close it without sending: nothing was sent. Also try with Messenger not installed
- [x] (Sarry Dev 2026-12-29) Share the error log: opens the share menu, only after the tap
- [x] (Sarry Dev 2026-12-29) Utang privacy: the note shows on the first new customer only (also from Scan to sell); Delete is refused with a balance; a paid customer can be deleted (PIN asked if set) and is gone from the list; that day's old totals are the same
- [x] (Sarry Dev 2026-12-29) GCash & load: name, number and reference saved on a record; Share a sale: Picture and Text
- [x] (Sarry Dev 2026-12-29) The "tie" pack price
- [x] (Sarry Dev 2026-12-29, the rest by Mikkei) Transactions: tap a sale: Change payment, Void sale, Close stand one under the other, each on one line, and Sarry is happy. Void still asks first, with worried Sarry. Dates read "Dec 22, 2026 · 2:50 AM"
- [x] (Sarry Dev 2026-12-29, the rest by Mikkei) Setup guide (Settings): 3 pages, light and dark. Typing the store name: the box stays above the keyboard. The phone's Back goes one page back. The products pop in once, smoothly. Back slides the other way. The clock and battery are readable on the green awning. "How selling works" opens a sheet
- [x] (Sarry Dev 2026-12-29) Setup guide → Add an item: opens at the name, no camera; Back leaves. Scan a barcode and Pick common items still work
- [ ] (Sarry Dev 2026-12-29: all OK; left: asked again the next day) Starting cash: open Home's money card, add ₱500: the drawer goes up by 500, Sales don't. Same number in Report and More. Close the day starts with 500 in the box. Next day it's asked again
- [x] (Sarry Dev 2026-12-29) Cash-out bigger than today's cash, no starting cash: the folded card says "Below ₱0? Add this morning's cash"
- [x] (Sarry Dev 2026-12-29) Fee ranges: up to 250 = 5, up to 500 = 10. Then 250 → 5, 251 → 10, 501 → the ₱500 rule. Remove the ranges = as before
- [x] (Sarry Dev 2026-12-29) Remove a wallet you named: gone from Home and the Wallets total; its old records still show its name
- [x] (Sarry Dev 2026-12-29, the rest by Mikkei) Camera: works as before in Scan to sell, Counter Mode, Scan and Train Snap. Tap the green line under the camera → "Camera is black?" on and off: the picture stays, barcodes and Snap still work. No "camera isn't showing" message on a working camera
- [x] (Sarry Dev 2026-12-29, 720 dp wide) Tablet size, in **Sarry Dev only** (make the phone act like a tablet-sized screen, then set it back), or a real tablet: the app sits in the middle, popups too
- [x] (Sarry Dev 2026-12-29) Extra large text + dark mode on: the receipt, Payments to check, the Kuha sheet
- [x] (Sarry Dev 2026-12-29, the rest by Mikkei) Widgets, camera, notifications and backup still work (their packages were updated)
- [ ] (Sarry Dev 2026-12-30: all OK in light, Normal text; left: Mikkei, dark, Extra large, a real barcode) Add item: the three choices; Save and add next comes back empty with "1 added"; Done leaves; Save and done saves once. From a scan of an unknown barcode there is only the one Save button

## Before it goes out
- [ ] Phone test done, fixes in
- [ ] Website privacy page: a GCash record can hold a name and number, and Report a problem opens Messenger
- [ ] Mikkei decides: GitHub repo public or private ([[GitHub repo is public]])
- [ ] EAS build (1.11.0 / versionCode 16), install over 1.10, quick check
- [ ] Tester message sent

## What's new (draft)
**Sarry 1.11**
- **Kuha sa tindahan.** When the family takes something, open the product and tap Kuha sa tindahan. Stock goes down, but it isn't counted as a sale. The Monthly report shows how much was taken.
- **Did you see the GCash?** After a GCash or Maya sale, Sarry asks if you saw the money in your app. Tap Not yet and it waits on Home until you check. Sarry isn't connected to GCash, so you are the one who checks.
- **Snap always asks first.** Snap shows its best 3 and you tap the right one. It never sells by itself.
- **Delete a paid-up customer.** Once the utang is ₱0 you can erase their name and number. Names stay on your phone.
- **GCash records can hold more:** the name, number and reference number.
- **Share a sale as a picture** or as text.
- **Report a problem** in More → Help & fixes. It opens Messenger; nothing is sent until you press Send.
- **A friendlier first setup**, one question at a time.
- **Easier adding.** Add item asks how: scan, type, or pick from common items. Save and add next lets you add one after another.
- **Starting cash.** Type this morning's cash on Home, so the drawer is right even after a big cash-out.
- **Your own GCash fees.** For example ₱5 up to ₱250 and ₱10 up to ₱500.
- **Remove a wallet** you don't use.
- **Camera is black?** There's a switch for it: tap the green line under the camera.
- **New streak badges.** Sarry has her own picture for 3, 7, 30, 100 and 365 days, and the next one shows how many days are left.
- Looks better on tablets.
- Security updates inside the app.

## Tester message (draft, NOT sent; Mikkei checks the words)
> Hi po! May bagong Sarry, version 1.11.
>
> Bago i-install: mag-backup muna (More → Backup & restore) at i-save sa Drive. Tapos i-install lang sa ibabaw ng luma, huwag i-uninstall para hindi mabura ang tindahan ninyo.
>
> Paki-try po:
> 1. Kuha sa tindahan: buksan ang isang product, tapos kumuha ng 1. Bababa ang stock pero hindi siya benta.
> 2. Magbenta gamit ang GCash. Tatanungin kayo kung nakita na ninyo ang bayad.
> 3. Snap: lagi na siyang magtatanong bago magbenta.
>
> Pag may problema o suggestion: More → Help & fixes → Report a problem. Salamat po!

## Done when
- [x] All five features built, each in its own commit
- [x] PC checks pass (tests, types, the app bundles)
- [ ] Phone test passes
- [ ] Built and sent to testers
