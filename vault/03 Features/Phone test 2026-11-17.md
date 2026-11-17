---
status: doing
version: 1.9
---
# Phone test 2026-11-17

Everything built on 2026-11-17, in one pass. Expo Go is enough for parts 1-3; part 4 needs a new build.
Tick a box when it works; anything wrong becomes a line under "Found" (screenshot if it's a look problem).

## 1. Page changes (no empty slide-ins) — [[No skeletons - placeholders and measure first]]
- [x] Home: tap a product's name area → open the product. It slides in already drawn (name, price, stock, photo); the expiry line / last count may appear a moment later in place
- [x] Catalogue → a product: same
- [x] Find by barcode (Scan) → Open: same
- [x] Insights or the bell → a product (first time since opening the app): a quick fade, not an empty slide then a pop
- [x] Utang list → a customer, first time: a quick fade. Back, open the same customer again: drawn at once, the balance is right from the start (never "₱0" for a moment)
- [x] Sell 1 on Home, then open that product: the stock is right within a blink
- [x] Bayad a customer, back, open them again: the new balance shows (an old one for a blink is OK, a wrong one that stays is not)
- [x] Photos on Home, Catalogue and the product screen appear with no fade; scroll Home fast: no grey/colored "skeleton" boxes lingering
- [x] Backup & restore → Undo last restore (or a restore), then open a product: it shows the restored data, not the old one

## 2. Keyboard (nothing hidden behind it) — [[Version 1.10 plan]] "Keyboard pass"
- [x] Customer → Bayad: tap the last box; it shows above the keyboard, Save reachable
- [x] Customer → Pay online, Details (name / phone / limit), Add utang: same
- [x] Home → GCash & load sheet: type in every box; scrolls; short sheets look the same as before
- [x] Shopping list → Add item; GCash & load screen → a wallet's balance
- [x] Payment QR: the test amount box stays visible while typing
- [x] Restock / Choose products: type in search; the Confirm button stays above the keyboard
- [x] PIN popup → Forgot PIN, and the lock screen → Forgot PIN: the code box and its buttons are visible
- [x] Expiry date wheel still spins inside its sheet
- [x] Typing feels instant everywhere (if a box lags, write down which screen)

## 3. Wording + data safety (built earlier today)
- [ ] [[Wording pass - not an official receipt]]: its test list (2026-11-18: all OK except the fresh-install first run, left for the APK)
- [ ] [[Data safety before going public]]: its test list (the Utang widget part needs part 4) (2026-11-18: "Changing phones?" card OK; restore on a second phone left for the APK)

## 4. Needs a new build (with the next APK)
- [ ] Utang widget shows no names until Settings → "Names on the Utang widget"
- [ ] Widgets: [[Home screen widget]] "Widgets phone test"

## 5. Native feel (6 quick checks) — [[Design References]] 2026-11-17
- [x] Swipe back (Android back gesture) from a product, a customer and Settings: goes back one page, never closes the app by surprise
- [x] Back gesture with a sheet open: closes the sheet only
- [x] Text box: tap one on Add Item and a sheet; the box is above the keyboard (same as part 2)
- [x] Tabs: tap each tab fast, back and forth; no lag, the right tab lights up, the bar hides while typing
- [x] Sheet: drag one down to close it; tap the dark part above it to close it
- [x] Scroll: Home, Catalogue and a long Utang list scroll smoothly, no jumps when photos load
- [x] Press: every button shows it was pressed; small icons (✎, ☆, chevrons) are easy to hit with a thumb
- [x] Frequency of use: sell 10 items in a row on Home and in Scan to sell. Does any ✓, "−1" or Undo bar slow down the next sale? Write down which one if yes
- [x] Hand the phone to someone else for 2 minutes (sell, restock, add utang) and watch where they get stuck

## Found
- 2026-11-18: nothing found in parts 1, 2, 3 and 5. Left for the next APK: part 4, first run on a fresh install, restore on a second phone.
