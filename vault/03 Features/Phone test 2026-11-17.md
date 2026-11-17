---
status: todo
version: 1.9
---
# Phone test 2026-11-17

Everything built on 2026-11-17, in one pass. Expo Go is enough for parts 1-3; part 4 needs a new build.
Tick a box when it works; anything wrong becomes a line under "Found" (screenshot if it's a look problem).

## 1. Page changes (no empty slide-ins) — [[No skeletons - placeholders and measure first]]
- [ ] Home: tap a product's name area → open the product. It slides in already drawn (name, price, stock, photo); the expiry line / last count may appear a moment later in place
- [ ] Catalogue → a product: same
- [ ] Find by barcode (Scan) → Open: same
- [ ] Insights or the bell → a product (first time since opening the app): a quick fade, not an empty slide then a pop
- [ ] Utang list → a customer, first time: a quick fade. Back, open the same customer again: drawn at once, the balance is right from the start (never "₱0" for a moment)
- [ ] Sell 1 on Home, then open that product: the stock is right within a blink
- [ ] Bayad a customer, back, open them again: the new balance shows (an old one for a blink is OK, a wrong one that stays is not)
- [ ] Photos on Home, Catalogue and the product screen appear with no fade; scroll Home fast: no grey/colored "skeleton" boxes lingering
- [ ] Backup & restore → Undo last restore (or a restore), then open a product: it shows the restored data, not the old one

## 2. Keyboard (nothing hidden behind it) — [[Version 1.10 plan]] "Keyboard pass"
- [ ] Customer → Bayad: tap the last box; it shows above the keyboard, Save reachable
- [ ] Customer → Pay online, Details (name / phone / limit), Add utang: same
- [ ] Home → GCash & load sheet: type in every box; scrolls; short sheets look the same as before
- [ ] Shopping list → Add item; GCash & load screen → a wallet's balance
- [ ] Payment QR: the test amount box stays visible while typing
- [ ] Restock / Choose products: type in search; the Confirm button stays above the keyboard
- [ ] PIN popup → Forgot PIN, and the lock screen → Forgot PIN: the code box and its buttons are visible
- [ ] Expiry date wheel still spins inside its sheet
- [ ] Typing feels instant everywhere (if a box lags, write down which screen)

## 3. Wording + data safety (built earlier today)
- [ ] [[Wording pass - not an official receipt]]: its test list
- [ ] [[Data safety before going public]]: its test list (the Utang widget part needs part 4)

## 4. Needs a new build (with the next APK)
- [ ] Utang widget shows no names until Settings → "Names on the Utang widget"
- [ ] Widgets: [[Home screen widget]] "Widgets phone test"

## Found
