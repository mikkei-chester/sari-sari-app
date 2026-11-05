---
updated: 2026-11-05
last_commit: motion work in 5 commits + vault (2026-11-05), branch feature/1.8
---
# Roadmap & Checkpoint

> **Read this first every session.** It says where the project is, what the code looks like, and
> what's next. Only open other notes when the current step needs them.
> **Update it after every finished step** (tick the box, move the ▶ marker, fix the code map).

## Where we are
**Version:** 1.7.0 / versionCode 11. A new preview APK was started 2026-11-01 for testing, not a release yet. Branch `feature/1.8` (the name only; it ships as 1.7.0). Last shipped: 1.5.0.
**2026-11-02: Mikkei's test feedback (6 points), all built, Add Item in 3 steps too (with a draft; restock has a draft too): Loose tag fix, Snap count, page slides + background saving (`src/pendingSave.ts`), streak week row, calmer product screen. NONE tested on the phone yet. See [[iOS principles, not the iOS look]].**
**Also 2026-11-02: the audit's top 5 data-safety fixes are built ([[Sarry Audit 2026-11-02]]): utang-safe Last sale Undo, `parsePeso`, honest backups + separate Start fresh copy, unfinished basket comes back (`src/openBasket.ts`), restock toast; then credit instead of −₱ after a void, all-or-nothing Choose products, languages "coming soon". NOT tested on the phone yet. Left: audit risks 8, 10, 11.**
**2026-11-03: simpler first run (2-step Welcome with Simple mode choice, empty Home with buttons, short first tour): [[First run - do first, read less]]. NOT tested on the phone yet. Next: the test pass on a new APK.**
**2026-11-03 later: home screen widget built (needs a new build); store answers in [[Store answers 2026-11-03]]; GCash / load services step 1 built ([[GCash and load services]]); next: step 2 wallet balances.**
**Before 1.8.0 ships, see [[Review 1.8.0]] (must-do left: test pass on a new APK, open bugs, version bump; GCash step 3 done 2026-11-04).**
**2026-11-04: shakes instead of popups, amount chips, hold + / −, rolling stock, Undo time bar, Scan = sell / Find, 71 phrases into en.ts. NOT tested on the phone yet.**
**2026-11-04 later: Motion lab (Sarry Dev only): 10 tab bar variants + 11 loaders to pick from, see [[Motion lab - own effects with Sarry's motion rules]]. Waiting for Mikkei's picks; then /feedback, /inputs, /controls. NOT tested on the phone yet.**
**2026-11-04/05: the motion system, all in [[Motion System]] (levels, screen map, what was cut): animated tab bar (`SarryTabBar`, color-sweep + page shift), scan lock-on / sold ✓ / −1 and Undo played backwards, receipt + Bayad celebrations, Day closed = the metal shutter (sound, jolt, DAY badge, TAMA stamp, tip for tomorrow), Learn Sarry, dark mode fixes, product screen tiles, shopping list by the case. Committed in 5 parts, NONE tested on the phone yet: test with the "How to test" list in [[Motion System]].**
**Remind Mikkei: limited tester group, then the APK on the website, after the test pass and build:** [[APK download for limited testers]].
**▶ Current conversation: Test pass 1.7.0**, with four new boxes in [[Release 1.7.0]] (Audit fixes 1 and 2, Small moments, From the screenshots) → see [[Conversations]] (one end goal per conversation, start with `/next <name>`).
**Not tested on the phone yet:** today's fixes from [[UX audit 2026-10-31]] (only the camera side columns were seen on the phone), most of the Snap work since step 2, the Home / scan-screen polish, restock + pack features.
**Pushed to GitHub:** `feature/1.8`, up to date (2026-11-01). Rotate the Stitch API key (pasted in a chat 2026-10-30). `sarry_pics/` is git-ignored (QR, store data): never commit it.
Open bugs: **[[no protocol assets_models_snapembedder]] (Snap in real builds, needs a new build to confirm)**, [[The screen (tabs) was removed natively]] (needs the steps), dev-only: [[Cannot connect to Expo CLI]], [[ngrok tunnel took too long to connect]], [[Can't perform a React state update on a component that hasn't mounted yet]].
**Website: paused for now.** Screens and a tappable demo added 2026-10-31, more changes later. Committed and pushed. The six originals with real brand logos in `assets/imgs/sarry-cartoon-assets/products/` are git-ignored: never commit or publish them. See [[Website look - dark hero, light page]].
The old long version of this part: [[Roadmap history]].

## Code map (what exists right now)
| File | What's in it |
|---|---|
| `src/db.ts` | All SQL. Types `Product`, `NewProduct` (both have `barcode: string | null`, `trackStock: boolean`, `photo: string | null` = file name, `cost: number | null`, `category: string | null`, `otherNames: string | null` (v14); `Product` also `favorite: boolean`). `DEFAULT_CATEGORIES`, `getUsedCategories`, `setFavorite`. `PRODUCT_COLUMNS` = the column list every product query uses. Functions: `setUpDatabase` (tables + migrations; no sample products since 2026-10-27), `getAllProducts`, `getProductById` (null if missing), `getProductByBarcode` (removed ones too), `getActiveProductByBarcode` (not removed), `checkBarcodeIsFree(db, barcode, ownId)` (throws if another product has it), `getLowStockProducts`, `addProduct`, `updateProduct` (name, price, alert level — never stock), `archiveProduct`, `getArchivedProducts`, `unarchiveProduct`, `sell(db, product, quantity)` (transaction: stock − qty, refuses if not enough, + `sales` row with price_each/cost_each; optional `amount` for loose items; returns the new sale id or null), `restock(db, id, qty, newCost?)` (transaction: stock + qty + `restocks` row, optional new cost), `countStock` (transaction: saves expected/counted in `stock_counts`, sets stock, returns the difference), `getLastCount` (local time; type `LastCount`), `getRecentSale` (newest sale in the last 5 min, JOIN for the name; type `RecentSale`), `undoSale` (transaction: stock back + DELETE the sale). **v2 utang (bottom of the file):** types `Customer`, `CustomerWithBalance`; `getCustomersWithBalance` (balance via subqueries + `COALESCE`, `ROUND`), `addCustomer` (throws on duplicate name), `getCustomerById`, `getUtangHistory` (utang + payments via `UNION ALL`, newest first, local time; type `HistoryItem` with `kind: "utang" | "payment"`, + `method`, `reference` for payments), `getCustomersWithBalance` also gives `unpaidSince` (v9), `getSalesForExport` (local time, product name), `getProductsForExport` (incl. removed; `ProductRow & { archived }`), `getDailySummary` (derived table: UNION ALL inside FROM, GROUP BY day), `addUtangEntry(…, fromSale)`, `addPayment`, `deleteHistoryItem(db, kind, id)`. **v4 close the day:** `saveDrawerCount` (returns difference), `getTodayDrawerCount`, `getLastStartingChange`, `getClosingHistory` (newest per day: `id IN (SELECT MAX(id) … GROUP BY day)`); type `DrawerCount`. **v3 reports:** `getSalesTotals(db, days)` (pesos, items, sales, payments received, putOnUtang, cashExpected, profit, pesosWithoutCost, expenses, expensesFromDrawer, netProfit; local dates, `periodStart` → `'-6 days'`), `getSalesByProduct(db, days)` (GROUP BY product, best first); types `SalesTotals`, `ProductSales`. Helper `rowToProduct` (snake_case → camelCase). `setUpDatabase` also runs migrations (adds `archived`, `track_stock`, `utang_entries.from_sale`, `photo`, `cost` + `sales.cost_each`, `category` + `favorite`, `sales.method` + `utang_payments.method/reference` if missing). v8: type `PaymentMethod`, `PAYMENT_METHODS`, `setSalesMethod`; `addPayment(db, id, amount, method = "cash", reference = null)`; `getTransactions(db, days)` (type `Transaction`). `sell` saves `cost_each`. `sell` skips stock for loose items; `undoSale` only returns stock if tracked; low stock ignores loose items. List queries use `WHERE archived = 0` |
| `src/backup.ts` | `backUpDatabase(db)`: `serializeAsync` → file in `Paths.cache` → `Sharing.shareAsync`. Backup adds a `backup_photos (name, data BLOB)` table to a temporary copy. `pickBackupFile()` (expo-document-picker), `restoreDatabase(db, uri)`: bytes → `deserializeDatabaseAsync` → check `products` table → write `backup_photos` back to the photo folder → `backupDatabaseAsync` over the app db → `DROP TABLE backup_photos` → `setUpDatabase` (migrations). v9 0a: file `sarry-backup-YYYY-MM-DD-HHMM.db`, a `backup_info` table in the copy (created_at, app_version via expo-constants, counts of products/customers/sales; dropped after restore), `settings.last_backup_at`. 0b: `hasTable`, `readBackupPreview(uri)` → `BackupPreview` (from `backup_info`, or counted for older files), safety copy `Paths.document/before-restore.db` saved inside `restoreDatabase` before replacing, `hasUndoRestore()`, `undoLastRestore(db)`; restore keeps this phone's `last_backup_at` |
| `src/app/backup.tsx` | `/backup` (More → Backup & restore): Last backup card (today / yesterday / N days ago, red after 7 or never) + big Back up now; Restore (PIN, preview in the warning, Back up first); Undo last restore (PIN, only if a safety copy exists); Export to spreadsheet (3-button popup). Helpers `formatDateTime`, `daysAgoOf`, `describePreview` |
| `src/photos.ts` | `takeProductPhoto()` (expo-image-picker camera, square, quality 0.5 → copy into `Paths.document/product-photos/<Date.now()>.jpg`, returns the file name), `photoUri(fileName)` for `<Image>`, `readPhotoBytes`, `savePhotoBytes` (for backups; backups also carry the QR pictures), `pickImageFromGallery(prefix)`, `deletePhotoFile` (ProductForm drops unsaved retakes; edit screen deletes the replaced saved photo after Save) |
| `src/speedLog.ts` + `src/app/speed-test.tsx` | `logSpeed(kind, ms)` (in memory, newest 200; kinds home / more / report / insights / homeSale / snapTap), `getSpeedSummary`, `clearSpeedLog`. `/speed-test` (More → For troubleshooting): times per kind; Sarry Dev: `addTestProducts` / `removeTestProducts` (db.ts, `TEST_PRODUCT_MARK`) |
| `src/export.ts` | `exportProductsCsv` (incl. removed, stock value, TOTAL row), `exportSalesCsv` (Date + Time columns), `exportDailySummaryCsv` (one row per day + cash expected): rows → `toCsv` (`csvCell` quotes commas/quotes) → `"﻿"` BOM + text → file in `Paths.cache` → share as `text/csv`. Export popup: 3 buttons, `cancelable: true` (Android max 3 buttons) |
| `src/utang.ts` | `OLD_UTANG_DAYS` (30), `findUnpaidEntries(entriesOldestFirst, totalPaid)` (payments pay the oldest utang first), `daysOld(at)`, `daysText(days)`; type `UtangEntryLite` |
| `src/essentials.ts` | `ESSENTIALS`: common product names + categories (+ `loose`), no prices |
| `src/pendingSave.ts` | `saveInBackground(save)` (Add / Edit go back at once, the save runs after), `waitForSaves()` (Home, product, Scan, Catalogue, Shopping list, Essentials, sell await it before loading); a failed save shows `sarryError` |
| `src/openBasket.ts` | `useOpenBasket(db, key, items, restore)`: keeps the basket's sale ids in `settings` (`open_basket_sell` / `_counter`); on open, `getUnfinishedSales` (no receipt yet) come back. `theme.ts` `parsePeso` reads typed money ("1,000", "12,50"). `backup.ts` `markBackupSaved`, `undoStartFresh`, `hasUndoStartFresh` (`before-start-fresh.db`) |
| `index.ts` + `src/widget/` | App entry: `expo-router/entry` + the widget task (only if `TurboModuleRegistry.get("AndroidWidget")`). `widgetData.ts` (`getWidgetData`, `WIDGET_NAME` "SarryToday"), `SarryWidget.tsx` (`renderSarryWidget`, light + dark), `taskHandler.tsx` (opens the db itself), `widget.ts` (`widgetAvailable`, `updateSarryWidget`); `components/WidgetRefresh.tsx` refreshes on leaving the app. Plugin config in app.json |
| `src/services.ts` + `components/ServiceSheet.tsx` | GCash / Maya / load: `feeFor` (per ₱500), `moneyMoves`, settings `service_fee_per500` / `load_markup`; quick sheet opened from Home's "GCash & load" op (`openServicesRef`). db: `services` table, `addService`, `deleteService`; `SalesTotals.serviceFees / serviceCount / serviceDrawer` (in `cashExpected` and `netProfit`) |
| `src/components/motion/` | Motion lab pieces (Sarry Dev preview `/motion-lab`, not used by real screens yet): `tabbar/TabBar.tsx` (`variant`, `TAB_BAR_VARIANTS`) + `tabbar/indicators.tsx`; `loaders/` (`useLoop`, `useShowAfter` in `hooks.ts`; BouncingDots, GradientRing, SpokeSpinner, DoubleRing, MorphingBlob, Hourglass, ShimmerText, SkeletonShimmer / SkeletonPulse, LoadingBar, StepStatus). `src/motion.ts` has `QUICK_MS`, `MOVE_MS`, `easeOut`, `easeInOut` |
| `src/app/learn.tsx` + `src/tomorrowTip.ts` | `/learn` (More → Learn Sarry): how-tos by job with Show me (`showTipAgain` in ScreenTip.tsx), Replay the tour, common questions. `pickTomorrowTip(db)`: backup → old utang → low stock, shown on the shutter |
| `src/components/DayClosedShutter.tsx` | After Close the day (today.tsx `story` state): the roll-down shutter + SARADO sign + day's numbers (tap to skip, Done rolls it up → `CloseMark` burst). `thud()` in feedback.ts. Replaced the story Sheet |
| Motion pieces (2026-11-04 later) | `src/stockMoves.ts` (`announceStockMove` / `useStockMove`: Home's undo + restock tell that card), `FloatUp sink`, `RollText value` (rolls the way the number moves), `Money from` / `delayMs`, `CheckDraw delayMs`, `CloseMark` in today.tsx, `ScanCorners` (both cameras' aiming box + lock-on), `FloatUp` ("−1" pill on Home cards), `RippleRing` (receipt ✓), `Tick.tsx` (`TickCircle`, `StrikeText`: shopping list), `CheckDraw` has `ring` / `still`. See DESIGN.md §8 |
| UI pieces (2026-11-03/04) | `SlidingSegment`, `CheckDraw`, `Hop`, `Chevron`, `StepBar`, `Shake`, `AmountChips`, `RepeatPressable`, `RollText` in `src/components/`; `Input` has `shake`; `Button` has `done` / `doneTitle` and a ripple; `/services` = GCash & load history |
| `src/dates.ts` | `localDateText(date)` → "2026-10-18", `daysAgo(n)`, `daysSince("2026-10-01")` |
| `src/theme.ts` | `lightColors` + `darkColors` (same keys, type `Colors`; by job: green = selling, purple = utang…; light `background` warm, dark = dark grey), `radius`, `spacing`, `minTap` (48), `cardShadow`, `TextSize` + `textScales`, `formatPeso(n)` → "₱1,234.50" |
| `src/i18n/` | `en.ts` (ALL words by screen; type `Translations`), `tl.ts` + `ceb.ts` (TODO, `PartialTranslations` from `types.ts`), `index.ts` (i18next init, `fallbackLng: "en"`, `LanguageSetting`, `LANGUAGES`, `resolveLanguage`; imported once in `_layout.tsx`), `i18next.d.ts` (typed keys). Screens: `const { t } = useTranslation()` |
| `src/useTheme.tsx` | `ThemeProvider` (reads/saves `settings.theme` + `text_size` + `language`, `Appearance.setColorScheme`, `i18n.changeLanguage`), `useTheme()` → `{ mode, colors, font(n), themeSetting, textSize, setThemeSetting, setTextSize, languageSetting, setLanguageSetting }`, `useStyles(makeStyles)`; types `Theme`, `ThemeSetting` |
| `src/components/Icon.tsx`, `Toast.tsx` | `Icon` (filled MaterialIcons, type `MIconName`; use instead of Ionicons from now on), `Toast` (message, onHide, tone; slides down 2.5 s, Reanimated). `Button` has `mIcon` |
| `src/components/` (v9) | `PressableScale` (Reanimated shrink), `Input` (label, prefix ₱, error, right), `Badge` (tone), `ListRow` (icon, tone, title, subtitle, right, onPress, last), `Sheet` (visible, title, onClose; slides up), `Header` (section title + action), `EmptyState`, `Money` (value, size, color, countUp, hidden) |
| `src/app/settings.tsx` | `/settings`: Theme (System/Light/Dark), Text size (Normal/Large/Extra large), preview |
| `src/app/(tabs)/_layout.tsx` + `src/components/SarryTabBar.tsx` | Tabs (`expo-router/js-tabs`) with our own bar (`tabBar={...}`, 2026-11-04): Home (index), Utang (customers), ⬤ Scan (`ScanButton` → `/sell`, drawn by SarryTabBar on the `scan-tab` slot), Report (today; `href: null` in Simple mode = left out), More. Color-sweep pill + tick + icon pop; pages `animation: "shift"`; hides while the keyboard is up (`useKeyboardOpen`). `(tabs)/scan-tab.tsx` just redirects to `/sell` |
| `eas.json` | EAS build profiles: `preview` = APK (internal), `production` = app bundle |
| `scripts/make-shutter-sounds.py` | Makes `assets/sounds/shutter-roll.wav`, `shutter-clang.wav`, `padlock-click.wav` from math (numpy); `playShutterSound` / `stopShutterSounds` in feedback.ts |
| `scripts/make-icons.py`, `scripts/make-logo-files.py` | Draw the app icons (`assets/images/`) and the logo files (`design/logo/`) with Pillow |
| `src/app/_layout.tsx` | `<SQLiteProvider databaseName="sari-sari.db" onInit={setUpDatabase}>` around a `<Stack>`; header titles per screen |
| `src/app/(tabs)/index.tsx` | `/` Home (**Stitch version**, 2026-10-20; v10: `fastOps` list → 5 tiles + More `Sheet` with all 12, `HOME_TILES`; grid card = name 2 lines, − 1 + row, full-width Sell): search pill + round scan → `/scan`; green money card (● TODAY · date, Hide pill, Cash in the drawer count-up, Sales, Items sold); Scan to sell (`mIcon`); Undo bar; `Tile`s with filled `Icon`s in 56px rounded squares + count bubbles (Utang = people owing, Low stock); Quick sell cards; Products (N items); `Chip`s with counts; rows as one card (`Thumb` = photo or initials tile colored by name, bold price + `Badge`, grey round +, Sell); `Toast` after a sale. OLDER NOTES: green money card (Cash in the drawer as `Money countUp`, Sales + Items sold, Hide/Show = `hide_money` setting); big Scan to sell → `/sell`; Undo bar; 6 `Tile`s 3×2 (Add, Restock → `ProductPicker mode="restock"`, Utang, Expenses, Low stock (N), Report); Quick sell (★); `Header` Products; search bar + barcode circle → `/scan` (while typing the dashboard hides); `Chip`s All/Low/Loose + categories; product cards with `Badge`, Stock button → restock box (optional cost), Sell |
| `src/components/ProductForm.tsx` | Shared form (props: `initial?`, `showStock`, `saveLabel`, `onSave`, `steps?` = Add in 3 pages with the `add_draft` draft, inline BarcodeScanner on page 1, first Snap photo copied as the product photo). All form checks live here. Track stock `Switch` (off hides stock + alert boxes). Photo row (Take photo / Retake / Remove, `<Image>` preview). Barcode box + Scan button opens a `Modal` with BarcodeScanner. Shows `error.message` from onSave |
| `src/components/Card.tsx` | `<Card style>children</Card>`: white rounded box with shadow (`children: ReactNode`) |
| `src/components/Logo.tsx` | `<Logo size />`: price-tag S + "arry", only Views/Text |
| `src/components/KeyboardSafe.tsx` | `<KeyboardSafe style>`: `KeyboardAvoidingView` (padding) so the keyboard doesn't cover text boxes |
| `src/components/ProductPicker.tsx` | `<ProductPicker visible title confirmLabel onCancel onConfirm(items) mode? />` (`mode="restock"`: no stock cap, no loose items, footer shows +pcs): popup cart (search, – / +, total); returns `PickedItem[]` ({ product, quantity }), saves nothing itself |
| `src/components/BarChart.tsx` | `<BarChart bars={[{ label, value, highlight }]} />` made of plain Views |
| `src/components/Button.tsx` | `<Button title icon color size outline disabled style onPress />`, the one button for the whole app; exports `IconName` |
| `src/components/PinGate.tsx` | `usePinGate()` custom hook → `{ askPin(action), pinModal }`; checks the hashed PIN (`src/lock.ts`), offers the fingerprint first; `useRef` holds the waiting action; no PIN set = runs right away |
| `src/components/BarcodeScanner.tsx` | Camera permission + `CameraView`; reads ONE code and calls the `onScanned(code)` prop |
| `src/app/add.tsx` | `/add` (optional `?barcode=` param → ProductForm `startBarcode`) uses ProductForm → `checkBarcodeIsFree` → `addProduct`, then `router.back()` |
| `src/app/edit/[id].tsx` | `/edit/3` uses ProductForm (no stock box) → `checkBarcodeIsFree` → `updateProduct`, then back |
| `src/app/scan.tsx` | `/scan` find by barcode (live camera + Snap pill → `SnapResults` → Open; Expo Go: BarcodeScanner): known → name/price/stock + Open; unknown → "Add as new product" (`/add?barcode=...`); removed → message. Lookup runs in `useFocusEffect([scannedCode])` so it's fresh after adding. Blue Scan button on the list |
| `src/app/sell.tsx` | `/sell` scan to sell: each scan sells 1, camera rests 2 s (`setTimeout` in `useEffect`), "This customer" list + total, Undo last (by sale id), Put on utang (Modal customer picker → `addUtangEntry` with `describeItems()` text + total), New customer, unknown code → Add product / Skip. Big green "Scan to sell" button on the list | Leaving with unfinished items asks Stay / Don't sell / Sold (`usePreventRemove`). Snap tap sells a `tapWinner`; Undo on a hands-free sale → `HandsFreeSnap.wasWrong()`. Since the 2026-10-31 audit: `SoldItem.quantity`, Pick (`ProductPicker`), +1 again, tap ✓ to scan now, customer list search + add (`addCustomerAndPutOnUtang`), `fixStockAndSell` (also in CounterMode), `savingRef` double-tap guard. db: `renameCustomer`, `Transaction.onUtang`, `HistoryItem.fromSale` / `.receiptId`.
| `src/app/(tabs)/customers.tsx` | `/customers` (Utang tab, v9): purple total card (count-up, people owing, how many 30+ days), New customer button → `Sheet`, search `Input`, rows sorted biggest balance first (avatar, "owing since MM-DD · N days", `Money`, red border + `Badge` when 30+ days, "paid" badge), `EmptyState` |
| `src/app/customer/[id].tsx` | `/customer/3` (v9): balance card (count-up, took/paid, "Owing since … (N days)", Share statement); big **Bayad** → `Sheet` (Cash/GCash/Maya, amount with All, Show QR + reference, Save bayad); Add utang → `Sheet` (Choose products → ProductPicker, or description + amount); timeline history (day titles, dot + line, method badge, Ref., 30+ days unpaid in red; tap → delete with PIN); QR full-screen Modal |
| `src/app/(tabs)/today.tsx` | `/today` Sales Report: Today / 7 days switch + ⓘ (explanations); 3 stat tiles (Sales, Cash, Net tubo); 7-day `BarChart`; Close the day row (+ History); no-puhunan warning; "Show details" → receipt `Line`s; best-sellers; Close the day Modal shows what the drawer should have |
| `src/app/expenses.tsx` | `/expenses` add expense (description, ₱, Paid from the drawer `Switch`), newest 100, tap → delete. "Expenses ›" link in the report's profit box |
| `src/app/catalogue.tsx` | `/catalogue` (Home "See all ›" + Products tile): search, chips (All / Low stock / categories), 2-column square photo cards (badge, initials + Take photo → `setProductPhoto`), name, price, category |
| `src/app/security.tsx` | `/security` Lock & PIN (More, Settings): owner PIN (Set / Change in a `Sheet` / Remove with PIN), new recovery code (shown once in a Modal), App lock `Switch` (off needs PIN), fingerprint `Switch`, relock chips, Start Counter Mode |
| `src/lock.ts` | PIN / recovery code as salted SHA-256 hashes in expo-secure-store (`hasPin`, `checkPin`, `setPin` → new recovery code, `removePin`, `makeRecoveryCode`, `hasRecoveryCode`, `redeemRecoveryCode`), `isLockEnabled` / `setLockEnabled` (secure-store), `RELOCK_CHOICES`, `get/setRelockMinutes`, `canUseBiometrics`, `get/setBiometricsOn`, `askBiometrics` + `isAskingBiometrics`, `get/setCounterMode`, `moveOldPin(db)` |
| `src/components/AppLock.tsx` | `AppLockProvider` (in `_layout.tsx`: moves the old PIN, locks at start / after background time via `AppState`, holds Counter Mode) + `useAppLock()` → `{ counterMode, startCounterMode, exitCounterMode }`; `LockScreen` Modal (fingerprint, PIN, Forgot → recovery code) |
| `src/components/CounterMode.tsx` | The whole app in Counter Mode: scanner, message, big total, list, Pick product, Undo last, Cash/GCash/Maya, Next customer, Exit (PIN) |
| `src/app/(tabs)/more.tsx` | `/more` (More tab): store card, then `Row`s grouped: Money, Products, Safety & helpers, Settings, For troubleshooting. `useAskStartCounter` (AppLock.tsx) starts Counter Mode from More and Home |
| `src/app/receipts.tsx` | `/receipts` (More → Receipts, v10): receipts Today/7/30 with day titles, total; tap → `Sheet` with lines, Cash/GCash/Maya (`changeReceiptMethod`), Share, Void (`voidReceipt`, askPin). db: `Receipt`, `ReceiptLine`, `receiptNumber` (R-000012), `saveReceipt(db, saleIds, method, customerId?)`, `getReceipts`, `getReceiptLines` |
| `src/app/product/[id].tsx` (2026-11-05) | Product screen: photo, name, price, stock line, puhunan · tubo line + barcode line; Sell card; `ActionTile`s (Sell 1 case / Restock / Count shelf / Snap photos / Print label); ✎ + ☆ in the header; "Remove this product" link |
| `src/app/shopping-list.tsx` + `shopping-trips.tsx` | `/shopping-list` (v9/v10): price per row (`priceEach` = typed `price` ?? puhunan, price `Sheet`, `setShoppingPrice`), Total to spend / Bought so far / no-price count, Add as product → `/add?shoppingId&name&cost&stock` (`linkShoppingToProduct`), Done shopping → `saveShoppingTrip`. Rows of products with a pack: pcs | case switch (`by_pack`, `setShoppingByPack`, `packSizeOf`, `quantityWords`; quantity and price stay per piece). `/shopping-trips`: `getShoppingTrips`, `getShoppingTripItems`, share |
| `src/app/insights.tsx` | `/insights`: forecast card, Running out soon (order N), Best days + Busy hours (`BarChart`), Sales by category bars, Slow movers |
| `src/app/transactions.tsx` | `/transactions`: sales + utang payments list, method pills, change payment / void sale / delete payment (askPin) |
| `src/app/payment-qr.tsx` | `/payment-qr`: my GCash / Maya QR pictures (choose / replace / remove, PIN) | + reads the code inside the picture (`scanFromURLAsync`, setting `qr_gcash_text` / `qr_maya_text`), Read the QR code button, Test box → Modal with `QRCode` (react-native-qrcode-svg) holding the amount
| Snap photos (v15) | db.ts: `SNAP_MIN`/`SNAP_MAX`, `SnapPhoto`, `getSnapPhotos`, `addSnapPhoto`, `deleteSnapPhoto`, `getSnapPhotoCounts`. Product screen: Photos for Snap card (`needsSnap` = no factory barcode). Home `PhotoCard` gets `snapCount` (pill under 3). `backup.ts` adds `snap_photos` files to `backup_photos` |
| `src/snap.ts` + `src/app/snap-test.tsx` | Snap model (`assets/models/snap-embedder.tflite`, react-native-fast-tflite, only in Sarry Dev): `snapNeedsDevBuild`, `loadSnapModel`, `embedPhoto(uri)` → 1024 numbers (length 1), `similarity`. db: `getAllSnapPhotos` (type `SnapPhotoWithProduct`). `/snap-test` (More): timing, own vs closest other, Try a snap top 3. `SNAP_SURE`, `embeddingToBytes`, `bytesToEmbedding`, `saveSnapEmbedding`, `findSnapMatches` (3b). db: `setSnapEmbedding`, `getSnapPhotosForMatching` (v16 `embedding` BLOB). `findTopSnapProducts` → `SnapResult` { choices, sure }; `embedPhoto` center-crops. `BarcodeScanner` `onSnap(uri)` = white shutter (`takePictureAsync` on the same camera). `src/components/SnapResults.tsx` (result, pickLabel, onPick, onClose, allowSoldOut). Used by `/scan` (Open), `/sell` (Sell 1 / Price), CounterMode (Add, `snapPaused`). `metro.config.js`: `tflite` asset. `app.config.js`: Sarry Dev name + package when `APP_VARIANT=development` |
| `src/errorLog.ts` + `src/app/error-log.tsx` | `installErrorLog()` (in `_layout.tsx`): global handler + console.error + "Couldn't..." lines → `error-log.json`; `logError`, `getErrorLog`, `clearErrorLog`, `shareErrorLog`. `/error-log` in More |
| `src/components/SnapPhotosCard.tsx` | Photos for Snap card (`productId` or `pending` + `onPendingChange`): product screen, Edit, Add (ProductForm `productId`, `onSave(product, snapFiles)`); Forget learned photos (`forgetLearnedPhotos`) |
| `src/components/NothingPhotosCard.tsx` | "Not an item" photos (Snap test, max 8). snap.ts: `NOTHING_ID` 0 in `scoreSnap`, `NOTHING_LEAD`, `SnapResult.nothing` / `.nothingScore`, `saveNothingEmbedding`, `forgetLearnedPhoto(id)` (Undo, via `learnedSaleRef`). db: `getNothingPhotos`, `addNothingPhoto`, `setNothingEmbedding`, `deleteNothingPhoto` (v18 `snap_nothing`) |
| `src/components/LiveScanner.tsx` + `src/cameraFacing.ts` | VisionCamera v5 live camera for Scan to sell + Counter Mode (`onScanned`, `onFrame(LiveFrame)`, `handsFree`, `paused`, `overlay`); frames → `embedLiveFrame` → `findTopForLook` / `HandsFreeSnap.lookAt`. Loaded with `require` only outside Expo Go. `cameraFacing.ts`: `knownFacing`, `loadFacing`, `saveFacing` (shared with BarcodeScanner) | Camera runs only while the screen shows + app in front (`useIsFocused` + `AppState`), `onError` skips "Camera is not active"; only a real barcode pauses hands-free. Sarry Dev readout: `frameInfo` (light · spread) + `scoresNote`.
| `src/components/SnapChoices.tsx` | 3 big Snap tiles under the camera (`result`, `onPick`, `onNone`), Scan to sell + Counter Mode. snap.ts 1.8: `embedImage(uri, knownSize)`, `prepareSnap(db)`, memory cache, `learnFromSnap`, `SnapResult.clearWinner` / `.snap`, `SNAP_AUTO_*`, `HABIT_BONUS`, `LEARNED_MAX`. db: `getLearnedSnapPhotos`, `countLearnedSnapPhotos`, `getSalesAroundThisHour`, `addSnapPhoto(…, learned)` |
| `website/` | Store-owner website (plain HTML + CSS + JS, no build, not part of the app): `index.html`, `privacy.html`, `404.html`, `styles.css`, `site.js`, `images/sarry/` (moves, from `scripts/make-sarry-moves.py`), `images/art/` (shelf, sky and flag art, from `scripts/make-website-art.py`), `icons/`, `screens/`. Light only. History: [[Website look - dark hero, light page]] |
| `src/motion.ts`, `src/dialog.ts`, `src/useQuickClose.ts` | `popIn` (Keyframe), `listFade(index)`: the shared entrances. `sarryAlert`, `sarryError(error)`: plain words + the Error log. `useQuickClose(visible, onClose)`: a popup hides first, the screen hears one frame later |
| `src/components/SoldMark.tsx`, `LastSaleBar.tsx` | What just sold on the resting camera. Last sale + Undo on Home (shrinks after 8 s, its own state). `PressableScale` has `soft`; `Button` has `onColor` ("solid" / "ghost") and is soft when big |
| `src/busyHours.ts` | `busyHourBars(perHour)`, `busiestRange(bars)`: the 2-hour blocks for the Report and Insights. `BarChart`: tap a bar for its number |
| `src/streak.ts` + `src/app/streak.tsx` | `getStreak`, `getStreakDetails`, `nextMilestone`, `getMissedDaysToAsk`; `/streak` page. closed.ts: `setDayClosed`, `rememberClosedDays` |
| Home list | `HOME_PRODUCT_LIMIT` (12) + See all → `/catalogue?chip=`; search finds all. `src/svgCache.ts`: `parsedSvg` keeps icons worked out |
| `src/search.ts` | `productMatches(product, searchText)`: name or any of `otherNames` contains the text (Home search, Catalogue, ProductPicker) |
| `src/components/PaymentQr.tsx` | `<PaymentQr wallet amount size emptyText />`: my QR with the amount inside (qrph `withAmount` + react-native-qrcode-svg), else the QR picture. In `ReceiptModal` and the customer screen's big QR |
| `src/qrph.ts` | QR Ph text (GCash / Maya): `readQrPh(text)` → `QrPhResult` (union: ok + pieces, or reason; checksum must match), `withAmount(text, amount)` → new text with piece 54 + `01`=`12` + new CRC-16 checksum, or null |
| `src/app/essentials.tsx` | `/essentials`: starter catalog (SectionList by category), tap → Add form prefilled |
| `src/app/closings.tsx` | `/closings` closed days newest first, short/over each + totals |
| `src/app/removed.tsx` | `/removed` archived products with a Bring back button |
| `src/app/low-stock.tsx` | `/low-stock` low items, emptiest first. "Share list (N)" → `Share.share({ message })` |
| `src/app/product/[id].tsx` | `/product/3` detail screen (ScrollView): name in header, price, stock, last shelf count + Count shelf box, alert level, barcode, – / + quantity and "Sell N · ₱total". Opened by tapping a row's name. Edit button → `/edit/[id]`. Remove button → confirm → `archiveProduct` |
| `src/icons/cartoonIcons.ts` + `SarryIcon` + `src/categoryIcon.ts` | Sarry's cartoon icons (SVG text, color tokens, light / dark / `off`). `categoryIcon(category)` → a `cat-*` cartoon for products without a photo (bayong when no category). Cartoon on light cards; Material `Icon` inside colored buttons and tiny marks. `SpeechBubble` draws its outline in an `absoluteFill` layer inside its own box; `SarrySays` / `SarryGreeting` (Home: base 56, grows to its 2-line bubble ~76, since the 2026-10-29 polish). |

**Tables created on the phone:** `products` (+ `archived`, `track_stock`, `photo` columns), `sales`, `restocks`, `stock_counts` (see [[Data Model]] v1).
Plus v2: `customers`, `utang_entries` (+ `from_sale`), `utang_payments`. Plus v4: `drawer_counts`. Plus v5: `expenses` (`from_drawer`), `settings` (key/value, `owner_pin`).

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
- Installed libraries: `expo-sqlite`, `expo-sharing`, `expo-camera`, `expo-file-system`, `expo-document-picker`, `expo-image-picker`, `@expo/vector-icons`, `expo-build-properties`, (v9) `i18next`, `react-i18next`, `expo-localization`, `expo-local-authentication`, `expo-secure-store`, `expo-crypto`, `@expo-google-fonts/plus-jakarta-sans`, `@expo-google-fonts/inter`, `expo-linear-gradient`, `react-native-qrcode-svg`, `expo-dev-client`, `react-native-fast-tflite`, `react-native-nitro-modules`, `jpeg-js`, `react-native-vision-camera`, `react-native-nitro-image`, `react-native-vision-camera-worklets`, `react-native-vision-camera-resizer`, `react-native-vision-camera-barcode-scanner` (Snap + live camera: need Sarry Dev)
- `npx tsc` says a new route like `"/scan"` isn't allowed → the route list in `.expo/types` is made by the running dev server. Start the server and check again
- Don't put `alignItems: "center"` on a box whose child should fill it (the camera went 0 px wide) → [[Camera is a black box but still scans]]
- Stop the Expo server before installing libraries (Windows file locks → `EPERM`).
- "Cannot connect to Expo CLI" keeps coming back, often after Take photo → [[Cannot connect to Expo CLI]] (open). Workaround: `r` in the terminal

## Steps
Each step: small, testable on the phone, then commit. ▶ = next up.

### v1 — core (week 1) · see [[Week 1 Plan]]
- [x] Product list from SQLite, red low stock → [[Product List]]
- [x] Sell 1 and Restock, saved with `sales` / `restocks` rows → [[Sell and Restock]]
- [x] Add Product screen with checks → [[Add Product]]
- [x] Low Stock screen + count on the list → [[Low Stock List]]
- [x] **Product detail screen** `src/app/product/[id].tsx`: tap a row → shows the product. New concept: route params (`useLocalSearchParams`)
- [x] **Edit a product** on that screen (name, price, low-stock level). Reuse the Add form checks → [[Add Product]] last box
- [x] **Remove a product** = archive (`archived` column, [[Archive products instead of deleting]]). Remove button + confirm on the detail screen
- [x] **Removed products screen** `/removed` (link at the bottom of the list): bring a product back
- [x] **Sell more than 1** (quantity picker on the detail screen) → [[Sell and Restock]] UI
- [x] **Undo last sale** (wrong tap at the counter happens a lot)
- [x] Search bar on the list → [[Product List]]
- [x] Use the app in the store, write down what's annoying → became v1.5 below

### v1.5 — store feedback (2026-10-18) · see [[Store feedback 2026-10-18]]
- [x] **Backup button** (moved up from v3, [[Backup before barcode and utang]]): share the `.db` file to Drive / Messenger. Needs `expo-sharing`
- [x] **Barcode 1 — test the camera:** a scanner screen that just shows the scanned code. Needs `expo-camera`
- [x] **Barcode 2a — barcode in the form:** reusable `BarcodeScanner` component in a Modal; Scan button in Add / Edit fills the barcode (column already exists). One barcode = one product
- [x] **Barcode 2b — scan to find:** Scan screen looks up the code → opens the product, or "Add this product?" with the code filled in
- [x] **Barcode 3 — scan to sell:** `/sell` screen every scan sells 1 (Undo bar fixes mistakes). Unknown code → "Add this product?" with the code and starting stock filled in
- [x] **Stock count:** "Count" on the detail screen. Type what's really on the shelf; the difference is saved in a new `stock_counts` table as unrecorded sales (when I'm not in the store)
- [x] **Loose items** (ice, repacked dried fish): "Don't track stock" option. Sales still count for totals, no stock number, never low stock
- [x] Decided (2026-10-18): start v2 utang (some real products already in)
- [x] **Product photo** (Take photo / Retake / Remove in the form; small on the list, big on the product screen). Migration 4: `products.photo`
- [x] Photos inside backups (`backup_photos` BLOB table in the backup copy only; restore writes them back, then DROP TABLE). Older backups still restore
- [x] Delete old photo files after Retake/Remove (unsaved ones right away; the saved one only after Save)
- [x] **Restore a backup file** (file picker → check → replace → migrations). Tested on the phone 2026-10-18

### v2 — utang tracker · see [[Utang Tracker]]
- [x] Create `customers`, `utang_entries`, `utang_payments` tables in `setUpDatabase` ([[Data Model]] v2)
- [x] Customers screen `/customers`: list + add a customer (no duplicate names, `COLLATE NOCASE`)
- [x] Customer screen `/customer/[id]`: add utang entry (description + amount), history, total
- [x] Record a payment (partial or full, "Full" button, can't overpay). History mixes utang + payments (`UNION ALL`)
- [x] Total owed per customer on the Customers list + "Utang outside" total (SQL subqueries)
- [x] "Sell on utang" from Scan to sell: Put on utang → pick customer → one entry ("Coke Mismo ×2, Skyflakes")
- [x] ~~Add Graphify~~ → skipped, the code map above does the job ([[Skip Graphify for now]]). Maybe later if the code gets much bigger


### v3 — reports and extras
- [x] Today's sales total (pesos + items), using local time: `/today` + "Today: ₱… ›" line on the list. Includes today's best-sellers (GROUP BY)
- [x] **Fix utang mistakes:** tap a history row → confirm → delete (`deleteHistoryItem`)
- [x] Cash expected in the drawer (sales − put on utang + payments received) on `/today`. `utang_entries.from_sale` marks Put on utang (migration 3)
- [x] Best-sellers this week: Today / 7 days switch on the report screen
- [x] ~~Barcode scanning~~ → moved to v1.5 (done)
- [x] ~~Backup~~ → moved to v1.5 (done)
- [x] CSV export for spreadsheets (products, sales). Tested 2026-10-18
- [x] **CSV export improvements**: BOM for ñ/Chinese, Date + Time columns, products stock value + Status + TOTAL row, new Daily summary export. Tested 2026-10-18

### v4 — store money and daily routine (planned 2026-10-18)
- [x] **Share the shopping list:** Low Stock screen → "Share list" (RN `Share`, text). Tested 2026-10-18
- [x] **Cost price and profit (tubo):** `products.cost`, `sales.cost_each` (migration 5, NULL = not entered), Cost box in the form, profit on the report (`CASE WHEN`), cost/profit each on the product screen. Tested 2026-10-18
- [x] **Sell by amount for loose items:** "Sell by amount" box on a loose item's screen → `sell(db, product, 1, amount)` (optional `amount?`; price = amount, cost = null). Tested 2026-10-18
- [x] **Close the day:** `drawer_counts` table; Today view → Close the day (Modal: starting change remembered, cash in drawer) → short/over/matches line. Tested 2026-10-18. Was: count the drawer at closing; the app saves counted vs. Cash expected (like Count shelf, but for money)

### v5 — helpers, money in/out, real app (planned 2026-10-18)
- [x] **Share an utang statement:** customer screen → "Share statement" (RN `Share`, newest 10 lines). Tested 2026-10-18
- [x] **Restock with new cost:** optional "cost" box in the restock row (placeholder shows the current cost) → `restock(db, id, qty, newCost?)` also updates `products.cost`. Tested 2026-10-18
- [x] **Closing history:** `/closings` (newest count per day, short/over totals), "Closing history ›" link on Today; Daily summary export gets Drawer counted + Short/over columns. Tested 2026-10-18
- [x] **Expenses:** `/expenses` (add what/amount + "Paid from the drawer" switch, tap row to delete); report shows − expenses = net profit; Cash expected subtracts drawer-paid expenses (Today, 7 days, Daily summary export). Tested 2026-10-18
- [x] **Helper lock (PIN):** `settings` table + owner PIN (`/pin`: set/change/remove, "Owner PIN" footer link). `usePinGate()` hook asks for it before: Edit product, Remove product, Restore backup, delete utang/payment, delete expense. No PIN = nothing locked. Tested 2026-10-18
- [x] (done: built with EAS since 1.0; releases 1.2–1.4 installed) **Real Android app (APK):** planned, **needs Mikkei** (Expo account + permanent package name). Guide: [[Build the Android app]], decision: [[Build a real Android app with EAS]] (proposed). ⚠ Move data with backup → restore (separate database)

### v6 — look and feel (planned 2026-10-18)
Mikkei: "tighten up the UI, more usable and pleasing". And the money report is confusing (sales vs profit vs cash expected).
- [x] **Theme:** `src/theme.ts` (all colors in one place), lock to light mode, app name "Sarry" + package `com.mikkei.sarry`, white screens
- [x] **Peso format:** `₱1,234.50` everywhere (`formatPeso` in `src/theme.ts`)
- [x] **Clear money report:** 3 sections (1 Sales, 2 Cash in the drawer, 3 Tubo) each with one plain sentence, receipt-style lines (`Line` component), whole screen scrolls (`ListHeaderComponent`), close form shows what the drawer should have. Explained in [[Money words in the app]]
  ⚠ Theme, peso format and report: **NOT TESTED yet**
- [x] **Shared Button component** `src/components/Button.tsx` (color by job, big/normal/small, outline, disabled, fades when pressed, min 44 px). Used on the main screen so far
- [x] **Restyle every other screen** with `Card`, `Button` (+icons) and the theme: product (top card, sell card, stat tiles), Add/Edit form (3 cards, 2 columns), Customers (purple summary, avatars, pills), customer (balance card, history icons), Scan to sell (rounded camera, message pill, customer sheet), More (icon rows in cards), Low stock, Removed, Closing history, Expenses, Owner PIN, PIN popup, Scan, report (section icons), camera permission
  ⚠ All v6 screens: **NOT TESTED yet** → **ready for Mikkei to test**
- [x] **Mikkei's feedback (2026-10-18):** search shows results right under the search bar (dashboard hides while typing, searches all products); **compact** main screen (slim Today card, 4 tiles in one row, smaller cards/buttons everywhere); **calmer report** (3 number tiles, details and ⓘ explanations on tap); **scanner** aiming frame that turns green, 1×/2× zoom, flashlight. ⚠ **NOT TESTED yet**
- [x] **From the GCash / reference-7 / reference-8 pictures:** Home Today card like GCash's balance card (👁 hides the money, remembered in `settings` as `hide_money`; white "Report" pill), the 4 actions as an icon grid in one card; **7-day bar chart** on the report (`BarChart` component, plain Views; `getSalesPerDay`); **receipt after Scan to sell** ("Done" → ✓ card with items, total, time, Ref. S-000123, Share). ⚠ **NOT TESTED yet**
- [x] **GCash-style bottom tab bar** ([[Bottom tab bar with a Scan button like GCash]]): Home · Utang · ⬤ Scan · Report · More. Home grid now: Add, Low, Find (scan lookup), Expenses. ⚠ **NOT TESTED yet**
- [x] **Logo "Sarry" (choice B):** the S is a green price tag (diamond point, punched hole, yellow string) + "arry". `src/components/Logo.tsx`, made of Views; shown in the Home header. ⚠ **NOT TESTED yet**. App icon PNG comes with the APK build
- [x] (settled: tested by using the released builds 1.2–1.4) **Mikkei tests everything ⚠** (checklist in the dev log), then fixes (can test in the APK too)
- [x] **Real Android app "Sarry"** built with EAS (2026-10-19) and installed on the phone → [[Build the Android app]]
- [x] (settled: 101 MB since 1.3, [[APK is 188 MB]] fixed; more trimming → Phase 6, parked) **Make the APK smaller** (188 MB → aim 30–60 MB): arm64 only + R8 shrinking → [[APK is 188 MB]] (see v8)
- [ ] **Selling extras:** change calculator ✓, sell by amount ✓ (loose items); **still open: bundle prices (3 for ₱25)**
- [ ] Still open from v7 — done since: utang limit + overdue + reminder ✓, daily goal ✓, backup reminder ✓ (1.5), dark mode ✓. **Still open:** monthly report, price history, profit per product, purchase orders, expiry dates, Tagalog / Bisaya words (only a stub now)
- [x] Later: dark mode (done: Settings → Theme)
- [x] **Tidy main screen:** Today card, big Scan to sell + Utang, small + Add / Low (N) / Scan / More, rows with photo or first letter, price on the right. New `/more` screen (Sales report, Expenses, Closing history, Removed, Back up, Restore (PIN), Export, Owner PIN)
  ⚠ Button + main screen + More: **NOT TESTED yet**
- [x] **Icons:** installed `@expo/vector-icons` (Ionicons); `Button` has an optional `icon` (type `IconName`)
- [x] **Theme v2 + main screen from the reference pictures** ([[Look and feel from the reference pictures]]): soft background, white cards + shadow, clean header, search bar with scan button, green Today card (sales, items, cash in drawer), 2×2 action tiles, filter chips (All / Low / Loose), product cards with stock pills, ⋯ in the header → More
  ⚠ Theme v2, icons, new main screen: **NOT TESTED yet**

### v7 — ideas for more features (proposed 2026-10-18, Mikkei picks)
Store work first:
- [x] **Favorites / Quick sell:** ☆ in the product screen header (`setFavorite`); Home "Quick sell" row of ★ products, tap = sell 1, long press = open. ⚠ **NOT TESTED yet**
- [x] **Customer receipt** (text) after Scan to sell
- [x] **Insights & forecast** (`/insights`, from Report and More): next-7-days forecast (average day × 7, % vs last week), **running out soon + how many to order** (speed from the last 14 days), best weekdays, busy hours, sales by category, slow movers. Queries: `getProductMovement` ([[LEFT JOIN]]), `getSalesByWeekday`, `getSalesByHour`, `getSalesByCategory`, `getFirstSaleDate`. Helpers `src/dates.ts`. ⚠ **NOT TESTED yet**
- [x] (done: utang limit + promise-to-pay date) **Utang limit + due date:** warn before giving more utang to someone who owes a lot / for too long
- [x] **Categories:** migration 6 (`products.category`, also `favorite`); form picker (ready-made chips + own ones + "+ Other"); Home category chips (sideways scroll); category pill on the product screen. ⚠ **NOT TESTED yet**
Money and reports:
- [x] **Chart:** sales per day, last 7 days (more charts later)
- [ ] **Monthly report** (this month vs last month)
- [ ] **Price history:** see when a price or puhunan changed
Running the app:
- [x] (done) **Real Android app (APK)** "Sarry" with its own icon and splash screen (needs Mikkei's Expo account)
- [x] (done in 1.5: [[Phone reminders]]) **Daily backup reminder** (a notification)
- [ ] Later / big decision: **two phones share the same data** (needs a cloud server; see [[Local SQLite, no server]])

### v8 — Mikkei's list after using the real app (2026-10-19)
Fixes first:
- [x] **Bottom bar vs 3-button navigation:** tab bar height = 64 + `insets.bottom` ([[Safe area]]); Scan to sell's bottom buttons too. ⚠ **NOT TESTED yet**
- [x] **Keyboard covers input fields:** `KeyboardSafe` (built-in `KeyboardAvoidingView`) around the screens with text boxes; restock scrolls its row to the top ([[Keyboard handling without a library]]). ⚠ **NOT TESTED yet**
- [x] (settled: 101 MB) **APK size**: settings done (`expo-build-properties`: ARM only, R8, shrink resources; v1.0.1). Mikkei builds + checks size → [[APK is 188 MB]]
**Working mode (2026-10-19):** Mikkei asked Claude to keep building v8 features one by one, each committed + ⚠ NOT TESTED, Roadmap ▶ updated after each (to resume after a context compaction). No installs while the server runs.
Features (in this order):
- [x] **Utang: choose the products they took:** "Choose products" on the customer screen → `ProductPicker` popup (search, – / + per product, total) → `sell()` each (stock down, sales saved) → one utang entry (`fromSale` true). ⚠ **NOT TESTED yet**
- [x] **Payment method per sale:** migration 7 (`sales.method`, `utang_payments.method` + `reference`; 'cash' | 'gcash' | 'maya'); Cash / GCash / Maya chips on the Scan to sell receipt (`setSalesMethod`); Cash in the drawer = sales − utang − GCash − Maya + utang paid IN CASH − drawer expenses (report, Close the day, daily export). Sell 1 / product screen sales stay cash. ⚠ **NOT TESTED yet**
- [x] **Transaction history:** `/transactions` (More → Transactions, Report details → All transactions): sales + utang payments newest first, day headers, chips Today/7/30 days + All/Sales/Utang payments, totals per method; tap a sale → change payment / void (PIN), tap a payment → delete (PIN). `getTransactions` ([[UNION ALL]]). ⚠ **NOT TESTED yet**; tsc shows 2 `/transactions` route errors until the Expo server runs once (route list refresh)
- [x] **Pay utang by GCash/Maya QR:** `/payment-qr` (More → GCash / Maya QR, PIN): pick my QR screenshot from the gallery (`pickImageFromGallery`, saved in `settings` as `qr_gcash` / `qr_maya`, included in backups). Customer Payment card: Cash/GCash/Maya chips, Show QR (full screen with the amount), reference no. → `addPayment(…, method, reference)`. No server / gateway ([[Local SQLite, no server]]). ⚠ **NOT TESTED yet**; tsc: route errors for `/transactions`, `/payment-qr` until the server runs once
- [x] **Essentials catalog:** `/essentials` (More → Essentials): ~55 well-known sari-sari products in `src/essentials.ts` (names + categories, loose flag), grouped with [[SectionList]], search, "✓ added". Tap → `/add?name=…&category=…&loose=1` (ProductForm `startName`, `startCategory`, `startLoose`). **No prices** on purpose. ⚠ **NOT TESTED yet**
- [x] (settled: in use since the 1.2 release) **Mikkei tests all of v8 in Expo Go** (start the server once → the route errors for `/transactions`, `/payment-qr`, `/essentials` go away), then **build APK v1.0.1** (has the size settings) and check the size

### v9 — the Sarry upgrade for my parents (planned 2026-10-19) · see [[Week 2 Plan]]
**Design (2026-10-20):** look = Direction A "Clean & light" ([[Look - Direction A Clean and light]]). Stitch mockups in `design/stitch/` (Stitch MCP). ▶ Home rebuilt from them ([[Home from the Stitch design]], ⚠ not tested) → Mikkei's screenshot → then Utang, customer + Bayad sheet, Counter Mode the same way. Icons: new `Icon` (MaterialIcons, filled); move screens off Ionicons one by one.
**Resume here (2026-10-20):** Phases 0–3 built + i18n done, ⚠ none tested. Libraries installed (i18next, react-i18next, expo-localization, expo-local-authentication, expo-secure-store, expo-crypto). Phase 4 built too. ▶ **Mikkei tests Phases 0–4** (start the server once: `/security` route errors go away), then Phase 5 (translations + accessibility) and Phase 6 (APK size).
Rules for every screen: [[Design Brief]]. One phase at a time, tested on the phone after each.
- [x] **Phase 0: backup and restore** → [[Phase 0 - Backup and Restore]] — all built (0a label + time in the file name, 0b preview + safety copy + undo, 0c `/backup` screen), ⚠ NOT TESTED. Mikkei tests Phase 0 on the phone (+ v8 if there's time)
- [x] **Phase 1: design system + settings** (theme, text size, i18next) → [[Phase 1 - Design System and Settings]] — done: tokens (light/dark), `useTheme`, 10 components, `/settings` (theme + text size), every screen + component follows the theme and text size (⚠ not tested; the fixed `colors` export is gone). i18n: `src/i18n/` + Language setting; translated: tabs, titles, Settings, More, Home, Utang, customer (rest in Phase 5)
- [x] **Phase 2: Home redesign** → [[Phase 2 - Home Redesign]] — built (⚠ not tested): money card (cash in drawer, count-up), big Scan to sell, 6 tiles (Add, Restock, Utang, Expenses, Low stock, Report), Quick sell, Products + search; More trimmed
- [x] **Phase 3: Utang redesign** → [[Phase 3 - Utang Redesign]] — built (⚠ not tested): sorted by amount owed, 30+ days highlighted, Bayad + Add utang sheets, timeline history
- [x] **Phase 4: PIN lock + Counter Mode** → [[Phase 4 - PIN Lock and Counter Mode]] — built (⚠ not tested): hashed PIN in secure-store, recovery code, app lock with fingerprint + relock time, Counter Mode ([[PIN in secure-store, not in backups]])
- [ ] **Phase 5: translations + accessibility** → [[Phase 5 - Translations and Accessibility]] (English words all in `en.ts`; Tagalog / Bisaya still open)
- [ ] **Phase 6: APK size trim** → [[Phase 6 - APK Size Trim]] (parked at 101 MB)
