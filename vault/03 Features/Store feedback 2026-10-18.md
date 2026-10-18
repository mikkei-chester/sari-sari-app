---
status: doing
version: v1.5
---
# Store feedback 2026-10-18

What annoyed me after using v1 in the store, and what we'll do about it. Steps are in [[Roadmap]] (v1.5).

## Annoyances
1. **Labels I can't read** (e.g. Chinese). I make up a name, then I or a helper can't tell which product it is.
2. **I want barcode scanning:** scan to find the product, set its starting stock, and every scan sells 1.
3. **Stock goes down when I'm not in the store** and nobody records the sale, so the numbers drift.
4. **Loose items with no barcode:** dried fish I repack in cellophane, ice. Stock can't really be tracked.

## What we'll do
| Annoyance | Fix |
|---|---|
| 1 | Barcode finds the product no matter what name I gave it. Optional: a photo of the product |
| 2 | Barcode in 3 steps: test camera → barcode on products → scan to sell |
| 3 | Scan to sell makes it easy for helpers. **Stock count**: type the real shelf count; the difference is saved as unrecorded sales, not hidden |
| 4 | "Don't track stock" option (ice). Repacked fish: each pack is the product; Restock the number of packs when I pack |
| (data safety) | **Backup** first, before typing in all real products |

## Done when
- [x] Backup button works
- [x] Can scan a barcode into a product
- [x] Scanning sells 1
- [x] Stock count saves the difference
- [ ] Ice can be sold without stock
