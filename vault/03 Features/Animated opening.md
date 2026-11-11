---
status: done
version: 1.5
---
# Animated opening

Mikkei (2026-10-23): "do something with opening the app". After Android's still splash: `src/components/Opening.tsx` draws the same green + white logo (seamless), then on the **first open of the day** the logo pops, Sarry slides up waving with "Magandang umaga / hapon / gabi!" + "Handa na ang tindahan 🛒", and it fades into the app (~1.9 s). Other opens: a quick fade (0.45 s). Remove animations → gone at once.
- `_layout.tsx`: `SplashScreen.preventAutoHideAsync()` once; Opening hides the native splash when it's drawn (onLayout) — and always when it's done (Remove animations never draws it).
- Setting `last_opening` = the local date it last played in full.
- Runs while the app is starting anyway (fonts, database, lock check), so no extra waiting except the once-a-day greeting.

## Done when
- [x] Built
- [x] Phone (a real build): first open of the day → greeting; open again → quick fade; with a PIN the lock screen comes right after; Remove animations → straight in (tested 2026-11-12)
