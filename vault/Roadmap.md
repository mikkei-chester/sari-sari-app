---
updated: 2026-11-13
last_commit: Expiry dates step 7 (expiry line + scroll wheel sheet) (2026-11-12), branch feature/1.9
---
# Roadmap & Checkpoint

> **Read this first every session.** It says where the project is, what the code looks like, and
> what's next. Only open other notes when the current step needs them.
> **Update it after every finished step** (tick the box, move the ▶ marker, fix the code map).

## Where we are
**Version:** 1.8.0 / versionCode 12 (2026-11-08). Play Protect blocked the last APK, so the GCash notification helper is switched off for now ([[Play Protect blocks APK with notification listener]]); next: build a new APK and check it installs. Branch `feature/1.8`. Last shipped: 1.5.0.
**2026-11-09: 1.8.0 APK built, Snap model works on it (bug fixed); Play Protect blocked the first build, a second one was made (install result not noted yet). Audits by 4 agents (security, speed, size, utang) and the safe fixes built (transaction queue, indexes, recovery-code throttle, allowBackup off, backup privacy, error log scrub, Home loads less) plus streak badges simplified to 5: see [[2026-11-09]]. NOT tested on the phone yet. Batch B built too (date filters use the index via `src/dateBounds.ts`, wallet balances in 4 queries, automatic backup photo limit). Recents cover built too (`expo-screen-capture`, Security switch, needs the new build). Next: phone test, then one new APK. Ask first before dropping 32-bit (armeabi-v7a).**
**2026-11-02: Mikkei's test feedback (6 points), all built, Add Item in 3 steps too (with a draft; restock has a draft too): Loose tag fix, Snap count, page slides + background saving (`src/pendingSave.ts`), streak week row, calmer product screen. NONE tested on the phone yet. See [[iOS principles, not the iOS look]].**
**Also 2026-11-02: the audit's top 5 data-safety fixes are built ([[Sarry Audit 2026-11-02]]): utang-safe Last sale Undo, `parsePeso`, honest backups + separate Start fresh copy, unfinished basket comes back (`src/openBasket.ts`), restock toast; then credit instead of −₱ after a void, all-or-nothing Choose products, languages "coming soon". NOT tested on the phone yet. Left: audit risks 8, 10, 11.**
**2026-11-03: simpler first run (2-step Welcome with Simple mode choice, empty Home with buttons, short first tour): [[First run - do first, read less]]. NOT tested on the phone yet. Next: the test pass on a new APK.**
**2026-11-03 later: home screen widget built (needs a new build); store answers in [[Store answers 2026-11-03]]; GCash / load services step 1 built ([[GCash and load services]]); next: step 2 wallet balances.**
**Before 1.8.0 ships, see [[Review 1.8.0]] (must-do left: test pass on a new APK, open bugs, version bump; GCash step 3 done 2026-11-04).**
**2026-11-04: shakes instead of popups, amount chips, hold + / −, rolling stock, Undo time bar, Scan = sell / Find, 71 phrases into en.ts. NOT tested on the phone yet.**
**2026-11-04 later: Motion lab (Sarry Dev only): 10 tab bar variants + 11 loaders to pick from, see [[Motion lab - own effects with Sarry's motion rules]]. Picks made 2026-11-05 and the lab removed (see below). /feedback, /inputs, /controls were never built.**
**2026-11-04/05: the motion system, all in [[Motion System]] (levels, screen map, what was cut): animated tab bar (`SarryTabBar`, color-sweep + page shift), scan lock-on / sold ✓ / −1 and Undo played backwards, receipt + Bayad celebrations, Day closed = the metal shutter (sound, jolt, DAY badge, TAMA stamp, tip for tomorrow), Learn Sarry, dark mode fixes, product screen tiles, shopping list by the case. Committed in 5 parts, NONE tested on the phone yet: test with the "How to test" list in [[Motion System]].**
**2026-11-05 later: Motion lab picks applied: color-sweep tab bar kept, shimmer on Snap "Looking...", Hourglass on Backup shrink photos + Speed test, Speed test layout redone, lab deleted. NOT tested on the phone yet.**
**2026-11-05 later: every popup's Close / Cancel / Done now hides at once (`QuickModal`, `useQuickClose`). NOT tested on the phone yet. If still slow, next option: stop using `Modal`, draw the popup inside the screen.**
**2026-11-06: GCash & load wallets redone ([[2026-11-06]]): a balance per SIM provider (Globe, Smart, DITO; unset ones hidden behind "+ Add a load SIM"), Sarry list rows with own cartoon icons (no company logos), the whole screen scrolls, Load chips in the sheet only for set SIMs. NOT tested on the phone yet. See [[Load balance per SIM provider]], [[Wallet look - Sarry list rows and own icons, not company logos]]. Other uncommitted work from earlier sessions was left out of the commit (website art, motion cleanup, Close-button work; the `ProductPicker.tsx` type error is gone, tsc clean 2026-11-06).**
**2026-11-06 later: restock picker made quieter, no chip removed ([[Restock picker - quieter, keep every chip]]); then a pcs/box switch under the count, shorter "Last: 2 box" chip, a Clear link. NOT tested on the phone yet. **Planned, not built (own session, after the test pass): [[Restock mode in See all]]** ([[Restock mode lives in See all, not Home]]).**
**2026-11-06 later: Expenses screen revamped (total card, quick chips, rows by day), see [[Expenses screen - total card and quick chips]]. NOT tested on the phone yet.**
**2026-11-06 later: Insights cleanup (clearer "buy N for a week" rows, thin charts hidden, category nudge), see [[2026-11-06]]. NOT tested on the phone yet. Round 2 same day: Running out first, forecast gray until 7 days of sales, words moved to `en.ts`. Report polish + Insights list button knows what's already on the list (see [[2026-11-06]]). Round 3: "List" button on Running out rows, chevrons, Slow movers hidden until a week of sales. NOT tested on the phone yet.**
**2026-11-06 later: Lock & PIN revamped, see [[Lock and PIN - everyday action up front]]. NOT tested on the phone yet.**
**2026-11-06 later: Settings regrouped (step 1), see [[Settings - regrouped by purpose]]. Step 2 done too: Snap + Not an item on their own screen (`/snap-settings`). NOT tested on the phone yet.**
**2026-11-06 later: Utang list + customer screens polished (buttons, quiet chips, 12-hour times, less repeated text), see [[2026-11-06]]. NOT tested on the phone yet.**
**2026-11-06 later: Closing History rows open a popup showing what made up the expected cash, see [[2026-11-06]]. NOT tested on the phone yet. Period chips added too. Left on this page: note on a short day, mark explained, CSV.**
**2026-11-06 later: Look tiles in Settings (cartoon + word, [[Look chips - cartoon plus word]]), Snap row cartoon, shopping list trip budget ([[Shopping List]]). NOT tested on the phone yet. "No price yet" line is tappable now. Shopping list ideas left: ask price paid when ticking, "already stocked" hint, group by place.**
**2026-11-06 later: Home money card calmer: one "Wallets ₱920 ›" row + low dot instead of every wallet, see [[Home money card - one wallets row, not every wallet]]. NOT tested on the phone yet.** Then: more e-wallets (GoTyme, ShopeePay, Coins.ph, GrabPay) behind "+ Add a wallet", same note; then own-named wallets ("Other wallet", `wallets.name` migration, new column: do a full reload). NOT tested on the phone yet.
**2026-11-06 later: Home cleanup (new shortcut set, setup checklist moved to More, empty chips hidden, dots sized from the layout), see [[2026-11-06]]. NOT tested on the phone yet.**
**2026-11-07: Shopping list "set prices later" built (Save and next / Skip, [[Shopping List]]). NOT tested on the phone yet. BUILT step 1 the same day (NOT tested on the phone): [[Price later for products]] (Add Item "Price later", price 0 = none, selling asks the price first; chain comes second), decision [[Price later - 0 means no price yet]].**
**2026-11-10: bug sweep: causes found and fixed in code for Add Product "Couldn't save" (widget shared the app's database connection) and the blank widget (React Compiler; `"use no memo"`); Snap fix reviewed and holds. NOT tested on the phone. Next: commit, then [[Phone test pass - next APK]] (item 0 first), then one new APK.** See [[2026-11-10]].
**2026-11-11: Snap passes reviewed and fixed: time-based hands-free (no double-sell), Undo learns on the live camera, habit bonus only orders, tunable margins, photo data checks, in-memory photo library, photo trust + Snap test Photo check. NOT tested on the phone. See [[Snap passes - time, raw scores, photo trust]].**
**2026-11-12: 1.8.0 APK build started (versionCode 13). 1.9.0 started on branch `feature/1.9`: [[Monthly report]] built (all 6 steps), NOT tested on the phone. Set prices chain built too ([[Price later for products]] step 2, Catalogue), NOT tested. `feature/1.8` merged into `main`, tag `v1.8.0` (push at /wrap). Next in 1.9.0: [[Expiry dates]], then [[Price change history]].**
**2026-11-12 later: [[Expiry dates]] all 4 steps built (date with a product-screen restock; "Next to expire" line; the bell's "expiring soon" alert; Pull out expired → `pull_outs`), NOT tested on the phone. Next: phone test of Expiry dates (the feature note's Done when), then [[Price change history]].**
**2026-11-12 evening: Expiry phone test started; after Mikkei's first try, step 5 (a product screen's Restock = that product only, date card under it) and step 6 (Add Item asks the starting stock's expiry), step 7 (the date = one line → sheet with a scroll wheel) built, NOT tested. Next: finish the [[Expiry dates]] phone test (Done when, steps 1-6), then [[Price change history]] (spec first).**
**Remind Mikkei: limited tester group, then the APK on the website, after the test pass and build:** [[APK download for limited testers]].
**▶ Current conversation: Expiry dates phone test (1.9.0)**: [[Expiry dates]] Done when, steps 1-7, then [[Price change history]] (spec first). The older 1.7.0 test pass row is still open in [[Release 1.7.0]] → see [[Conversations]] (one end goal per conversation, start with `/next <name>`).
**Not tested on the phone yet:** today's fixes from [[UX audit 2026-10-31]] (only the camera side columns were seen on the phone), most of the Snap work since step 2, the Home / scan-screen polish, restock + pack features.
**Pushed to GitHub:** `feature/1.8`, pushed 2026-11-07 at /wrap. Rotate the Stitch API key (pasted in a chat 2026-10-30). `sarry_pics/` is git-ignored (QR, store data): never commit it.
Open bugs: **[[no protocol assets_models_snapembedder]] (Snap in real builds, needs a new build to confirm)**, [[The screen (tabs) was removed natively]] (needs the steps), dev-only: [[Cannot connect to Expo CLI]], [[ngrok tunnel took too long to connect]], [[Can't perform a React state update on a component that hasn't mounted yet]].
**Website: paused for now.** Screens and a tappable demo added 2026-10-31, more changes later. Committed and pushed. The six originals with real brand logos in `assets/imgs/sarry-cartoon-assets/products/` are git-ignored: never commit or publish them. See [[Website look - dark hero, light page]].
The old long version of this part: [[Roadmap history]].

## Code map
Moved to [[Code Map]] (2026-11-05): read its **Index** at the start of a session; open a file's Details row only when the task touches it.

## Patterns we follow (keep new code the same)
- **SQL only in `src/db.ts`.** Screens call its functions. Get the database with `useSQLiteContext()`.
- **Save, then reload:** write to the database, then call `loadProducts()`. The database is the source of truth; screens don't edit state arrays by hand.
- **Reload with `useFocusEffect(useCallback(...))`** so a screen is fresh when you come back to it.
- **Load a screen in one go:** read everything with `Promise.all`, THEN call the `set...()`s together (one redraw, nothing pops in); a `loaded` flag keeps the screen empty until then ([[Promise.all and batching]]).
- **Two or more changes that belong together** → `db.withTransactionAsync`.
- **Form checks:** `trim()` text, `parseInt`/`parseFloat` + `isNaN`, `Alert.alert` and `return` on the first problem.
- **Errors:** `try/catch` around every database call; `Alert` on button actions, `console.log` on loads.
- **Words from the translation file:** `const { t } = useTranslation()` + `t("group.key", { blank: value })`; add new words to `src/i18n/en.ts`. Never glue sentences together in code.
- **Styles from the theme:** `const styles = useStyles(makeStyles)` + `function makeStyles({ colors, font }: Theme) { return StyleSheet.create({...}) }` below the component; every `fontSize` is `font(n)`. Inline colors: `const { colors } = useTheme()`.
- New screen = new file in `src/app/` + a `<Stack.Screen name=... options={{ title }} />` in `_layout.tsx`. A new TAB = file in `src/app/(tabs)/` + a `<Tabs.Screen>` in `(tabs)/_layout.tsx`.

## Things to remember
- Timestamps are saved in **UTC** (`CURRENT_TIMESTAMP`). Use `datetime(col, 'localtime')` for daily totals.
- `npx tsc --noEmit` shows errors in the leftover `example/` folder. Ignore them (git ignores the folder too). Filter with `| grep -v "^example/"`.
- No linter set up. Don't run `npx expo lint` (it installs ESLint by itself).
- **Changing a table that already exists on the phone:** add a migration in `setUpDatabase` (check `PRAGMA table_info`, then `ALTER TABLE`). Then do a full reload (shake → Reload)
- Installed libraries: `expo-sqlite`, `expo-sharing`, `expo-camera`, `expo-file-system`, `expo-document-picker`, `expo-image-picker`, `@expo/vector-icons`, `expo-build-properties`, (v9) `i18next`, `react-i18next`, `expo-localization`, `expo-local-authentication`, `expo-secure-store`, `expo-crypto`, `@expo-google-fonts/plus-jakarta-sans`, `@expo-google-fonts/inter`, `expo-linear-gradient`, `react-native-qrcode-svg`, `expo-dev-client`, `react-native-fast-tflite`, `react-native-nitro-modules`, `jpeg-js`, `react-native-vision-camera`, `react-native-nitro-image`, `react-native-vision-camera-worklets`, `react-native-vision-camera-resizer`, `expo-screen-capture` (hide in recents, needs a new build), `react-native-vision-camera-barcode-scanner` (Snap + live camera: need Sarry Dev)
- `npx tsc` says a new route like `"/scan"` isn't allowed → the route list in `.expo/types` is made by the running dev server. Start the server and check again
- Don't put `alignItems: "center"` on a box whose child should fill it (the camera went 0 px wide) → [[Camera is a black box but still scans]]
- Stop the Expo server before installing libraries (Windows file locks → `EPERM`).
- "Cannot connect to Expo CLI" keeps coming back, often after Take photo → [[Cannot connect to Expo CLI]] (open). Workaround: `r` in the terminal

## Steps
The finished v1-v9 step lists are in [[Roadmap history]]. What's next is the ▶ line in Where we are and [[Conversations]].
