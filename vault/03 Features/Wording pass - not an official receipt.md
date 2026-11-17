---
status: doing
version: 1.9.0
group: Going public
---
# Wording pass - not an official receipt

Step 0 of [[Sarry Going Public Plan 2026-11-17]] (section 4). Decision: [[Sales record, not an official receipt]].

## What was built (2026-11-17, NOT tested on the phone)
- `src/saleRecord.ts` (new): one text for a shared sale, used by the sale sheet (`ReceiptModal`) and More → Sales records (`receipts.tsx`). Starts "Sarry · Sales record", "Record no. R-…", ends with the disclaimer line.
- Sale sheet: "Ref." → "Record no." + the disclaimer line under it.
- Sales records popup and the Bayad sheet: small disclaimer line above the buttons.
- Bayad share text and the utang summary text end with "Utang record only, not an official receipt." The utang summary's words moved into `en.ts` (`customer.summary*`).
- Monthly PDF footer: "… · For the owner's own use. Not books of accounts or a tax record."
- More: "About Sarry" card at the bottom. First run (step 1): one line under the data box.
- `en.ts`: Receipts → Sales records everywhere, "Bayad received" → "Bayad noted", "Share statement" → "Share utang summary", tour texts, GCash helper "marked as paid", store name hint; new group `disclaimer`. One error message in `db.ts` too.
- Tagalog / Bisaya versions of the lines: only in the plan note (the app's `tl.ts` / `ceb.ts` are still empty).

## Done when
- [x] Built, `npx tsc` clean
- [ ] Phone: sell → Done → sheet shows "Record no." + the line; Share → text ends with the line
- [ ] Phone: More → Sales records → open one → line above Share; Share → same text
- [ ] Phone: customer → Bayad → sheet line; Share → SMS ends with the utang line; "Share utang summary" too
- [ ] Phone: Monthly report → Share the month → PDF footer has the line
- [ ] Phone: More → bottom → About Sarry card reads well in light and dark mode
- [ ] Phone: fresh install → first run step 1 shows the line, nothing cut off
- [ ] A native speaker checks the Tagalog / Bisaya lines before they go in the app or the listing
