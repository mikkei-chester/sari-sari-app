---
status: doing
version: 1.5
---
# Livelier Sarry

From [[Version 1.5 plan]] (Mikkei picked A–F). Words in `src/i18n/en.ts` → `sarry`, picked by `src/sarry.ts`.
- **A. Greeting on Home** (`SarryGreeting`): at the top of Home, Sarry's head + a green speech bubble: "Magandang umaga / hapon / gabi!" + a line by time of day. Tap → a tip (💡, 8 tips, never the same twice in a row).
- **B. Tap reactions** (`Mascot talk`): she hops (Reanimated spring), a tick buzz, and a speech bubble with a random line for 2.5 s. On in empty lists and the welcome guide.
- **F. Switch**: Settings → Sarry → "Sarry's tips and reactions" (`sarryOn` in the theme context, setting `sarry_on`). Off = no greeting, taps do nothing.
- Next: C (first-time tips per screen), D (celebrations), E (the day's story).

## Done when
- [x] A, B, F built
- [ ] Phone: greeting shows + tip on tap; tap Sarry in an empty list → hop + bubble; switch off → all quiet
