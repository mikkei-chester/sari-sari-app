---
status: doing
version: after 1.5.0
parked: 2026-10-24 (picked up again the same day)
---
# Sarry's own look: icons, bubbles with feelings, more poses

**PARKED on 2026-10-24** by Mikkei: ship 1.5.0 first, pick this up after. Everything needed to restart is on this page.

## What it does (one sentence)
Gives Sarry a look nobody else has: her own icon set, speech bubbles whose shape shows her feeling, and poses for more features.

## Why
Mikkei: "we want to have our own style". Today the app mixes two stock icon sets, and Sarry talks in one plain bubble.

## Decided so far
- Icons: **our own set**. Manus's round 1 came back EMPTY (a blank sheet, no SVG files; kept in `design/icons/`), so Mikkei said "your call" → **Claude draws them in code**: `src/icons/sarryIcons.ts` (20 icons, one style written at the top of the file). Preview on the style picker page. → [[Own icon style made with Manus]]
- Bubbles: **drawn in code**, 5 feelings: Talk (greeting, tips) · Think (cloud + dots: Insights, Report) · Excited (spiky burst: first sale, goal, utang fully paid) · Worried (wobbly: overdue, sold out, red popups) · Whisper (dashed: Price check, no search results). Hand-drawn outline, white inside.
- Sarry's looping pose animations: **removed** (Mikkei: "weird"). Tap hop + welcome bounce stay.
- The current bubble (`src/components/SpeechBubble.tsx`, white + outline + tail) is the stand-in until then.

## Where things are
- Comparison page (icons A/B/C + the 5 bubble shapes with Sarry): `design/sarry-style-picker.html` (open in a browser) · online: claude.ai/artifact/Y7CLcfNZhyyVbt8xyjL7j2
- Cutting a pose sheet into app files: `design/scripts/cut-pose-sheet.py` (usage at the top of the file)
- Poses made so far: `assets/mascot/`, sheets in `design/mascot/`

## Progress 2026-10-24 (feature/1.6)
- [x] `react-native-svg` 15.15.4 installed (`npx expo install`)
- [x] **Cartoon icons** (20): `src/icons/cartoonIcons.ts` + `src/components/SarryIcon.tsx`; on the **tab bar** (grey when not chosen) and the **Home tiles**. Sheet: `design/icons/cartoon-icons-sheet.png` (re-draw: `node --experimental-strip-types design/scripts/render-cartoon-icons.mjs`). ⚠ not tested
- [x] **Bubbles with feelings** in `SpeechBubble` (`kind`: talk · think · excited · worried · whisper), drawn around the words. Home greeting: excited = goal reached, worried = old utang, think = sales; Report + Insights = think; Price check = whisper. Mock: `design/bubbles-with-feelings.png`. ⚠ not tested
- [x] More screen: 6 new icons (history, insights, archive, qr, counter, essentials) + tools and settings rows use cartoon icons ⚠ not tested
- [x] Settings rows (via `ListRow` cartoon twins: 7 new icons) + Utang remind button ⚠ not tested
- [x] 2026-10-25: setup guide, Alerts, welcome tips, Shopping list links, Receipts, Past trips, Transactions (camera + calendar icons added) ⚠ not tested
- [ ] Still on old icons: icons inside buttons (kept on purpose: white symbols on colored buttons), customer screen, Report section icons, product screen, forms

## Steps (when we pick it up)
1. [ ] Mikkei stops the dev server → install `react-native-svg` (`npx expo install react-native-svg`; works in Expo Go)
2. [x] The 20 main icons: drawn by Claude in `src/icons/sarryIcons.ts` (Manus failed). ⚠ Mikkei reviews them on the style picker page
3. [ ] The other ~35 icons, drawn by Claude in the same file and style (from the list still on Material/Ionicons)
4. [ ] `SarryIcon` component (SVG text via `SvgXml`, `color` → currentColor), then screen by screen off MaterialIcons + Ionicons
5. [ ] Bubbles with feelings in code (`react-native-svg` paths that grow with the text; dark mode)
6. [x] 8 more poses from Manus (`design/mascot/sarry-poses-3-sheet.png`) → in `Mascot`, placed: scanning (Scan to sell), cash (Expenses, Transactions empty), listahan (Utang empty), restocking (restock picker), shopping (Shopping list, Past trips empty), receipt (Receipts empty), backup (Backup), locking (lock screen). ⚠ not tested
7. [ ] Phone test, light + dark, Small and Extra large text

## Prompt: Manus, icons round 1 (FAILED: blank sheet; kept for the record)
````
Deliverable: "Sarry" app icon set, round 1 — 20 icons as separate SVG files, in ONE custom style that matches the attached mascot (a cheerful Filipino sari-sari store tindera, flat cartoon).

The style (identical for every icon — this is the most important rule):
- 24×24 viewBox; artwork stays inside 2–22
- Outline drawing, ONE stroke width of 2 px, round caps and round joins, no fills
- Friendly and soft like the mascot: generous rounded corners, slightly chunky proportions, simple shapes; one small playful detail per icon is welcome (a peso sign, a little sparkle), but never clutter
- Readable at 20 px on a cheap phone
- Single color only: stroke="currentColor" (the app recolors them); no other colors, no gradients, no text

The 20 icons (file name — what it shows):
home — small sari-sari store front with an awning
utang — open notebook (listahan) with a peso sign
scan — barcode inside a scanning frame
report — bar chart going up
more — three short lines
add-product — box with a plus
restock — box with an up arrow
low-stock — box with a small warning mark
expenses — wallet with a peso coin
receipts — long paper receipt with a zigzag bottom
shopping-list — woven market bag (bayong)
remind — chat bubble with three dots
alerts — bell
search — magnifying glass
settings — gear
backup — cloud with an up arrow
pin-lock — padlock
price-check — price tag with a peso sign
close-day — moon over a small store
sell — cart with a plus

For the 5 tab icons (home, utang, scan, report, more) ALSO make a "-filled" version (same drawing, solid shapes) for the chosen tab, e.g. home-filled.svg.

Output:
- 25 .svg files with clean code: plain paths, no embedded images, no unapplied transforms, no hidden layers, no width/height attributes (only the viewBox)
- One preview sheet PNG: all icons in a grid on white, each labeled, plus a second row showing 6 of them at 20 px

Before delivering: put all icons side by side and redo any that looks heavier, lighter, bigger or "from another set" than the rest. Check every file uses only stroke="currentColor", stroke-width 2, round caps and joins.
````

## Prompt: Manus, 8 more poses (attach the poses in assets/mascot/)
````
Deliverable: 8 more poses of my app mascot "Sarry", as separate image files.

Character reference: the attached images are Sarry's official poses (a friendly Filipino sari-sari store tindera, flat cartoon style, green apron with a yellow tag). Every new pose MUST match them exactly: same face, hair, apron, outfit colors, proportions and line weight. Do not redesign her.

The 8 poses (each tied to an app feature):
1. scanning: holding a handheld barcode scanner toward the viewer, focused smile
2. cash: fanning a few peso bills in one hand, cheerful
3. listahan: writing in a small notebook with a pencil, the notebook open toward her
4. restocking: carrying a cardboard box in both arms, slightly leaning back
5. shopping: holding a woven market bag (bayong) on one arm, walking
6. receipt: handing a long paper receipt forward with both hands
7. backup: hugging a smartphone to her chest, relieved smile
8. locking: holding up a small golden key, winking

Output requirements:
- 8 separate PNG files, 1024×1024 px, TRANSPARENT background, named sarry-scanning.png, sarry-cash.png, sarry-listahan.png, sarry-restocking.png, sarry-shopping.png, sarry-receipt.png, sarry-backup.png, sarry-locking.png
- Full body, centered, the same scale in all 8, about a 6% empty margin on every side
- No scenery, ground shadow, text, labels or watermark
- Props use her outfit's palette plus one warm accent color
- Each pose reads clearly at 80×80 px on a phone
- Also deliver one preview sheet (4×2 grid on white)

Before delivering: compare each pose with the reference and redo any where her face, hair or outfit differs. Tell me if any file could not be made with a truly transparent background.
````
Poses → where they'd go: scanning (Scan to sell, Counter Mode), cash (Close the day, money card, Bayad), listahan (Utang, + Utang), restocking (Restock, Add product), shopping (Shopping list), receipt (Receipts, after a sale), backup (Backup), locking (PIN, app lock, Security).

## Links
[[Version 1.7 plan]] · [[Own icon style made with Manus]] · [[Mascot - Sarry the Tindera]] · [[Future Roadmap]]
