---
updated: 2026-12-08
---
# Figma Design Lab (index)

The shared Figma file where Claude and Antigravity draw Sarry explorations before code. Spec and phases: [[Sarry Visual Polish and Life Vision]].

- File: https://www.figma.com/design/njpsyMySW3Rch8av14U9LD (key `njpsyMySW3Rch8av14U9LD`)
- **Who edits what:** Antigravity = Asset & Token Kit `2:3` and the "Sarry Assets" page (pictures). Claude = the screen frames, new exploration frames, and the "Sarry Icons" page. Each logs its edits in that day's dev log (append only).
- **2026-12-08 later:** Mikkei handed the "Screen Map" (every screen + main states, wireframes) to Antigravity, on its own new page. Brief: start with the flow overview, then the core flows' states, then the rest.
- **Never in Figma:** the 6 brand-logo products in `assets/imgs/sarry-cartoon-assets/products/` (kopiko, ligo-sardines, lucky-me-canton, piattos, safeguard, silver-swan). Git-ignored, never published.

## Pages and frames
| What | Node | Notes |
|---|---|---|
| Vision board (first page) | `2:2` | Kit + the 3 phone frames |
| Asset & Token Kit | `2:3` | theme.ts swatches + a few real assets |
| Home | `2:45` | Matches DESIGN.md since 2026-12-08 (search + Find, 5 tiles + All tools, card-wide photos with ⋯) |
| Sold Receipt | `2:99` | ✓ half above the card, Paid by chips, zig-zag edge, BAYAD stamp |
| Report | `2:135` | Net tubo hero, Keep (blue) vs Safe to spend, streak card |
| Sarry Icons page | `58:2` (board `58:3`) | All 61 cartoon icons, see below |
| Sarry Assets page | `9:2` (root `59:36`) | 73 pictures, one component each, named by repo path (Antigravity) |
| Screen Map page | `63:36` | Full app wireframe map: Flow Overview + 43 phone frames (`360×800` since 2026-12-08) across 9 sections (Antigravity) |
| Sarry Components page | `73:38` | Variables-bound components copied from the code (Claude, 2026-12-08), see below |

## Mirror rules (both agents, since 2026-12-08)
Why: [[Figma frames at phone size]].
1. **Phone frames are 360 × 800** (the phone in dp; screenshots are 720 × 1600). 1 Figma unit = 1 dp.
2. **Use the variables and styles, never raw values:** collection "Sarry Color" (`color/<theme.ts key>`, modes Light / Dark), "Sarry Size" (`radius/small|medium|large|full`, `space/screen|card|tile-gap|grid-gap`, `size/min-tap|tab-bar`), text styles `Sarry/<role> <size>` (Normal text size), effects `Sarry/Card shadow`, `Sarry/Bubble shadow`.
3. **Build screens from the components** on "Sarry Components" (`73:38`). Missing one? Add it there, copied from the code's `makeStyles`, with the source in its description.
4. **Screenshot underlay** (step 4, Antigravity, brief: [[Antigravity brief - Figma step 4]]): the phone screenshot goes in the frame as a locked layer "ref" at 40% opacity, scaled to 360 wide; rebuild on top, then hide "ref". A part that doesn't line up = fix the component, not the screen.
5. Not drawn yet: the phone's own status bar and nav bar (the tab bar is 64 + nav bar on the phone).

## Components (page "Sarry Components", `73:38`)
| Component | Node | Variants / properties | Source |
|---|---|---|---|
| Card | `73:39` | slot text | `Card.tsx` |
| Badge | `73:53` | Tone ×6, Text | `Badge.tsx` |
| Section Header | `73:60` | Action Yes/No, Title | `Header.tsx` |
| Button | `73:385` | Color ×6 × Style Solid/Outline × Size Big/Normal/Small; Label, Show icon, Icon (swap) | `Button.tsx` |
| Tool Tile | `74:256` | Kind Normal/Fast sell × Count No/Yes; Title, Icon | Home `tile` |
| Product Card | `74:277` | Stock Normal/Low; Name, Price, Stock text, Picture (swap) | Home `gridInner` |
| Search Bar | `74:288` | (with Find pill) | Home `searchBar` |
| List Row | `74:377` | Tone ×6; Title, Subtitle, Show subtitle, Show chevron, Icon | `ListRow.tsx` |
| Input | `74:389` | State Default/Error; Label, Value, Peso prefix | `Input.tsx` |
| Tab Bar | `75:444` | Open Home/Utang/Report/More | `SarryTabBar.tsx`, `TabItem.tsx` |
| Speech Bubble | `75:466` | Mood Talk/Excited/Worried; Title, Line, Show title | `SpeechBubble.tsx`, `SarryGreeting.tsx` |
- Gradients (green / purple buttons, Fast sell square, Scan button, tab bar glow) use raw hex: Figma can't bind gradient stops to variables.
- Unselected tab icons still use Mode=Light until the Off variants exist (to do above).

## Icons (page "Sarry Icons")
- One component set per `SarryIcon` name: **`icon/<name>`**, variants `Mode=Light` (`ICON_COLORS.on`) and `Mode=Dark` (`ICON_COLORS.onDark`), 24 × 24. Exact copies of `src/icons/cartoonIcons.ts`.
- To use one: create an instance of the `Mode=Light` (or Dark) child and `rescale(size / 24)`. The Home frame's 7 icons (Find pill + 6 tiles) are instances already.
- If an icon changes in code, update its component here, not the copies in frames.
- **To do (Claude):** add `Mode=Off` and `Mode=OffDark` variants (`ICON_COLORS.off` / `offDark`) for unselected tabs; then set the Screen Map's unselected tab icons to Off. Reminder note on the canvas: `68:388`.
- Checking for loose icon copies: count only VECTOR-only frames with no INSTANCE ancestor. Each instance has its own vector frame inside, so a plain `findAll` counts those too (false alarm on 2026-12-08).
- Common sets: phone `58:435`, restock `58:108`, low-stock `58:125`, expenses `58:181`, shopping-list `58:216`, more `58:76`, scan `58:50`, utang `58:33`, sell `58:153`, receipts `58:192`, close-day `58:203`, backup `58:279`. The full name → id list is in the layer names (`icon/<name>`).

## Pictures (page "Sarry Assets")
- 73 components (Antigravity, 2026-12-08), pure image, scaleMode FIT. Names = repo path without extension: `mascot/…` (20), `images/…` (10: logo light / dark / white, app icon parts), `cartoon-assets/{sky,stickers,store,street,products}/…` (19), `new-items/…` (8, brand-free products), `milestone-poses/…` (9), `animations/256/… (still)` (7).
- To use one: `createInstance()` on the component, then `resize(w, h)` (the picture fits inside, ratio kept).
- Used in the frames (all linked since 2026-12-08): logo `59:127`, mascot/sarry-counting `59:55`, mascot/sarry-celebrate `59:52`, sky/sun-face `59:151`, new-items/product-kape `59:214`, product-pancit `59:217`, product-sardinas `59:223`, store/banderitas-strip `59:175`.
- Other handy ones: sky/moon `59:145` (evening badge), mascot/sarry-worried `59:100`, mascot/sarry-sleeping `59:94`, street/barangay-street `59:190`, store/sachet-red / blue / yellow `59:181` / `59:178` / `59:184`.
- Kit `2:3` (Antigravity's) still uses its own pasted pictures; not swapped, so its owner decides.

## Screen Map (page "Screen Map", `63:36`)
Full app map built by Antigravity (2026-12-08) using instances from `Sarry Icons` (`58:2`, Mode=Light) and `Sarry Assets` (`9:2`), generic product names, and real copy from `src/i18n/en.ts`:
- `1. Flow Overview` (`64:36`): all tabs, routes, and primary user journeys
- `2A. Home — Key States (3)` (`65:62`): First-run empty, Normal, Simple mode
- `2B. Scan to Sell & Receipt — Key States (5)` (`65:308`): Empty basket, Basket with items, Wrong code, Receipt (Cash with sukli), Receipt (GCash/Maya QR)
- `2C. Utang & Customer — Key States (4)` (`65:442`): Utang Empty, Utang With customers, Customer Owes, Customer Fully paid
- `2D. Report & Close the Day — Key States (3)` (`65:606`): Report Quiet day, Report Normal, Close the day (`DayClosedShutter`)
- `3A. Products & Stock — Normal States (8)` (`66:253`): Product, Add Product (Step 1/3), All products, Low Stock, Shopping list, Essentials, Removed Products, Print labels
- `3B. Money & Reports — Normal States (7)` (`66:436`): Monthly report, Insights, Your streak, Closing History, Expenses, GCash & load, Sales records (+ Transactions)
- `3C. Store, Safety & Settings — Normal States (7)` (`66:578`): More, Settings, Snap settings, Backup & Restore, Lock & PIN, GCash/Maya QR, Alerts
- `3D. Onboarding, Camera & Help — Normal States (6)` (`66:726`): Welcome (Step 1/2), Find by barcode, Counter Mode, Help & fixes, Learn Sarry, App Lock (PIN pad)
