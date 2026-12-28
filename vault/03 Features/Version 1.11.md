---
status: doing
version: 1.11
updated: 2026-12-28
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

To undo one part: `git revert <its commit>`. The tables and rules are in one commit before the screens; they can stay.

## Phone test (Sarry Dev first, then the APK over 1.10)
**Before installing 1.11 over the store app: make a backup and save it to Drive.** The new Sarry changes the database (v24).
- [ ] Upgrade: old products, utang, sales and wallet balances are all still there
- [ ] Snap: an item Snap knows, hands-free and with the Snap button, in Scan to sell AND Counter Mode: it only shows choices, nothing is sold until a tap. A barcode still sells at once
- [ ] Kuha: take 2 of a product: stock −2, Sales and the drawer on Home don't change, Undo puts them back; more than the stock left = the box says so; the row is grey at 0 stock
- [ ] Kuha in the Monthly report: pieces and amount at puhunan, net tubo unchanged, also in the shared PDF
- [ ] GCash check: sell with GCash: "Did you see it?" starts at Not yet; Done → Home shows "1 GCash / Maya payment to check"; I saw it → Undo → I saw it; close = the row is gone. Yes on the receipt = no row. Cash = no question
- [ ] Report a problem: Messenger opens to Sarry's page with the message filled in. Close it without sending: nothing was sent. Also try with Messenger not installed
- [ ] Share the error log: opens the share menu, only after the tap
- [ ] Utang privacy: the note shows on the first new customer only (also from Scan to sell); Delete is refused with a balance; a paid customer can be deleted (PIN asked if set) and is gone from the list; that day's old totals are the same
- [ ] GCash & load: name, number and reference saved on a record; Share a sale: Picture and Text
- [ ] The "tie" pack price
- [ ] Extra large text + dark mode on: the receipt, Payments to check, the Kuha sheet
- [ ] Widgets, camera, notifications and backup still work (their packages were updated)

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
