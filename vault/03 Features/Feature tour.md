---
status: doing
version: 1.4
---
# Feature tour

"Ipakita ni Sarry" (references: coach-mark tours, [[Design References]] 2026-10-23). After the first-time setup, Home dims and lights up one real part at a time with Sarry's tip (dots · Skip · Next), 7 stops: search + Scan pill → money card → fast operations → your products (tip in the middle) → the round Scan button → the 🔔 bell → "You're ready! 🎉" (celebrating Sarry).
- Shows once (setting `tour_done`); Settings → **Take the tour** resets it and goes to Home.
- How: parts register themselves in `src/tour.ts` (`setTourTarget(name, ref)`, `collapsable={false}`); `measureTarget` = `measureInWindow` wrapped in a Promise. `src/components/Tour.tsx` draws 4 dark rectangles AROUND the lit box + a yellow outline + the tip below/above it. No new library.
- Existing phones get the tour once too (new feature showcase).

## Done when
- [x] Built
- [ ] Phone: the lit boxes line up with the real parts (status bar / edge-to-edge offsets!), Skip, Next, last step, Take the tour again
