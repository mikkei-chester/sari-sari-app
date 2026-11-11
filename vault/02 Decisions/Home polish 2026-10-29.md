---
date: 2026-10-29
status: done
---
# Home polish 2026-10-29

## Question
Mikkei: make Home look app-store quality and make selling as fast as possible, without removing anything (keep the green look, logo, photos, long-press on cards; light + dark, Extra large text, hundreds of products, no heavy libraries).

## Audit (what was wrong)
1. After a sale the "Last sale · UNDO" bar appeared in the scrolling header and pushed every card down ~44 px → the next quick tap could hit the wrong product.
2. Search and chips scroll away; deep in the list you scroll all the way back up.
3. The products start far below the fold (greeting, search, money card, 2 tile rows, staples first).
4. Product photos are tiny (36 px in the corner).
5. Every chip tap replayed the cards' fade-in (~0.6 s): filtering felt slow.
6. Sarry's greeting takes ~100 px at the top of the selling screen.
7. Tile subtitles are 10 px: hard to read, and they add height.
8. Extra large text squeezes 3 columns.
9. Chips were 30 px tall (tap rule: 48).
10. No feedback on the tapped card itself (the toast is far from the thumb).

## Options
- Leave as is.
- Polish in 5 small steps (nothing removed), a screenshot after each.

## Decision
Polish (Mikkei, 2026-10-29: "go ahead", incl. the moves below).
- **Step 1 (built):** last-sale bar → a pill docked above the tab bar (bottom 34 = clears the raised Scan button), with UNDO (still asks first) and × (hides it until the next sale); hidden while typing a search. UNDO is **blue** now: orange on white was ~3:1 contrast. Cards fade in only the first time Home shows products. Chips 36 px + hitSlop up/down.
- **Step 2 (built):** once the chip row scrolls away, a card-colored bar appears under the header with a round search button + the same chips. Search button = scroll to the top + focus the real search box (a second text box in the bar would vanish while typing: typing hides the dashboard, the list gets short, the bar goes away with the keyboard). A chip in the bar jumps back to where the list starts. Also gives the fixed header a clean edge (Mikkei's screenshot: tiles were cut off sharply under it).
- **Step 3 (built):** photo-first product card (photo / category icon fills the card width, 4:3; ⋯ on its corner), the name takes only the lines it needs and price + stock sit at the bottom (`marginTop: "auto"`), so no empty line under short names (Mikkei: "why is there so much whitespace?"). 2 columns when `font(100) >= 115` (Large / Extra large or a big phone font). A green ✓ flashes on the picture right on the tap (not sold-out cards).
- **Step 4 (built):** compact top. Sarry greeting: greeting + line in one text (max 2 lines; a tapped tip shows whole), bubble min height font(36) + 40, Sarry base 56 growing to the bubble (~76; she was 88, and 72 was once "easy to miss" → check on the phone). Home tiles: name only (`compact`; the More sheet and screen readers keep the small line). Money card: padding 16 → 14 and smaller gaps (same content). Roughly 70 px less before the products.
- **Step 5 (built):** a sort chip, first in the chip row (so also in the sticky bar): A–Z ⇄ Best sellers (pieces sold in the last 30 days, from the existing `getSalesByProduct`; ties and never-sold stay A–Z). Default A–Z, remembered in the `home_sort` setting. The ranking is only read when Home comes into view or on pull-to-refresh, never after a sale, so cards don't swap places under the finger while serving (positions are muscle memory). Grey fill + icon, no count: it sorts, it doesn't filter.

- **Step 6 (after the step 4 screenshot: still no product on the first screen):** "Finish setting up Sarry" = one slim line + a 4 px bar, no second Sarry (she greets just above). Home tiles (`compact`) put the icon BESIDE the name (32 px icon, name up to 2 lines, ~52 px rows instead of ~85; the count bubble moves to the tile's outer corner); the More sheet keeps the tall tiles with subtitles (long names wouldn't fit beside an icon). Mikkei: "go ahead, if I don't like it I might revert it" → code is its own commit (see the dev log) so `git revert` undoes just this.

- **Step 7 (after the step 6 screenshot: "Inventory" only just above the tab bar):** money card's two boxed mini cards → one slim line of two halves ("Total sales today / ₱249 · 39 items sold │ Utang balance › / ₱0 · Nobody owes"), same numbers, ~40 px less; no "FAST OPERATIONS" heading (~30 px); no "Total: N items" (the All (N) chip says it). Own commit, revertable. Also fixed: [[Sarry's tip covers the Report]]; shorter Snap test text in More.

## Why
Selling is the 80 % job: the products must come sooner and never move under the finger (error prevention, Fitts). Photos are found faster than names (recognition over recall). Moves were approved first ([[Keep all fast operations on Home]]).

Links: [[Compact product cards - 3 per row]] · [[Calmer Home tiles and Catalogue cards]] · [[Design References]]
