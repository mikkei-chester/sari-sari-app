---
status: done
version: 1.5
---
# Livelier Sarry

From [[Version 1.5 plan]] (Mikkei picked A–F). Words in `src/i18n/en.ts` → `sarry`, picked by `src/sarry.ts`.
- **A. Greeting on Home** (`SarryGreeting`): at the top of Home, Sarry's head + a green speech bubble: "Magandang umaga / hapon / gabi!" + a line by time of day. Tap → a tip (💡, 8 tips, never the same twice in a row).
- **B. Tap reactions** (`Mascot talk`): she hops (Reanimated spring), a tick buzz, and a speech bubble with a random line for 2.5 s. On in empty lists and the welcome guide.
- **F. Switch**: Settings → Sarry → "Sarry's tips and reactions" (`sarryOn` in the theme context, setting `sarry_on`). Off = no greeting, taps do nothing.
- **C. First-time tips** (`ScreenTip id=…`): a yellow card with thinking Sarry on Utang, Scan to sell, Low stock, Shopping list, Report, Catalogue; ✕ = never again (setting `tip_<id>`).
- **D. Celebrations** (`src/celebrate.ts` + `Celebration` overlay in the root layout): after every sale (Home, Scan to sell, Counter Mode) `afterSale(db)` checks: daily goal reached > 10th/25th/50th/100th sale > first sale of the day; each once a day (settings `celebrated_*`). A card with celebrating Sarry + confetti for 2.6 s, a happy buzz; never blocks taps. (Fully paid already celebrates on the Bawas Utang receipt.)
- **E. The day's story**: Close the day → a sheet with Sarry (celebrating, or thinking if the drawer is short): sales + items, best seller, tubo (not in Simple mode), the drawer result; Share + "Pahinga na 😴". With Sarry off: the old short message.

## Done when
- [x] A, B, F built
- [x] C, D, E built
- [x] Phone: greeting shows + tip on tap; tap Sarry in an empty list → hop + bubble; switch off → all quiet (tested 2026-11-12)
