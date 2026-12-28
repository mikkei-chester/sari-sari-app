---
updated: 2026-11-17
---
# Design References

**Read this note before any design work.** Every link or screenshot Mikkei sends goes here, with one line on what Mikkei liked about it. Rules for every screen: [[Design Brief]].

## Reference sources (read only, never installed)
| Source | Use it for | Rule |
|---|---|---|
| [gluestack-ui components](https://gluestack.io/ui/docs/components/all-components) | Component variants, states (pressed, disabled, invalid, focused) and accessibility props | Read only; we rebuild what we need in `src/components/` ([[Own design system, no UI library]]) |
| [rnui.dev](https://www.rnui.dev/) | Motion and interaction ideas | Before using an entry, tell Mikkei which libraries it needs. No Skia unless Mikkei approves. Reanimated + gesture-handler are already installed |

## From Mikkei
| Date | Link / screenshot | What Mikkei liked |
|---|---|---|
| 2026-10-18 | GCash app (balance card, bottom bar with the big middle Scan button) | Balance card with 👁 hide, the big round Scan in the bar ([[Bottom tab bar with a Scan button like GCash]]) |
| 2026-10-18 | `reference/` pictures (references 7 and 8) | Soft background, white rounded cards, green + warm yellow, stock pills, icon grid ([[Look and feel from the reference pictures]]) |
| 2026-10-20 | `reference/` 1–8 (all, re-read) | CLEAN: light text weights, bold only on key numbers, search + scan button at the top, compact rows with tiny badges, icons in soft tinted tiles, lots of white space |
| 2026-10-20 | Screenshot of the older Sarry APK | "Much cleaner": smaller text, search + scan at the top, small "+" next to Sell |
| 2026-10-20 | rnui.dev ideas (Toast, In-app notifications, Online pulse) | For motion: a slide-in "Sold!" toast, a pulsing "ready" dot on the scanner. Libraries not listed on the site; would rebuild with Reanimated (installed). Skip the Skia effects (Blazej Kustra's) and Keyboard Controller (not in Expo Go) |
| 2026-10-20 | gluestack-ui Button / Toast docs | Button: solid / outline / link × sizes xs–xl, states pressed / disabled / focus, spinner while loading. Toast: top/bottom placement, success / error / warning / info colors, 5 s default |
| 2026-10-20 | **Google Stitch mockups** (project "Sarry Sari-Sari POS App", read with the Stitch MCP) → `design/stitch/*.png` + `home.html` | The spec for Direction A: search pill + round scan button, green money card with "● TODAY · …" and a Hide pill, big Scan to sell, 3×2 tiles = FILLED Material icons in 56px rounded squares with count bubbles, Quick sell cards, chips with counts, product rows inside ONE card (initials tiles, bold price + badge, grey round + and green Sell). Utang: purple card + overdue strip, rows with left red bar. Bayad sheet: segmented Cash/GCash/Maya, "Ibayad Lahat". Counter: dark camera with "● Ready to scan", line items with − / +, tubo hint. Receipt + GCash QR modal screens. Fonts: Plus Jakarta Sans + Inter (not installed yet). Note: the "dark" Home Stitch made is actually light |
| 2026-10-20 | **Stitch v2 (Mikkei's picks)** → `design/stitch/v2/` | **home-compact** "Compact Modern POS & Home": header with store name + initials, search with a "Scan" pill, money card with Hide + "Drawer Count ›" and two mini cards (Total sales · Utang balance), FAST OPERATIONS 4×2 tiles with a subtitle each (Fast Sell, Add Item, Utang, Low Stock, Restock, Expenses, E-Load, Summary) + count bubbles, "1-tap counter staples" cards with "+ Benta", chips with counts in brackets, product rows with − 1 + stepper and Sell. **cashier-sheet** "Quick Punch In": cart with − / + per line, total + tubo, tendered quick buttons (Sakto / ₱100 / ₱200 / ₱500 / ₱1k) and SUKLI (change) with the bills to give, Bayad Cash · GCash QR · Ilista sa Utang. **utang-updated** + **partial-payment** (Bawas Utang receipt: before / paid / remaining, % paid). **report** "Ulat Kita": Ngayon/Linggo/Buwan tabs, tubo card, peak hours bars, payment flow split, top sellers by tubo, expenses. **more** "Iba Pa": store card, tools grid, settings with switches. `uploaded-image.png` = the older Sarry Home (the one Mikkei found cleaner) |
| 2026-10-22 | Phone screenshots: Catalogue (light + dark) and Home (dark), Expo Go | Asked for a Home polish review. Seen: big initials + "Take photo" on every card in Catalogue, name-colored tiles (red Egg looks like "low"), heavy dark tints, fast-op tiles push the products below the fold, full red Low stock tile in dark. (The grey ⚙ circle over the search bar is Expo Go's dev button, not Sarry.) |
| 2026-10-23 | Mascot references: a flat white chicken with big glasses, **Tarsi** app (tarsier mascot in a green cap, green UI with a soft green top wash), Duolingo's character family, a real platypus photo, Perry the Platypus | Mascot ideas: "Sarry the Platypus" (original, NOT Perry: Disney IP) or "Sarry the Tindera" (approachable assistant). Liked: flat simple shapes, big eyes, one family style, gradient color washes at the top/bottom of screens. Also: Dad's phone → text still too big → wants a smaller text option. |
| 2026-10-23 | Onboarding references: (1) a recipes app with dark tooltip coach marks over a dimmed screen ("Navigate through the app…", dots + → button), (2) a wallet app tour ("Watch tutorials", highlighted quick-action grid with Next / OK), (3) a "Get set up for success" checklist (progress bar, steps with ✓ and ›) | Tour that points at the REAL buttons, one short tip at a time, dots + Next + Skip, ≤ 6 steps; a setup checklist with a progress bar where steps tick themselves. Plan: tour on Home (6 stops) + "Finish setting up Sarry" card. |

## Stitch design tokens (from its design.md)
- Light: canvas `#F8F5EF`, card `#FFFFFF`, border `#E8E5DD`, text `#191C1B`, secondary `#5E6360`; tints green `#E8F5EE`, purple `#F3EAFD`, yellow `#FEF8EC`, red `#FDEBEB`, blue `#EBF3FD`.
- Dark: canvas `#1B1E1D`, card `#262A28`, border `#343A37`, text `#F0F4F1`, secondary `#9EA5A1`; green `#2FA067`, purple `#A86CE4`, yellow `#F8C863`, red `#E55B5B`, blue `#478DF2`.
- Weights: 400 body, 600 labels / buttons / chips, 700 only titles + money. Cards radius 16–18 + 1px border + shadow `0 2 8 rgba(25,28,27,.04)`. Icon tiles 48–56px, radius 12–16. Touch ≥ 48px.

- 2026-10-29 · Mikkei · screenshots of Edit Product (Egg + 5 Snap photos), Counter Mode (resting ✓ + live camera), Scan to sell (Tissue, Egg) · asked to fix icon inconsistencies and spacing → [[Scan screens polish 2026-10-29]]

## Website references (2026-10-29, screenshots in `design/references/website/`, look only)
Desktop (1280) + phone (390) full-page screenshots, taken with Playwright for [[Website]]. Never copy their text, logos or pictures.
| Site | Worth borrowing |
|---|---|
| Loyverse (`loyverse-*`) | Feature rows that alternate picture / text, each with a short ✓ list and one "Explore" link; hero on a soft green block with the product beside the headline |
| Utak POS (`utak-*`) | Filipino trust row right under the hero button (BIR accredited, after-sales support, price); Taglish one-liners |
| GCash (`gcash-*`) | "Scan to download" QR next to the hero on desktop: a laptop visitor installs on the phone in one step; big-number proof tiles |
| Maya (`maya-*`) | 4 icon + one-word features in a row right after the hero; a closing "Get the app" band at the bottom |
| GrowSari (`growsari-*`) | Closest audience (sari-sari owners): the cartoon tindera is the brand, "Super Tindera" pride, store-owner testimonials. Too busy and orange-heavy to copy |
| Square POS (`square-pos-*`) | Calm: big headline, lots of white space, rows divided by thin lines with "Learn more +" |

## From Mikkei: website references (2026-10-30, `design/references/website/from-mikkei/`)
| File | What we took |
|---|---|
| `reference-1.webp` Curely (full app landing page) | Floating info cards around the hero phone, bento feature grid (tall colored card with a phone in the middle), closing download band with a QR, fuller footer with columns. Skipped: pricing, stock-photo testimonials |
| `reference-2.webp` Fluxor (sky, clouds, paper planes) | Illustrated world + grain texture → drawn sun / clouds / moon in the day story, paper grain on the store front |
| `reference-3.webp` Elara (editorial) | Slightly tilted phone overlapping cards |
| `reference-4.webp` Banky (dark fintech) | Big type, one phone at an angle. Skipped: dark purple mood, "+12K users" style made-up numbers |
Mikkei picked all four ideas + slight phone tilt; no reviews until there are real ones → [[Website references round 2]]
- 2026-10-30 · Stitch · project "Sarry App Marketing Site" (desktop + mobile from [[Stitch prompt - website]]) · took the day cards, 4 promise cards, 3 step cards, FAQ cards, 2 x 2 "easy" grid; skipped its made-up numbers and Taglish (for now) → [[Website ideas from Stitch]]

## Web research (2026-10-30, 30-minute pass, patterns only, nothing copied)
- Duolingo shape language (blog.duolingo.com/shape-language-duolingos-art-style): few bold rounded shapes, clear silhouettes, exaggeration, space around art, illustrations that tell a small story. Used for the Sarry-style sky.
- Headspace (blakecrosley.com/guides/design/headspace): warm off-white instead of pure white, color-tinted shadows, big color blocks, characters always doing something. Used: warm page color, tinted shadows, colored sections.
- App landing pages (applaunchflow.com/blog/mobile-app-landing-page-examples-2026): one primary action, screens as an ordered story, proof only if verifiable; with no reviews, use workflow demos and a clear maker identity. Used: Made behind a real counter card.
- Conversion examples (klientboost.com/cro/mobile-app-landing-page): repeat the CTA near the end, desktop QR (Cash App) once a link exists. Used: phone bottom button; QR waits for the download link.
- Round 2 (same day): budget Android + slow data (odphp.health.gov digital deserts; simonwillison.net web performance budgets): load only what shows first, test on cheap phones. Used: trimmed first load ~800 KB -> ~510 KB.
- Share previews (developers.facebook.com sharing images): 1200 x 630, og:image width/height tags, full https address once online. Used: images/share.jpg + og tags (scripts/make-share-image.py).
- Carousels (smashingmagazine.com carousel UX; baymard.com carousel on mobile): manual control, swipe on touch, arrow keys, labeled buttons, no autoplay. Used: swipe + arrow keys on the feature fan.
- GCash / Maya: no homepage teardown found, only app case studies (theuxda.com); takeaway is to stay with patterns people already know, so nothing new was added.
- Mikkei's SVGator Sarry moves (`assets/sarry-animations/sarry-svgator.zip`, 2026-10-30): eight small moves of her real model, now the website's only Sarry animations. Mikkei asked for less whitespace, fewer repeated patterns and better shelf products in the same message.

## 2026-10-31: phone screenshots from Mikkei
56 screenshots of nearly every screen (kept out of Git in `sarry_pics/`: they show the QR and store data). Asked for: consistent icons, faster Close, a soft press on main buttons, optimistic updates. Findings: [[UX audit 2026-10-31]] round 4.

## 2026-11-02: references 9 and 10 (`reference/new-reference-9.webp`, `-10.webp`)
Mikkei asked whether Sarry should go "iOS style" because screens feel cluttered for store owners.
- 9 (mood app): a 7-day row of round day pills over the month as a grid of filled circles; one warm sentence as the headline. Use for the streak page (dots only, no faces: [[Sarry is the only character]] rule).
- 10 (finance app): ONE big number per screen with smaller decimals, quick-amount chips (₱20 / ₱100 / Max), grouped rows in one card, a short segmented switch. Use for the product screen and selling by peso.
- Decision: iOS principles, not the iOS look. See the dev log [[2026-11-02]].

## 2026-11-03: phone screenshots from Mikkei
- Home: Fast Sell tile stuck under Low stock → [[Fast Sell tile stuck lower than its row]]. The grey gear on the money card is Expo Go's own button.
- Add Product step 3: categories should be easy to search → [[Category picker - search and wrap]].
- 2026-11-03: UI Motion Prompts (https://nameless-water-00e7.z66nry86gf.workers.dev/), Mikkei: "pick what effects would be best". Used: Check Draw, Sliding Thumb, Key Ripple → [[Button effects - ripple and success morph]].

## 2026-11-04: a motion-library prompt + free motion resources
Mikkei pasted a prompt for a home-made animation library (tab bar variants, loaders, done states, inputs, controls) and a list of free sources: Reanimated + Moti, @gorhom/animated-tabbar, react-native-curved-bottom-bar, Lottie / LottieFiles, Rive, Mobbin, Dribbble. Didn't buy the UI Motion Prompts pack. Liked: the variety of tab bar and loader ideas. Built our own in Sarry's rules → [[Motion lab - own effects with Sarry's motion rules]].

## 2026-11-06: wallet cards (GCash, Maya, Globe, Smart, DITO)
Mikkei used Manus to recreate the compact direction D of the "Sarry wallet cards" canvas (`assets/stuff/index.html`) and sent light + dark screenshots. Liked: the compact cards, a color per wallet. Disliked: the repeated "Set balance" button ("sitting menacingly"), and SIM providers that are not set showing at all. Wanted: Sarry's own design to be uniform, own icons in Sarry style, and the whole screen scrollable. Decisions: [[Wallet look - Sarry list rows and own icons, not company logos]], [[Load balance per SIM provider]].

## 2026-11-13: home screen widgets (Hevy, Screen time, a manga cover grid)
Mikkei sent the clean-pass widget page (dark) + 3 widgets from their own phone. Disliked: too much free space in Sarry's widgets (Today's gap above the buttons, Today small's empty middle). Liked: Hevy's **month calendar with the workout days marked** next to stacked stats (value big, label small under it), the Screen time widget's **circles sized by the amount**, and the cover grid that fills the card edge to edge. Wanted: a **calendar streak** widget, "creative and real nice to use". What they share: content fills the card, the data itself is the picture, a small label under a big value, almost no chrome.

## 2026-11-17: six Instagram posts + "20 motion and UX rules" (screenshots in chat, nothing installed)
Mikkei asked which of these Sarry already does. Checked against the code. Follows [[Premium motion checklist - what Sarry does and skips]].
| Post | What it says | In Sarry? |
|---|---|---|
| app.launchpad, "6 native tests" | Test on a real phone: swipe back, text box, tab, sheet, scroll, press; wrapped websites feel off | Mostly yes: native stack with slide (`_layout.tsx`), Android back closes sheets (`Sheet` `onRequestClose`), drag-down to close, 48 px taps + many `hitSlop`s. Tab bar is our own (`SarryTabBar`) on purpose. Text box = today's keyboard pass, not phone-tested. The "Guideline 4.2" part is Apple App Store only. Added as part 5 of [[Phone test 2026-11-17]] |
| ale.uiux, 8 screen transitions | Slide, fade, zoom, shared element, modal sheet, flip, circle reveal, card stack | Have: slide, fade (first visit, sheet backdrop), modal sheet, tab "shift". Skip: zoom, flip, circle reveal, card stack (showy). Shared element (Home photo → product screen) maybe later; Reanimated's support is experimental and opening a product is frequent |
| sambutlerai, design sites (24fps, Aceternity UI, Design Spells, Cosmos, Motion Index, Mobbin) | Inspiration sites to give AI "taste" | Not used. Website-only and mostly dark glowing tech looks (not Sarry's warm paper). **Mobbin** is the one useful for the app (real app screens) |
| jenna.herself ×3 (Refero Styles, Manus, UI Watermelon) | Free website tools | Sponsored (`#manuspartner`). Website-only; layout ideas at most, never the look |

**The 20 rules:** Sarry already follows slow in/out (`Easing.out(cubic)`), under-300 ms timing (sheet 250, drag 160), Doherty (`pendingSave`, Speed test), secondary action (CheckDraw, count-up, "−1"), staging (one big Scan), Fitts + hit areas (`minTap` 48, `hitSlop`), Hick (Simple mode), Miller (one Wallets row), Postel (`parsePeso`), Jakob (Android back, normal sheets). Skipped on purpose: squash and stretch, anticipation, exaggeration, follow-through, arcs (no `withSpring` anywhere in `src/`, Mikkei dislikes springy motion), 3D depth (flat look). **To check:** frequency of use (the more often an action, the less it moves): the selling path's ✓ / "−1" / Undo bar runs dozens of times a day → part 5 of [[Phone test 2026-11-17]].

## 2026-11-19: widget looks (an iOS widgets grid, a weather Widget UI kit)
Mikkei sent two images and asked whether the widgets can be "more aesthetic". **iOS widgets:** small square widgets in a tidy grid, calm type, rings and big numbers, see-through cards. **Weather Widget UI kit:** full-color gradient cards (each its own hue), big glossy icons, very big numbers, little text. Drawn on Sarry's widgets as C (bold color) and D (soft glass + goal ring): https://claude.ai/artifact/Es6JYngzyQSK4pEXSgkQ3m. Waiting for the pick. Android can't blur behind a widget, so glass = a see-through card.

## 2026-12-18: Hevy widget picker preview
Mikkei's screenshot of Hevy's "Chart and stats" widget in the Android widget picker: the preview is a filled-in example (calendar + stats), not an empty box. Sarry's preview pictures are already made (`assets/widget-previews/`); they only show after a new native build.

## 2026-12-19 · Two reels Mikkei saved (UI/UX)
- [theecommguy, 10 transitions](https://www.instagram.com/p/Dg_YniKNg2k/): toggle squash, hold to confirm, magnetic button, tab pill glide, skeleton handoff, button to progress, origin-aware menu, search expand, velocity tilt, liquid heart. For Sarry, hold to confirm (deletes, restore) and origin-aware menu fit; the springy ones do not.
- [charles.unemployed, design sites](https://www.instagram.com/p/Dg2l9ayRAdp/): arcoty.pe (fonts), screensdesign.com (app screens), iconly.design (app icons), bencho.dev (interactive components), collectui.com (UI examples), motionsites.ai, inspora.design. Sites not opened yet.


## 2026-12-19 · Four more reels Mikkei saved
Selling the app (more for the website than the app's screens):
- [arshan.adili, 9 carousels that sell your app](https://www.instagram.com/p/Dg9CeAmSagD/): step by step, before and after, mistakes list, myth vs truth, this vs that, teardown, checklist, tools I use, how we built it.
- [apbuiltit, App Store screenshots in 20 seconds](https://www.instagram.com/p/DhElteMpIJe/): one brand-colour background flowing across all screens; the app in one sentence, then main function, then most shareable feature, then what competitors lack; one sentence each, phones at angles, pieces of the screen popping out, a few decorations.
- For Sarry: one idea per screenshot, show the real app, one look across the set. Test data only, never the real store's.

Computer vision, for the Snap idea (captions read, videos not watched through):
- [chrisoh.zip, how to start learning computer vision](https://www.instagram.com/p/DhFC75EqKHi/): the links are sent to people who comment.
- [chrisoh.zip, autoresearch](https://www.instagram.com/p/DgOwWFnq19B/): a loop where AI tests changes to a model and keeps what works. It needs a score to judge by.

## 2026-12-20 · Reels in Mikkei's Instagram chat (website, UI, Claude)
Read from the thumbnails only; nothing was opened or watched.
- theecommguy, a second set of 10 transitions: dark mode wipe, number odometer, text decode, drag lift, avatar fan-out, toast stack, swipe actions, checkmark draw and more.
- bendoescareer: 5 app design rules (chunking, inline validation, progressive disclosure), 5 UI principles (law of closure, Zeigarnik effect), a list of UX and animation principles (end on a win).
- charles.unemployed: "10 UI libraries to kill AI slop", and a "designing with AI" video.
- softwarebyjoe: 10 ways to speed up your website (list not readable).
- pierredelcourr: examples of website designs.
- "5 New Claude Skills" (skill names not readable).

Then the key ones were opened and watched (same day):
- [apbuiltit, store screenshots](https://www.instagram.com/p/DhElteMpIJe/): the caption matches the 2026-12-19 note below.
- [nocode.joshua, 5 Claude skills](https://www.instagram.com/p/Dg7kVGohINU/): Antialgorithm, AI Studio by Scrolltide, Visualize, Claude Shorts, Sprite Stacking. None installed.
- [softwarebyjoe, website speed](https://www.instagram.com/p/DhH2Z0CRs-K/): see [[Website references 2026-12-20]].
- [charles.unemployed, UI libraries](https://www.instagram.com/p/DhI2acER___/): motionsites.ai, horizonx.so, libraries.dev, bencho.dev, boardui.com, beui.dev, transitions.dev, uiarc.dev, kobra.systems, evilcharts.com.

## 2026-12-28: onboarding and Transactions screenshots
- Mikkei wants the first-time setup redesigned. Seen on page 2: the scroll bar runs over the buttons, the last card is cut off, and it takes scrolling to read.
- Two ideas: `design/onboarding/side-by-side.png` (A: same 2 pages, tidied; B: one question per page). No pick yet.
- Mikkei likes B and asked for references first. Looked at (ideas only, no pictures saved or copied; Mobbin needs a paid plan):
  - [Duolingo](https://goodux.appcues.com/blog/duolingo-user-onboarding): progress bar with a back arrow, the mascot asks in a speech bubble, pictures on the answers.
  - [Headspace](https://goodux.appcues.com/blog/headspaces-mindful-onboarding-sequence): one question per page, a soft curved hill, picture cards.
  - [Card Budget and others](https://screensdesign.com/explore/screens/onboarding/): small icons floating around one main picture.
- Our version: `design/onboarding/b-improved.png` (B before and after). Left out: Duolingo's thick button edges, faces on the answer cards. Mikkei said yes (2026-12-28), with products instead of icons, animation and Add an item: built, `design/onboarding/built.png` ([[Onboarding - one question per page]]).
- 2026-12-28: of the two new looks (`design/onboarding/new-look.png`) Mikkei likes D (big color blocks), with the store feel of C mixed in: [[Onboarding look - color blocks in the store]].
- 2026-12-28 · Mikkei’s six-screen setup comparison. Keep the original art, colors and layout in both themes. Only the wording changed in [[First-time setup]].
- 2026-12-28: Mikkei doesn't quite like the style yet and made 4 new product pictures with GPT (chichirya keso, kape 3-in-1, sardinas sa kamatis, pancit canton): hand-drawn, soft paper texture, made-up packs. In `assets/products/`. The originals stay in `sarry_pics/pics/` (not in git).
- 2026-12-28: Mikkei made sabon, toyo and softdrink with GPT to match. Sabon and toyo are used on the last setup page. The softdrink looks like a vitamin jar: to redo as a slim bottle.
