---
status: doing
version: 1.8 (chain: 1.9)
---
# Price later for products

## What it does (one sentence)
Add a product without a selling price and set it later, so putting many items in at once is not a hassle.

## Why
Mikkei (2026-11-07): adding items "at once" is a hassle because of the price. Shopping list already has "set prices later" ([[Shopping List]], done 2026-11-07). This is the same idea for the Add Item form (products).

## Plan (agreed 2026-11-07, NOT built)
Do it in its own session, AFTER the test pass on 1.7.0 ([[Release 1.7.0]]): it touches the selling flow, and the last weeks of work are untested on the phone.

**Step 1**
- `products.price` stays `REAL NOT NULL`. **0 = "no price yet"** (no table rebuild: the data lives only on the phone). See [[Price later - 0 means no price yet]].
- `ProductForm.tsx`: the price box keeps its warning for a forgotten price; a small **"Price later"** link next to it is the only way to skip (a skip is on purpose). Validation at ~lines 499 and 630. Edit uses the same form: allow "no price", still block a wrong typed value.
- A product with price 0 shows a **"Set price"** tag instead of ₱0.00 (Home cards, product list, product screen, receipt).
- **A product with no price is never sold for ₱0.** Every sell path asks "What's the price?" first, saves it, then sells. Files that call `sell` / `sellPack`: `(tabs)/index.tsx`, `sell.tsx`, `product/[id].tsx`, `CounterMode.tsx`, `customer/[id].tsx`, `db.ts`. Scan to sell and Snap reach the same calls.
- **BUILT 2026-11-07 (typical markup chosen, no Settings %). Suggested price in the "What's the price?" popup** (idea, 2026-11-07): never copy puhunan as the price (zero tubo). If the product has a puhunan, show it and pre-fill puhunan + the store's typical markup % (median over products that have both price and puhunan; under 3 of those = default +20%, said to be a guess), rounded to a peso, with a "Use P10" one-tap; show "tubo P2 each" (reuse ProductForm tubo math ~line 310). Nothing saves until tapped. No puhunan = empty box. Open question: typical markup (no setup) vs a fixed % in Settings.
- Reports / tubo ignore products with no price (no fake loss).

**Step 2 (later session)**
- "Set prices" chain for products: Save and next / Skip for now, same as the shopping list (`openFirstUnpriced` pattern in `shopping-list.tsx`).

## Done when
- [x] Add Item: "Price later" works, product saved with price 0 (2026-11-07, NOT TESTED)
- [x] "Set price" tag instead of ₱0.00: Home cards, hold menu, picker, catalogue, product screen (2026-11-07, NOT TESTED); labels screen + removed list (2026-11-18, NOT TESTED). Printed labels leave the price line blank to write by hand
- [x] Selling a no-price product asks for the price first: Home, product screen, Scan to sell (+ Pick), customer utang, Counter Mode; `sell()` throws on 0 (2026-11-07, NOT TESTED). Loose "by amount" and "Sell 1 pack" skip it (they have their own price)
- [x] Reports and tubo: nothing to change, sales keep the price paid and a no-price product can't be sold (2026-11-07)
- [x] Edit still blocks wrong prices (a typed bad price still shakes; only the link skips it)
- [x] Chain "Set prices" for products (2026-11-12, NOT TESTED): Catalogue line "N products have no price yet · Set prices" → the same What's the price? popup with "2 of 5", Save and next, Skip for now; closing it ends the round; toast "All prices set" / "N still without a price". `runSetPrices` in `src/askPrice.ts`
- [ ] Tested on the phone
