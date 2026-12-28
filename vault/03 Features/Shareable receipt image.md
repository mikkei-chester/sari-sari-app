---
status: doing
version: 1.11
group: Next
---
# Shareable receipt image

Part of [[Future Roadmap]]. Was parked until users asked.

**Asked 2026-12-25:** a user wants to share a sale's receipt as an image slip, not only as text.

It is a **sales record**, not an official receipt or invoice ([[Sales record, not an official receipt]]).

## What it does
- **Share** on a sale (after Done, and in More → Sales records) asks **Picture** or **Text**.
- Picture = a paper slip: store name ("Sarry" if not set), "Sarry · Sales record", date, items,
  total, how it was paid, cash and change, a **BAYAD** stamp (**UTANG** in purple for utang),
  "Salamat po!", record number, "not an official receipt" line.
- Long names go onto more lines. Many items = a taller picture (very long ones are made narrower).
- Always light colors and the same text size, whatever the phone's settings are.
- Not included: bayad (utang payment) slips.

Choice made: [[Sale slip - paper picture, text stays]].

## How it works
`src/saleRecord.ts` (the words) → `src/slipLayout.ts` (where each one goes) →
`src/components/useShareSale.tsx` (draws it off screen, saves a PNG, opens the share menu).
No new library.

## Done when
- [x] Decided (a user asked; Mikkei picked A, text kept, sales only)
- [x] Built. Checked on the PC: types clean, sample slips with the real fonts have no overlapping
  or cut-off text. **NOT tested on the phone yet**
- [ ] Phone: after a sale, Share → Picture → send it to yourself in Messenger. Fonts, ₱, stamp and
  the whole slip look right
- [ ] Phone: Share → Text sends the same text as before
- [ ] Phone: More → Sales records → open one → Share → Picture
- [ ] Phone: a sale on utang shows the purple UTANG stamp and the name
- [ ] Phone: a sale with a long item name and 20+ items: the popup scrolls to Share, and the
  picture has every item and is readable in the chat
- [ ] Phone: with dark mode and Extra large text, the picture looks the same

## Later, if users ask
- The same slip for bayad (utang payments).
