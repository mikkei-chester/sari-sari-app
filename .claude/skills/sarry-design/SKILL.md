---
name: sarry-design
description: Use for any design work on Sarry (the sari-sari store app) - reviewing, polishing, adding or animating a screen or component. Knows Sarry's look, tokens, components, users and the lessons from past design decisions. Overrides general mobile design advice for this project.
---

# Sarry design

Sarry is a POS + inventory app for a real sari-sari store. Users: Mikkei and their parents (18–50), **one shared phone**, often one hand, bright light, busy counter. **When looks and speed at the counter conflict, the counter wins.**

The **website** (`website/`) also uses the Impeccable and Emil Kowalski skills (`website/.claude/skills/`). For the app's screens this skill wins: read their checklists when asked, skip what conflicts (Material 3 components, Dynamic Color, tablet layouts), and never run Impeccable's program on the app. See [[Impeccable and Emil as read-only checklists for the app]].

## Golden rules (never break)
1. **Evolve, never redesign.** The current look (Direction A "Clean & light", Stitch v2) is the baseline.
2. **Real users come first:** what Mikkei's parents and helpers say after using Sarry in the store (`vault/Future Roadmap.md` → Feedback from real use) beats everything. Then Mikkei's references and screenshots, then this skill and DESIGN.md, then outside references (Stitch, other apps, Figma kits). When feedback comes in, update DESIGN.md.
3. **Never remove a feature, info, tile or shortcut without asking.** Lesson: removing the Home fast-op tiles (QR, Counter Mode, Transactions...) had to be undone ([[Keep all fast operations on Home]] in `vault/02 Decisions/`). Hiding = removing.
4. **One screen or change at a time.** Describe visual changes first (ASCII mockup if helpful) and wait for OK.
5. **Selling stays 1 tap:** tap a product card = sell 1; scan = sell 1. Nothing decorative may slow this down.

## Before any design work (read, in this order)
0. **`design/DESIGN.md`**: the design system (colors, type, spacing, elevation, icons, components, motion, words, do's and don'ts). Keep it in sync with the code: a design change that changes a token or component updates DESIGN.md in the same commit.
1. `vault/06 Reference/Design Brief.md` (users, text sizes, tapping, motion, words)
2. `vault/06 Reference/Design References.md` (what Mikkei liked; Stitch mockups in `design/stitch/`)
3. `vault/02 Decisions/` notes on look: Look - Direction A, Home - Compact POS and Stitch fonts, Stitch sizes..., Compact product cards - 3 per row, Cards without borders, Keep all fast operations on Home, Sukli look - chips row
4. The screen's code. `src/theme.ts` + `src/useTheme.tsx` for tokens.

## Modes (pick from the request; default = review)
- **review <screen>**: critique only, no code. Table: problem · fix · impact (high/med/low), max 10 rows, highest first. Ask for a phone screenshot if you haven't seen it.
- **polish <screen>**: small fixes that keep layout and style. List them, wait for OK, then build.
- **new <screen/feature>**: 2 short directions that fit the existing app (ASCII previews), recommend one, wait for the pick (AskUserQuestion with previews works well).
- **motion <screen>**: review or add animation (motion rules below).

## Sarry's look (use these, don't invent new ones)
- **Colors:** only `colors.*` from `useTheme()` (light + dark sets in `src/theme.ts`). Green = selling / money in / main; blue = normal actions; red = low stock, short, remove; purple = utang; orange = cash drawer / closing; yellow = warm accent. Soft tints: `greenBg`, `blueBg`, `redBg`, `purpleBg`, `yellowBg`, `greyBg`. `colors.white` = text ON colored buttons (stays white in dark). No hex codes in screens.
- **Dark mode:** dark grey (`#161918` background, `#262A28` cards), never pure black. Cards stand out by being lighter, not by shadow.
- **Fonts:** `fonts.body` (Inter) for text, `fonts.bodySemibold` for product/customer names, `fonts.label` (Plus Jakarta Sans 600) for buttons/chips/section titles, `fonts.title` / `fonts.money` (700) only for screen titles and peso amounts. Bold = money and titles only.
- **Text size:** EVERY `fontSize` is `font(n)` (Normal 1×, Large 1.15×, Extra large 1.3×). Max ~4 sizes per screen. Stitch sizes are compact: 11–15 for most text, money 14–32.
- **Radius:** `radius.small` 8, `radius.medium` 12, `radius.large` 18; pills = 999.
- **Depth:** `...cardShadow` and **no border** on cards, tiles, rows ([[Cards without borders]]). Borders only on things you type in or choose: inputs, search bars, unselected chips.
- **Hero:** each screen has one: the green `Gradient` money card (Home), the total (Counter Mode, receipt), the balance card (customer). Peso amounts via `Money` (bold, `countUp` for live totals, `smallCents`, `hidden` for 👁).
- **Icons:** a cartoon (`SarryIcon`) names a thing, on a white disc on filled buttons; a mark (`Icon`) does a generic action in the button's text color; − / + are rounded squares, grey less, green more ([[Icon rule - cartoon names a thing, mark does an action]]). Products without a photo show their category icon (`src/categoryIcon.ts`) on a tinted tile, never initials. Scan = `barcode-reader`, not a QR icon.
- **Spacing:** 4 · 6 · 8 · 10 · 12 · 14 · 16 · 24 (screens pad 14–16; gaps 6–10).

## Building blocks (reuse before writing new UI)
`Button` (size big/normal/small, outline, `icon` Ionicons or `mIcon` Material) · `Card` · `Input` · `Badge` · `ListRow` · `Sheet` (bottom sheet for quick tasks) · `Header` · `EmptyState` (icon + title + what to do; every empty list) · `Toast` (top, success/error, optional `action` like UNDO / RESTOCK) · `PressableScale` (press shrink 0.97) · `Gradient` (green/purple hero) · `Money` · `ProgressBar` · `ReceiptModal` · `ChangeCalculator` · `ProductPicker` (`mode="restock"`, `preselect`). Style with `const styles = useStyles(makeStyles)` and `function makeStyles({ colors, font }: Theme)`.

## Convenience rules (from real use)
- Main action of a screen: ≤ 2 taps, in the bottom half (thumb zone). One filled button; the rest outline/smaller.
- Tap targets ≥ 48 px to TAP (small-looking things get `hitSlop`), ≥ 8 px apart.
- Progressive disclosure: extra options in the ⋯ sheet or a "More" sheet, never deleted.
- Every gesture has a visible button too (long-press on a card ⇄ the ⋯ button).
- Reversible actions: **undo, not "are you sure?"** (Sold toast UNDO). Confirm only destructive ones (void, delete, restore), and those use `askPin` when a PIN is set.
- Feedback within ~100 ms: press shrink, haptic (`scanOk` / `scanError` / `saleDone` in `src/feedback.ts`), or a toast.
- Offer the next step after a task ("Where to next?", RESTOCK on sold-out, Go to the list).
- **Simple mode** (`simpleMode` from `useTheme()`): money/report things (tubo, puhunan, expenses, Report, transactions) must hide when it's on. Selling, stock, utang and the money card stay.
- Counter Mode is locked to one screen: never link out of it; say where things are instead.

## Accessibility (must pass)
- Works at **Extra large**: containers holding text use `minHeight`, not `height`; long money uses `numberOfLines={1}` + `adjustsFontSizeToFit` (never wraps mid-number).
- Every text style has a color (`colors.text` / `textSoft` / `textMuted`, or one given where it's used), or dark mode shows black text.
- Contrast ≥ 4.5:1 in light AND dark. Never color alone: pair with text or an icon ("3 left" in red, not just a red dot).
- Icon-only buttons: `accessibilityLabel` + `accessibilityRole`. Prefer a text label.
- All words via i18n keys in `src/i18n/en.ts` (store words stay: utang, puhunan, tubo, bayad, sukli). Counts get a `_one` key ("1 item").
- Reduce motion: Reanimated animations skip themselves (default `ReduceMotion.System`; don't override it with `Never`). Anything animated by hand (timers, `requestAnimationFrame`) must check `useReducedMotion()` and show the end state at once (see `Money`).

## Motion (Reanimated only, already installed)
- 150–250 ms for feedback, up to 300 ms for sheets; ease-out in. No springs. Things people see many times a day stay quick. Popups and ✓ use `popIn`, list rows use `listFade` (`src/motion.ts`).
- Animate `transform` and `opacity` only. `entering` animations go on a wrapper `Animated.View`, never on the pressable that shrinks (they fight over `transform`).
- Sarry's hops: quick (~240 ms, no spring/wobble); no looping idle animations on her (Mikkei found both "weird" / "prolonged").
- **No emojis in app text** (Mikkei dislikes them): poses, bubble shapes and cartoon icons carry feeling. ✓ / ☑ / ☐ / ₱ are fine.
- Delight only at peaks: sale done (✓ pop + haptic), goal reached. Lists: fade in only the first screen (≤ 12 items), nothing while scrolling.
- Don't name an inline style field `value` (Reanimated false warning).

## Performance
- Long lists: `FlatList` + a `memo` row component with stable callbacks (`useCallback` + `useRef`), `initialNumToRender` / `windowSize`; change one item instead of reloading all ([[VirtualizedList large list slow to update]]). Test with ~500 products.
- Search over many items: `useDeferredValue`.
- **No new library without asking**, and say what it costs in APK size (it was 188 MB once). No Skia, NativeWind or gluestack. rnui.dev / gluestack docs are read-only references.

## Process
1. Read (above) → 2. propose (mode rules) → 3. wait for OK → 4. build in small steps, `npx tsc --noEmit` clean → 5. ask Mikkei for a phone screenshot (light + dark, normal + Extra large when it matters) and critique it → 6. record:
   - every design choice → `vault/02 Decisions/` (Question, Options, Decision, Why)
   - every link / screenshot Mikkei sends → `vault/06 Reference/Design References.md` (date, what they liked)
   - commit says "NOT tested on the phone yet" until Mikkei confirms.

## Done checklist
- [ ] Main action obvious, ≤ 2 taps; selling still 1 tap
- [ ] Nothing removed or hidden without approval (Simple mode excepted)
- [ ] Nothing under the tab bar / raised Scan button (`tabBarClearance`), notch or Android buttons (safe area)
- [ ] Extra large text: nothing cut off
- [ ] Dark mode: no black text, no pure black backgrounds
- [ ] Icon-only buttons labelled; words in `en.ts` with plurals
- [ ] Every action gives feedback
- [ ] Simple mode respected
- [ ] Decision note written; screenshot asked for
