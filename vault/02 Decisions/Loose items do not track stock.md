---
date: 2026-10-18
status: decided
---
# Loose items do not track stock

## The question
Ice and repacked dried fish have no barcode and can't really be counted. How should the app handle them?

## Options I considered
- **A: Track them anyway.** Stock goes negative or is always wrong; low-stock warnings are noise.
- **B: Don't sell them in the app.** Then daily sales totals miss real money.
- **C: A per-product `track_stock` switch.** Off = sales are saved, but no stock number, never low, no restock.

## Decision
C. New column `track_stock` (1 = track, 0 = loose), added by a migration. Switch in the product form.

## Why
Sales totals stay complete (v3 reports), and the stock screens only show things that can really be counted. Repacked fish can still be tracked in packs (Restock N packs) if I want.

## When I'd revisit this
If loose items need different prices each time (e.g. ₱5 or ₱10 ice). Then: "sell by amount".
