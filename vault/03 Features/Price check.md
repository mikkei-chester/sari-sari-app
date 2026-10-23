---
status: done
version: 1.4
---
# Price check

Idea #3 from [[Future features]], picked for 1.4. For customers asking "magkano po?".
- Scan to sell has a **Sell | Price check** switch on top. In Price check, a scan beeps and shows a card: category icon, name, **price big** (`Money` 40), stock (or "2 cases + 2 pcs", "loose", "Out of stock"). Nothing is sold.
- **Sell 1** on the card sells it (normal sale, into this customer's list) and switches back to Sell. **Open ›** = the product screen.
- Unknown barcode: same as Sell (Add product / Skip).
- New fast operation **Price check · Magkano?** (in the More sheet) opens `/sell?mode=price` (`useLocalSearchParams`).
- The switch resets when you leave the screen.

## Done when
- [x] Built, released in 1.4.0
- [ ] Phone: More → Price check → scan → price shows, stock unchanged → Sell 1 → it's in the list, mode is Sell
