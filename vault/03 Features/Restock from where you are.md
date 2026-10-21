---
status: done
version: 1.3
---
# Restock from where you are

From [[Feedback 2026-10-21]] item 1.
- **Low stock:** each row has **Restock** (picker opens with that product picked, shown first); top **Restock all low (N)** (all picked at once, fix with − / +, one Add to stock). Share is still there.
- **Home sold-out card:** tap → red "out of stock" toast with **RESTOCK** → picker with it picked.
- **Home ⋯ sheet:** **Restock ›** under Open product.
- Suggested amount: up to **double the alert level** (alert 5, 2 left → 8); products with a pack → whole packs, rounded up (`suggestRestock` in `src/packs.ts`).
- `ProductPicker` got `preselect?: RestockPreset[]` (productId, count, byPack). The Home Restock tile still opens it empty.

## Done when
- [x] Built, released in 1.3.0
- [ ] Phone: Low stock → Restock one; Restock all low; sold-out card → RESTOCK; ⋯ → Restock
