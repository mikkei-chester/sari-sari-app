---
status: doing
updated: 2026-12-08
---
# Sarry Visual Polish & Life Vision (Cross-Agent Handoff)

A shared vision and phased plan for bringing more warmth, Filipino sari-sari store soul, and tactile craft to Sarry — while strictly keeping 1-tap counter speed, beginner-readable TypeScript, zero bloat, and every rule in `design/DESIGN.md` and [[Motion System]].

> **For Claude / any follow-up agent:** Read this note before continuing any phase below. Respect `CLAUDE.md` (Expo SDK 57, `useStyles(makeStyles)`, `font(n)`, no `fontWeight`, no emojis, no new dependencies without asking Mikkei, `npx tsc --noEmit` clean).
>
> **Shared Figma Design Lab (Live):** https://www.figma.com/design/njpsyMySW3Rch8av14U9LD
> - File key: `njpsyMySW3Rch8av14U9LD`
> - Full Visual Vision Board: `2:2` (`?node-id=2-2`)
> - Brand Tokens & Real Assets Kit: `2:3` (`?node-id=2-3`)
> - Screen 1 · Home (Warm Bubble + Sky Badge + Anchored Undo): `2:45` (`?node-id=2-45`)
> - Screen 2 · Sold Receipt (Zig-Zag Edge + BAYAD Stamp): `2:99` (`?node-id=2-99`)
> - Screen 3 · Sales Report (Safe to Spend + Fiesta Streak): `2:135` (`?node-id=2-135`)

> **Figma index (pages, node ids, icon components): [[Figma Design Lab]].**
> **Who edits what in Figma (2026-12-08):** Antigravity owns the Asset & Token Kit (`2:3`: uploading more real assets). Claude owns the screen frames (`2:45`, `2:99`, `2:135`) and new exploration frames beside them. Only one agent edits the file at a time; whoever edits adds a line to today's dev log.
> **2026-12-08, Claude:** the 3 screens now match DESIGN.md (Home search + 5 fast-op tiles + All tools, card-wide photos with ⋯, red low stock; Receipt ✓ half above the card + Paid by chips; Report Keep bucket in blue). Not on Home in the frame for space: the staples row and the tab bar.

## The Visual Vision (in plain words)
Sarry should feel like **a warm, handcrafted neighborhood tindahan meets a crisp modern e-wallet**:
- **Soft, cohesive surfaces** instead of harsh wireframe outlines: Sarry's speech bubble lifts off the cream `#F8F5EF` page with a gentle contour shadow and mood-tinted outline (warm border for talk, golden for excited, amber for worried), plus a tiny static sun/moon badge for time-of-day warmth.
- **Tactile paper & ink store rituals**: just like [[DayClosedShutter]] gives closing the day a metal shutter + padlock click, paying a basket feels like tearing off a real store receipt (perforated zig-zag bottom edge + tilted `BAYAD` ink stamp thump).
- **Zero wasted artwork**: wire in the animated 256px WebPs (`assets/sarry-animations/256/`), fiesta banderitas (`assets/imgs/sarry-cartoon-assets/store/`), barangay street (`street/`), brand-free starter products (`assets/imgs/sarry-new-items/`), and milestone poses (`assets/stuff/sarry-milestone-poses/`).
- **High-value Filipino store tools**: Puhunan vs. Tubo "Safe to Spend" split, Palit-Bote (bottle deposit) tracking, branded shareable receipt/utang images, and Suki customer avatars.

## Phases (small, phone-testable steps)

### Phase 1 — Warm Speech Bubble, Sky Badge & Tactile Receipt (BUILT 2026-12-08, NOT phone-tested)
- [x] `src/components/SpeechBubble.tsx`: replaced harsh 1.8 px black outline with mood-aware 1.5 px outline (`colors.border` / `colors.yellow` / `colors.orange`) + contour-matched soft SVG shadow.
- [x] `src/components/SarryGreeting.tsx`: added static 20 px morning sun (`sun-face.png`) / evening moon (`moon.png`) badge in the greeting bubble.
- [x] `src/components/ReceiptEdge.tsx` + `src/components/Stamp.tsx`: reusable SVG perforated paper edge + tilted rubber-stamp thump (respects `useReducedMotion`).
- [x] `src/components/ReceiptModal.tsx`: attached `<ReceiptEdge />` to the receipt card and added the green `BAYAD` `<Stamp />`.
- [ ] Phone test in light + dark mode, Normal + Extra large text, and Remove animations ON.

### Phase 2 — Home Polish & Hero Card Sheen (next)
- [ ] Fix `src/components/LastSaleBar.tsx` floating overlap over Home's second row of Fast Operations tiles (anchor cleanly above the tab bar or animate into a dedicated slot).
- [ ] Add a 350 ms diagonal `LinearGradient` sheen across the Green Money Card when a sale lands or the daily goal hits 100%, plus a quick `banderitas-strip.png` / coin celebration on 100% goal (zero new packages).
- [ ] Subtle warm `#F5F2EB` inset backdrop + scrim behind `⋯` on Home product cards (`src/app/(tabs)/index.tsx`) so mismatched photo backgrounds look tidy.

### Phase 3 — Animated Sarry on Peak Moments (needs `expo-image` approval)
- [ ] Ask Mikkei before installing `expo-image` (`npx expo install expo-image`, needs dev build).
- [ ] Wire `assets/sarry-animations/256/*.webp` into `src/components/Mascot.tsx` for peak moments only (Welcome, Lock screen `key`, Empty Utang `worried`, Quiet day `sleep`, Backup `box`). Keep selling screens static.

### Phase 4 — Utang Suki Avatars & Reusable Stamps
- [ ] Replace plain initials circles on `src/app/(tabs)/customers.tsx` with warm pastel rings + optional Suki illustrated avatar picker (8–10 cartoons) and a small status badge.
- [ ] Reuse `<Stamp label="BAYAD" tone="purple" />` on `src/components/BayadReceipt.tsx` when an utang is fully paid.

### Phase 5 — High-Value Sari-Sari Store Features
- [ ] **Puhunan vs. Tubo "Safe to Spend" card** on `src/app/(tabs)/today.tsx` and `DayClosedShutter`: "Keep ₱X for restock · Safe to spend ₱Y".
- [ ] **Palit-Bote (bottle deposit)** optional toggle on drink products + "Owes N bottles" tag in Utang.
- [ ] **Brand-free starter art** (`assets/imgs/sarry-new-items/`) wired into v1.10 [[Practice store]].
- [ ] **Store Journey Streak shelf** using `assets/stuff/sarry-milestone-poses/` + unlockable Home header trims (e.g., Fiesta Banderitas at 7 days).

## Copy-paste prompt for Claude (next session)
> Read `CLAUDE.md`, `vault/Roadmap.md`, and `vault/03 Features/Sarry Visual Polish and Life Vision.md`. Phase 1 is already built (`SpeechBubble`, `SarryGreeting`, `ReceiptEdge`, `Stamp`, `ReceiptModal`). Please help me test Phase 1 or start Phase 2 (Home `LastSaleBar` overlap fix + Money Card sheen + product photo framing), keeping every rule in `design/DESIGN.md` and `npx tsc --noEmit` clean.
