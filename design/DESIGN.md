# Sarry Design System (DESIGN.md)

The single source of truth for how Sarry looks and feels. It matches the code (`src/theme.ts`, `src/useTheme.tsx`, `src/components/`). If the code and this file disagree, fix one of them the same day.
For how design work is DONE (review / polish / new, process, checklist), see `.claude/skills/sarry-design/SKILL.md`.

**What decides the design, in order:** 1. what the real users (Mikkei's parents, helpers) say after using it in the store → 2. Mikkei's screenshots and references → 3. this file → 4. outside references (Stitch mockups, other apps, UI kits). Feedback is collected in `vault/Future Roadmap.md` → "Feedback from real use", and this file is updated when it changes something.

---

## 1. Overview

**Sarry** is an offline point-of-sale and inventory app for a Philippine sari-sari store (Expo / React Native, Android first).

- **Users:** the owner (Mikkei) and their parents, ages 18–50. **One shared phone** at a busy counter, often used with one hand, sometimes in bright light, sometimes with reading glasses.
- **Personality:** clean, warm, trustworthy, quick. Like a good e-wallet (GCash / Maya) crossed with a tidy store notebook. Never flashy, never childish.
- **Priority:** speed at the counter beats decoration. Selling is **1 tap** (tap a product card, or scan).
- **Look name:** Direction A "Clean & light" (Google Stitch v2 mockups in `design/stitch/v2/`).

## 2. Color

Every color comes from the theme (`useTheme().colors`); screens never write hex codes. Two sets with the same names: light and dark.

### Semantic roles
| Role | Token | Light | Dark | Used for |
|---|---|---|---|---|
| Brand / selling / money in | `green` | `#1B7F4B` | `#2FA067` | Sell buttons, prices, money card, success |
| Normal action | `blue` | `#1E6FD9` | `#478DF2` | Open, save, restock, links |
| Danger / low stock | `red` | `#D93636` | `#E55B5B` | Low / out of stock, short, remove |
| Expenses | `darkRed` | `#C0392B` | `#E2675A` | Money going out |
| Utang (credit) | `purple` | `#7B3FB8` | `#A86CE4` | Everything utang |
| Cash drawer | `orange` | `#E8710A` | `#F39243` | Drawer, closing the day (not small text on white: ~3:1) |
| Warm accent | `yellow` | `#F6B93B` | `#F8C863` | Highlights, daily goal bar |

### Soft tints (icon tiles, badges, chips)
| Token | Light | Dark |
|---|---|---|
| `greenBg` | `#E8F5EE` | `#1D3A2B` |
| `blueBg` | `#EBF3FD` | `#1D2E45` |
| `redBg` | `#FDEBEB` | `#432526` |
| `purpleBg` | `#F3EAFD` | `#33284A` |
| `yellowBg` | `#FEF8EC` | `#3D3320` |
| `greyBg` | `#EEF0EF` | `#2C302E` |

### Neutrals
| Token | Light | Dark | Used for |
|---|---|---|---|
| `background` | `#F8F5EF` (warm, not white) | `#161918` (dark grey, never black; darker since 2026-11-05 so cards stand out) | Screen |
| `card` | `#FFFFFF` | `#262A28` | Cards, sheets |
| `text` | `#191C1B` | `#F0F4F1` | Main text |
| `textSoft` | `#5E6360` | `#C3CCC7` | Secondary text |
| `textMuted` | `#7D8380` | `#9EA5A1` | Hints, labels, captions |
| `border` | `#E8E5DD` | `#343A37` | Inputs, search bars, unselected chips only |
| `divider` | `#ECE9E2` | `#363B39` | Lines between rows |
| `disabled` | `#B9C0BC` | `#5A615D` | Disabled buttons |
| `white` | `#FFFFFF` | `#FFFFFF` | Text / icons ON colored fills |

### The store (first-time setup only)
| Token | Light | Dark | Used for |
|---|---|---|---|
| `storeGreen` | `#1B7F4B` | `#1B7F4B` | Awning, main button, scan block (white words: 5:1 in both modes) |
| `storeCream` | `#FFFAF0` | `#CFC8B8` | The awning's light stripes |
| `storeWall` | `#FBDC93` | `#4A3A1C` | Yellow wall and blocks |

Plus `wood`, `woodLight`, `woodDark` for the shelves, and `glowTop` for the mint block. Blocks: radius 24, words left, a picture standing on a plank at the right.

### Gradients (hero only)
- Green hero: `gradGreenFrom` → `gradGreenTo` (light `#23995A` → `#0F5C35`, dark `#2FA067` → `#145A37`), top-left to bottom-right.
- Purple hero (utang): `#9356D6` → `#5B2696` (dark `#A86CE4` → `#5E2F94`).

### Rules
- Color means something. Status colors (red / green on stock) only where it IS status; product tiles are colored by **category**, not by name.
- Never color alone: "3 left" in red text, not just a red dot.
- Contrast ≥ 4.5:1 for text in light AND dark.

## 3. Typography

Fonts are loaded in `src/app/_layout.tsx`. Pick a `fontFamily` from `fonts`, never `fontWeight` (each weight is its own font file).

| Token | Font | Use |
|---|---|---|
| `fonts.body` | Inter 400 | Normal text |
| `fonts.bodyMedium` | Inter 500 | Small emphasis |
| `fonts.bodySemibold` | Inter 600 | Product and customer names |
| `fonts.label` | Plus Jakarta Sans 600 | Buttons, chips, section titles, badges |
| `fonts.title` | Plus Jakarta Sans 700 | Screen titles |
| `fonts.money` | Plus Jakarta Sans 700 | Peso amounts |

**Bold = money and titles only.**

### Sizes (before scaling)
| Use | Size |
|---|---|
| Hero money (money card, receipt total) | 30–38 |
| Screen title | 18–24 |
| Card money / list price | 14–17 |
| Body, names | 13–16 |
| Labels, chips, buttons | 12–15 |
| Captions, badges, tile subtitles | 10–12 |
| Section caps ("FAST OPERATIONS") | 12, letter-spaced |

- Every size goes through `font(n)`: the text-size setting (Small 0.9×, Normal 1×, Large 1.15×, Extra large 1.3×) × an auto-fit for narrow screens (under 400 dp → 0.95, under 360 dp → 0.9) × the phone's own font size, **capped at 1.6× together**.
- About 4 sizes per screen at most.
- Money: `formatPeso()` → `₱1,250.50`. The `Money` component can show smaller cents (`smallCents`), count up (`countUp`) and hide (`hidden` → `₱ ••••`). Long money never wraps: `numberOfLines={1}` + `adjustsFontSizeToFit`.

## 4. Layout and spacing

- **Spacing scale:** 4 · 6 · 8 · 10 · 12 · 14 · 16 · 24 · 32. Screens pad 14–16, gaps 6–10 between cards.
- **Radius:** `radius.small` 8 · `radius.medium` 12 · `radius.large` 18 · pills 999. Icon tiles 12–16.
- **Grids:** Home products 3 per row (`maxWidth 32%`; **2 per row at Large / Extra large text**). Home product card = photo first (4:3, card-wide, ⋯ in a small card-colored circle on its corner), name (only the lines it needs), price + stock pushed to the bottom; a ✓ flashes on the picture when tapped to sell. Home fast-op tiles 3 per row (`32%`), Catalogue 2 per row. Widths in %, never fixed.
- **Safe areas:** content clears the status bar, Android's bottom buttons, and the raised Scan button (`tabBarClearance` 64 at the end of tab lists).
- **Thumb zone:** the main action of a screen sits in the bottom half.
- **Portrait only.** Heights that can crowd short phones scale with the screen (`useWindowDimensions`): Scan to sell camera ≤ 36% of the height, Counter Mode camera ≤ 26%.

## 5. Elevation

- Cards, tiles and rows: **soft shadow, no border** (`cardShadow`: `boxShadow` "0px 1px 4px", `#191C1B` at 12%). Not `elevation`: its shadow doesn't fade with the card ([[Empty grey boxes while a screen opens]]).
- Borders only on things you type in or choose: inputs, search bars, unselected chips.
- Dark mode: shadows barely show; cards stand out because `card` is lighter than `background`.
- Sheets and modals: a dimmed backdrop (`rgba(0,0,0,0.45)`), sheet slides up from the bottom.

## 6. Iconography and imagery

- **Selling streak badges** (`StreakBadge`) are the painted `sarry-*.png` squares, three on the first row and two centered below, up to 96 px. Not earned = the same painting in grey with a small lock lower left (`sarry-locked-*.webp`). Only the next one says how many more days, in green; the rest say "days". A streak milestone celebration shows the new badge at 112 px in place of Sarry. The plate center is 82% down on green paintings and 81% on gold ones. White digits on earned green, dark brown on gold and grey. Keep day labels and the earned state accessible.

- **Icons: every icon is in Sarry's v2 flat-layered style (2026-12-10; originally 2026-10-29).** Two kinds: full-color **flat-layered icons** (`SarryIcon`, `src/icons/cartoonIcons.ts`, 61 icons) for things, and one-color **Sarry marks** (`Icon`, `src/icons/sarryMarks.ts`, 93 Material keys / 80 unique glyphs) for small actions and signs. Both use a **24 × 24 grid** (`2 px` padding, `20 × 20` live area), generous rounded corners, and **zero dark outlines** — depth comes from 2–3 layered flat tones + crisp white/negative-space cutouts. Reference sheets live in `design/references/icons/`; the Figma master sheet is **"Sarry — Icon Assets"** (`Icon Assets` page, Light & Dark variable-bound). `Icon` keeps the Material names (`MIconName`) so screens don't change; a name without a drawing falls back to Material, so add a drawing when using a new name. In a soft tinted rounded square (icon tile, 36–48 px) or alone at 16–24 px.
- **Same thing = same icon, everywhere (2026-10-29, Mikkei: "the Utang in Home should be the same in Scan to Sell and Counter Mode").** A thing that has a Home tile uses that tile's cartoon (`SarryIcon`) on every button about it (`Button cartoon="…"`; on a filled button it sits on a small white disc). Where a cartoon doesn't fit, use the tile's Material twin:

  | Thing | Cartoon | Material twin |
  |---|---|---|
  | Utang | `utang` | `menu-book` |
  | Scan / scan again | `scan` | `barcode-reader` |
  | Sell 1 / +1 again | `sell` | `shopping-cart` |
  | Add product | `add-product` | `add-circle` |
  | Pick from the list / choose products | `catalogue` | `photo-library` |
  | Receipt / Done (gives the receipt) | `receipts` | `receipt` |
  | Expenses | `expenses` | `receipt-long` |
  | Restock | `restock` | `inventory-2` |
  | Price check | `price-check` | `price-check` |
  | Counter Mode | `counter` | `point-of-sale` |
  | QR / Show QR | `qr` | `qr-code-2` |
  | PIN / lock / Exit Counter Mode | `pin-lock` | `lock` |
  | Close the day | `close-day` | |
  | Backup | `backup` | `cloud-upload` |
  | Snap / photo | `camera` | `photo-camera` |

  | Shopping list | `shopping-list` (bayong) | |
  | Low stock / Add low stock | `low-stock` | |
  | Count the shelf / Done shopping | `checklist` | `fact-check` |
  | Remind / send a message | `remind` | `chat` |
  | Error log / Speed test | `bug` / `speed` | |

  **The split (2026-10-29, [[Cartoon for things, Material for actions]]):** an icon that stands for a *thing* in the store (a feature, a product, a place in the app) is its cartoon: in tiles, rows, cards and buttons. An icon that is a plain *action or control* is a one-color Sarry mark (`Icon`): Undo `undo`, Share `share`, Delete `delete`, Save / OK `check` / `check-circle`, Add `add`, Edit `edit`, Next customer `done-all`, Search `search` (inside a search bar), Close `close`, ＋ / −, chevrons, ⋯, eye, flashlight, camera switch, Make a label `label`. Small 12–16 px marks inside a line of text (the barcode beside a code, the phone beside a number, a promise date that turns red) are also marks, because their color carries meaning. Ionicons are gone from screens (only `Button`'s old `icon` prop still accepts them; `EmptyState`'s `icon` only picks Sarry's pose).
- **Scan** = `barcode-reader` (never a QR icon). The GCash / Maya QR feature = `qr-code-2`.
- **Flat-layered icons (`SarryIcon`, `src/icons/cartoonIcons.ts`):** zero dark outlines; 2–3 tone geometric color-blocking from `ICON_COLORS` (`on`, `off`, `onDark`, `offDark` — green `#1B7F4B` / deep `#0F5C35` / mint `#C6E7D3`, yellow `#F6B93B`, white cutouts, plus semantic orange `#E8710A`, red `#D93636`, purple `#7B3FB8`, blue `#1E6FD9` where meaning requires it). Bottom-right status badges (`+`, `!`, `–` on `add-product`, `low-stock`, `archive`, `expired`) sit at `(18, 18)` (`r = 4`, white cutout halo `r = 5`). Used for tabs, Home tiles, setup guide, first-time setup, Alerts, the Home bell (grey `off` when there are no alerts), Scan (search-bar pill + the raised Scan button; `scan` = barcode label in a green frame with a red scan line), and small icons on light/dark cards. On a green fill (the raised Scan button) the icon sits on a `card`-colored disc so its green body still shows.
- **Monochrome marks (`Icon`, `src/icons/sarryMarks.ts`):** single color `{C}` passed by the screen, with zero thick outlines — pure linear controls (chevrons, `+`, `×`, `✓`, arrows, undo) use `2.2 px` rounded strokes, while filled object/badge marks use a flat `fill-opacity="0.24"` backing layer + 100% solid `{C}` primary glyphs so they stay crisp on light cards, dark cards, and colored buttons alike.
- **Products:** the photo (square, `cover`), or the **category icon** on a soft tile (`src/categoryIcon.ts`, cartoon icons since 2026-10-27: Drinks = green bottle, Snacks = chip bag, Noodles = noodle bowl, Canned = red can, Rice = rice bowl, Condiments = sauce bottle, Coffee & milk = mug, Household = spray bottle, Personal care = soap + bubbles, Loose items = paper bag, none = the bayong). Never initials.
- **Wallets (2026-11-06):** GCash, Maya, Globe, Smart and DITO each have their own cartoon (`wallet-gcash`, `wallet-maya`, `load-globe`, `load-smart`, `load-dito`: coin, wallet with a bill, globe, SIM card, tower) in a soft tinted circle via `WalletBadge` (blue = GCash, green = Maya, purple = Globe, yellow = Smart, red = DITO). Our own drawings, never the companies' logos. The cartoon palette has a blue token `B` (added for GCash). Wallet rows are `ListRow`s in a `Card` (`leading` = the badge): only the exceptions stand out (Low = orange amount, Not set = grey text); no per-wallet tinted cards, no gauge.
- **Mascot:** Sarry the Tindera (`Mascot` component, `assets/mascot/`, poses hello · happy · thinking · sleeping · celebrate · head). On the first-time setup she stands behind her counter, with brand-free products (`assets/products/`) on the shelf. Only at moments: empty lists (`EmptyState`), welcome, lock / PIN, fully paid, goal reached. Never on selling screens.
- **Logo:** `Logo` component = a hanging green price tag with a yellow ₱ + "Sarry" in a rounded bold font (pictures `assets/images/sarry-logo-light.png` / `-dark.png`, picked by mode; made with ChatGPT, files in `design/logo/`). The app **icon** is Sarry's face (`design/app-icon/`). Splash: the white logo on green.

## 7. Components

All in `src/components/`. Styles via `useStyles(makeStyles)` with `makeStyles({ colors, font }: Theme)`.

| Component | What it is | Key rules |
|---|---|---|
| `Button` | Filled / outline, sizes big (50) · normal (42) · small (34), colors green / blue / red / purple / orange / grey (grey outline: words in `textSoft`, darker than the border, so it never looks disabled), `cartoon` (Sarry's, for things with a Home tile) or `mIcon` (Material); old `icon` (Ionicons) unused | One filled button per screen; the rest outline or small. `minHeight`, grows with text |
| `PressableScale` | Anything pressable that shrinks to 0.97 while pressed | Default `hitSlop` 6. Entering animations go on a wrapper, not on it |
| `Card` | White / dark-grey rounded box with `cardShadow` | No border |
| `Input` | Label above, optional ₱ prefix, error line below | `minHeight` 48, border |
| `Badge` | Small pill: green / blue / red / purple / orange / grey tones | "12 left", "out", "loose" |
| `ListRow` | Icon circle + title + subtitle + › or a right value | For settings-like lists |
| `Sheet` | Bottom sheet with a handle, title and Close | For quick tasks (quantity, Bayad, details) |
| `AddChoiceSheet` | "Add an item": 3 `ListRow`s with a cartoon each (`scan`, `type-item`, `essentials`) | Adding many: "Save and add next" filled above "Save and done" outline |
| `Header` | Section title | — |
| `Button` press effects (2026-11-03) | Android ripple from the finger (`PressableScale` `ripple`, foreground): see-through white on filled, the button color at ~20% on outline; buttons are always clipped (`overflow: hidden`) so it keeps the corners. `done` + `doneTitle`: the success morph (✓ + "Saved", ZoomIn 150 ms) for ~0.45 s after a save. ListRow: faint green ripple | Only on clipped / square shapes: not on product cards or tiles (unclipped rounded corners, the count bubble sticks out) |
| `SlidingSegment` / `CheckDraw` (2026-11-03) | `SlidingSegment`: equal choices on a track, the "on" pill slides (200 ms, ease-out) to the tapped one; thumb / text colors and radius given by the screen (Report: green pill; GCash & load: white pill on grey). `CheckDraw`: a circled ✓ whose line draws itself in 300 ms (Button `done`). PIN keys: borderless round ripple | Segmented choices; success moments only |
| `Hop` / `Chevron` / `StepBar` / `Input shake` (2026-11-03) | `Hop`: a number grows to 1.1 and back (90 + 130 ms, no bounce) when its value changes (customer totals). `Chevron`: ⌄ turns 180° in 200 ms (Show details, Comes in cases). `StepBar`: step bars fill from the left (250 ms). `Input` `shake`: the box shakes once (200 ms) with `error` under it, instead of a popup for a wrong amount | Changing numbers; open / close; steps; wrong amounts |
| Wrong input (2026-11-04) | No popup. The box shakes once (`Input` `shake`, or the `Shake` wrapper for plain TextInputs), gets a red border, and the reason shows under it in red (`Input` `error`, or a `badText` line); typing clears it. In Add Product (pages) Save jumps to the page with the wrong box | Every typed-in box that can be wrong |
| `AmountChips` / `RepeatPressable` / `RollText` / Toast time bar (2026-11-04) | `AmountChips`: ₱ chips under an amount box, one tap fills it (the matching one turns green). `RepeatPressable`: − / + that repeat while held (after 0.4 s; 150 ms, then 60 ms). `RollText`: changed text comes down into place (160 ms), never on first show. Toast with an action: a 3 px bar shrinks (linear) over its 4.5 s | Bayad, GCash & load, Other amount; restock / choose products / product quantity; product card stock; Undo toasts |
| `EmptyState` | ONE card: Sarry (72) on the left + a bubble beside her (title in `fonts.title`, one line of what to do), optional full-width button under it in the screen's color (`actionColor`, `actionIcon`), and an optional second outlined one (`secondLabel`, `onSecond`) for a second way to start | Every empty list. Utang = purple "Add first customer". Empty Home = Scan your first item + Pick from common items |
| `Toast` | Slides from the top, success (green) / error (red), optional action (UNDO, RESTOCK) | 2.5 s, 4.5 s with an action |
| `Gradient` | Green or purple gradient | Hero cards only (money card, balance card, receipt background) |
| `Money` | Bold peso amount | See Typography |
| `ProgressBar` | Thin bar that slides to its value | Utang paid, daily goal |
| Choice tiles with a picture (2026-12-20) | Settings → Look: the tile shows the choice itself (a tiny screen, a price in that size), 1.5 border, chosen = green border, `greenBg`, bold `text` word and a tick on the corner. Not pills | Theme, text size |
| Calendar day (2026-12-20) | Red top with the weekday (light red in dark mode too, for white words), big day number, what it means under it, on `greyBg` | Sarado muna |
| Product page top (2026-12-20) | Photo 120 (or category cartoon) left; name 19, `Money` 34 with `fit`, stock pill right (`greenBg`, low = `redBg`, words in `text`). Nothing else up there except an expiry warning | Every product |
| Details card (2026-12-20) | Label left, value right, no icons; green "See ›" / "Add it ›" when it opens something | Product page, under Stock |
| Similar items (2026-12-20) | A quiet `ActionGroup` on the product page, last before Remove: "Add another flavor or size" (`add-product` cartoon) | Every product |
| `OnlineName` (2026-12-20) | One quiet line under the name box: looking, found ("check it"), none, no connection. Green words only when it can be tapped. Never a popup, except the first question | Add Product, page 2 |
| `NameIdeas` (2026-12-20) | Suggestion buttons under the name box: pills on `greenBg`, no border, `text` color (green on `greenBg` is too faint in dark), 40 px + hitSlop 4, at most 4 | Add Product, page 2 |
| `ReceiptModal` | The receipt after a basket: ✓ pop, items, total, Paid by chips, sukli / QR, Share + Done | Same in Scan to sell and Counter Mode |
| Sale slip (picture, `useShareSale`, 2026-12-25) | Share → Picture or Text. The picture: white paper with a torn bottom edge on `greenBg`, store name, items left / amounts right (long names wrap, indented), total 28 green, BAYAD stamp (UTANG purple), Salamat po!, record no., "not an official receipt". Always light colors, fixed sizes, no dark mode or text-size setting | Sales only; never call it a receipt or invoice |
| `ChangeCalculator` | "Customer gave" chips → Sukli + which bills, or Kulang | Cash only |
| `ProductPicker` | Pick products + quantities (sell / restock, `preselect`, pcs ⇄ pack) | — |

### Key screens (heroes)
- **One camera for Scan and Snap** (2026-10-28): every scanner camera (Home's Scan, Scan to sell, Counter Mode) reads barcodes by itself and has a small white **Snap** pill (camera icon + "Snap", min 36 px tall, hitSlop 10) in the bottom-left corner for items with no barcode, (the hint lives in the screen's message under the camera: "Scan a barcode, or Snap an item without one."); the aiming frame sizes itself to the camera (smaller in Counter Mode) and zoom / flash / flip stand in a column on the right (the flip, front / back camera, is on EVERY scanner and remembered app-wide: setting `scanner_facing`), so nothing sits on the frame's corners. After a Snap at the counter, the answer sits under the camera (`SnapChoices`, 2026-10-29): Snap's best guess as ONE big card ("Looks like Salt" / "Is this Salt?" when not sure; photo, name, price, a green "Tap to sell" pill), then "Not it?" + the other 2 as small outline chips + None. The live camera shows a "Put the item in the box" box (`SNAP_BOX`); Snap looks only inside it. The hint sits in ONE bottom row beside the Snap pill (so it can't fall off a short camera); zoom / flash / flip are 36 px (hitSlop 6) at 8 px from the edge, so they stay right of the box corners (2026-10-29). Sarry grows with a tall speech bubble (`useSarrySize`, up to 1.6x) (2026-10-28: the first 60 px round shutter in the middle was too big, covered the item and the hint) (Sarry Dev / real builds only). Zoom / flash / flip move to the top right when the shutter shows. The result is the shared `SnapResults` sheet (top 3: photo or category icon, name, price, one green button: Open / Sell 1 / Price / Add; "Not sure" title under 0.35; None of these). No separate Snap button anywhere else.
- **Home:** header (logo, store name, 🔔 dot) → search with Scan pill → **green money card**, folded to one row by default (Cash · Sales · Utang, eye, arrow; [[Home money card folds to one row]]); open: (today's cash, Hide, Drawer count ›, one slim line: Total sales today │ Utang balance ›) → daily goal bar → **fast operations** (5 tiles + More sheet with all 12; Home tiles: icon beside the name, no small line, ~52 px tall; the sheet keeps the tall tiles with the small line) → quick-sell staples → product grid (tap = sell 1, hold / ⋯ = quantity sheet).
- **Utang:** purple summary, list with paid bars and 💬 remind. **Customer:** purple / green balance card, Bayad · Pay online · + Utang.
- **Receipt:** green gradient screen, white card with the ✓ half above it. The card starts at the top and scrolls; Share + Done stay fixed at the bottom.
- **Counter Mode:** camera, big green total, the basket, Paid by, Next customer. The scan message is the same colored pill as Scan to sell; the basket is ONE card with lines between items (like Scan to sell), not a card per item; Pick (blue) / +1 again (green) / Undo (grey) outline, filled Material icons (2026-10-29).

**Glow (2026-10-25):** Home's top has a soft mint glow (`glowTop` → page color) and the tab bar a mint fade along its top edge (`glowTab` → card). Direction A of the gradient preview, "a bit more noticeable" ([[Soft mint glow on the top and tab bar]]). Since 2026-10-29 every screen's header has the same glow (`HeaderGlow` as `headerBackground` in both layouts); the content stays the plain page color ([[Header glow and Snap answer card]]).

## 8. Motion

The full map (levels, screen by screen, what was cut and why): `vault/06 Reference/Motion System.md`.

Reanimated only.
- Feedback 150–250 ms; sheets up to 300 ms; ease-out in. No springs. Everything using `PressableScale` presses softly: in 130 ms, out 240 ms, and the action never waits. Main buttons and tabs (`soft`) sink to 0.95, the rest to 0.97. Cards you can hold keep the quick release. Popups close at once (`useQuickClose`). Popups and the receipt ✓ use `popIn`, list rows `listFade` (`src/motion.ts`). Things seen many times a day stay quick.
- Only `transform` and `opacity`.
- **Hold** (long-press) fires after 350 ms (`HOLD_MS` in `PressableScale`); while held the item keeps shrinking slowly (0.97 → 0.92) so the hold shows it's working.
- Lists fade in the first screen only (≤ 12 items, 25–40 ms stagger), nothing while scrolling.
- Money counts up when it changes (`Money countUp`, 300 ms).
- **Tab bar (2026-11-04, `SarryTabBar`):** switching tabs = a light tick (`keyTap`), a green pill glides to the tab (320 ms, `easeOutStrong`) and lights its icon and label exactly where it passes ("color-sweep"), the icon dips and pops back with ONE small overshoot (`easeOutPop`, no wobble), and the page itself switches at once (2026-12-19; it used to shift and fade in, which showed two pages on top of each other). The only place with an overshoot; Mikkei asked for it to feel livelier.
- Delight only at peaks (sale done ✓ + haptic, goal reached).
- **Scan, sell and check motion (2026-11-04)**, all while the action happens, never making anyone wait:
  - Scan lock-on (`ScanCorners`, both cameras): a read snaps the corners to 90% and flashes green, inside the 0.3 s the scanner already waits. Train Snap: the picture Snap looked at stays in the box; right = a full green ring (thin white line outside) + a green "✓ name" tag, then (on trial) the ring becomes a line around the item's own shape, wrong or not sure = white corners + a dark "name?" tag.
  - Sold item on the resting camera (`SoldMark`): rises 10 px in 180 ms; its ✓ badge pops in and the check draws (`CheckDraw ring={false}`). A wrong code's ✕ shakes once (`Shake`). Basket rows slide in (`FadeInDown` 180 ms) and their price rolls (`RollText`).
  - Home card sale: a green "−1" pill (loose items: "+₱price") floats up 30 px and fades in 0.65 s (`FloatUp`); quick taps stack.
  - Sale done (receipt): two white rings ripple out from the ✓ (`RippleRing`, 650 ms) and the check draws itself.
  - Sale ✓ on a Home card draws itself each tap (`CheckDraw key={saleCount}`).
  - **Undo = the sale played backwards:** a grey "+1" sinks INTO the card (`FloatUp sink`), the stock rolls UP (`RollText value`: numbers roll the way they move, like an odometer), the Last sale bar's ↺ turns back once (−360°, 320 ms). Restock on Home: a green "+12" rises. Only announced from Home's own actions (`src/stockMoves.ts`), so it's never played out of sight.
  - Bayad saved: after the sheet slides up, the check draws, two purple rings ripple, "still owes" counts DOWN from the old balance (`Money from` / `delayMs`).
  - **Day closed (`DayClosedShutter`, 2026-11-04/05; look: the metal shutter (a wooden window was tried 2026-11-05 and dropped; `LOOK` still has it); padlock click, "Bukas ulit bukas", one "For tomorrow" tip from `src/tomorrowTip.ts`, quiet-day line):** the only long animation (~2.5 s, once a day, tap to skip): a roll-down shutter falls and lands (thud haptic, one 8 px bounce), a red SARADO sign drops and settles, the rows tally in every 280 ms with a tick, then Share / Done; Done rolls it back up. Short day: no celebration. Since 2026-11-05: sounds (rattle, clang, padlock click; Scan sound setting), a 3 px screen jolt + dust on landing, a yellow DAY N streak sticker on the sign, a TAMA ✓ stamp when the drawer matches.
  - Close the day: once its popup is closed, the row's orange ✓ draws and ripples (`CloseMark`), so it plays where it's seen.
  - Shopping list tick (`TickCircle`, `StrikeText`): the disc pops, the check and a line across the name draw; the list waits 0.45 s before bought rows drop to the bottom (no layout slide: it overlapped rows in a FlatList). Only a fresh tick animates.
- **Sarry's hops are quick: ~240 ms total (up 8 px in 90 ms, down in 150 ms), no spring, no wobble.** Mikkei (2026-10-24): the springy hop felt "prolonged". No looping idle animations on Sarry either (removed 2026-10-24: "weird").
- Reduce motion: every Reanimated animation skips itself when the phone's "Remove animations" is on (Reanimated's default `ReduceMotion.System`); Android does the same for screen changes and popups. Hand-made animations (like `Money`'s count-up) check `useReducedMotion()` themselves.

## 9. Feedback (haptics and sound)

`src/feedback.ts`: `scanOk()` = short beep (Settings → Scan sound) + medium buzz; `scanError()` = error buzz, no beep; `saleDone()` = success buzz. Every action answers within ~100 ms (press shrink, buzz, or toast).

## 10. Words

- All text via i18n keys (`src/i18n/en.ts`; Tagalog and Bisaya to come). Counts have a `_one` key ("1 item").
- Store words stay the same in every language: **utang, puhunan, tubo, bayad, sukli, kulang, sakto**.
- Short, friendly, plain: "Sold 1 × Coke · ₱20.00", "Everything is stocked.", "Add puhunan to see tubo".
- **No emojis** in app text, buttons, Sarry's lines or messages to customers (Mikkei, 2026-10-24: dislikes them). Sarry's poses, the bubble shapes and the cartoon icons carry the feeling instead. Plain marks that do a job are fine: ✓, ☑ / ☐ in a shared checklist, ₱.

## 11. Do's and don'ts

**Do**
- Keep selling 1 tap; offer the next step after a task (UNDO, RESTOCK, Where to next?).
- Use undo for reversible actions; confirm (and PIN) only destructive ones.
- Put extra options behind ⋯ or a More sheet.
- Hide money / report details in **Simple mode**.
- Check every change in light + dark, Normal + Extra large.

**Don't**
- Don't remove or hide a feature, tile or shortcut without asking (lesson: the fast-op tiles).
- Don't use pure black, hex codes in screens, `fontWeight`, fixed `height` on boxes with text, or initials for products.
- Don't add borders to cards, or a second hero.
- Don't add a UI library (no gluestack, NativeWind, Skia) or any dependency without asking.
- Don't link out of Counter Mode (it's locked to one screen).

- **Camera layout (2026-10-31, Mikkei picked it):** the box stays centered; Snap is round in a left column, zoom / flashlight / flip in a right column, both vertically centered; the hint sits under the box when there is room. A long label (Take it now) is a pill under the box.
- **More (2026-10-31, Mikkei picked it):** one-line rows grouped by job with neutral icon tiles, not a card grid. 2026-11-18: Settings and Lock & PIN are buttons inside the store card (found first); only Money, Products, Safety groups below; Learn + troubleshooting tools sit on one "Help & fixes" page; About Sarry + version live at the bottom of Settings.
