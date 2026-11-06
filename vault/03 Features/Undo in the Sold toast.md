---
status: doing
version: 1.2
---
# Undo in the Sold toast

Idea #20 from [[Future features]]. A quick sell on Home shows "✓ Sold 1 × Coke · ₱20 **UNDO**" for 4.5 s. UNDO takes the sale back right away (no "are you sure?": the tap comes right after the sale), then shows "Undone: 1 × Coke". The orange undo bar (5 min) still works for later.

Code: `Toast` got an optional `action={{ label, onPress }}` (stays longer, `pointerEvents="box-none"` so only the button catches taps). Home keeps `toastSale` next to `toast`.

## Done when
- [x] UNDO on the Sold toast takes the sale back and the stock returns
- [ ] Tested on the phone

## Gap found (audit 2026-11-02)
- Home's Last sale bar can undo a sale that was put on utang: the sale goes, the utang stays (`getRecentSale` + `undoSale` ignore `receipt_id`). Risk 1 in [[Sarry Audit 2026-11-02]].
