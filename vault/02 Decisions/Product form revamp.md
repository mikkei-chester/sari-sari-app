---
date: 2026-10-20
status: decided
---
# Product form revamp (Add / Edit product)

## Question
Mikkei: make Add item more compact and convenient, and explain puhunan clearly ("is it the price paid at the market?").

## Decision
`src/components/ProductForm.tsx` (used by Add and Edit), same checks and saving as before:
- **Top card**: a square photo box (tap = take / retake; dashed green when empty) beside the name and the barcode (scan button joined to the box). "Remove photo" under it.
- **Price & puhunan card**: Selling price | Puhunan (each), both with ₱. Help line: **"Puhunan = what YOU paid for ONE piece at the market or supplier."** A live **tubo pill**: "Tubo ₱3.00 each · 16.7%" (red "you lose ₱X each" when below puhunan).
- **"Bought by the pack?"** helper: pack price ÷ pieces = puhunan each → **Use** fills the puhunan.
- Compact category chips (one sideways row), compact stock card ("Count the stock" switch, Pieces now, Alert me at + one help line).
- **Save button fixed at the bottom** (always in reach, above the phone's own bar).
- All words through i18n (`form.*`), filled Material icons, Stitch fonts.

Links: [[Add Product]] · [[Design References]]
