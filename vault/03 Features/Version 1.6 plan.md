---
status: doing
version: 1.6
---
# Version 1.6 plan: richer actions

Picked by Mikkei on 2026-10-23; Mikkei: build these BEFORE shipping (1.5 + 1.6 ship together): actions that look and feel like Sarry instead of Android's defaults. Rule: every swipe / hold also has a visible button (nobody HAS to discover a gesture); Sarry's first-time tips mention the gestures.

1. [x] (⚠ not tested) **Sarry-style dialogs** — done: `sarryAlert()` (`src/dialog.ts`, same arguments as Alert.alert) + `DialogHost` in the root (rounded card, happy Sarry / thinking when there's a red button, green / red / grey buttons, one at a time). All 148 Alert.alert calls in 23 files switched; `askYesNo` uses it. — a `SarryDialog` (rounded card in our colors, Sarry's face, red / green / grey buttons) with an `await`-able API like `askYesNo` (src/confirm.ts); move the Alert.alert popups over screen by screen (dangerous ones first: remove product, void, delete utang, restore).
2. [x] **Swipe actions** (built, ⚠ not tested: one `SwipeRow` component; the root is wrapped in `GestureHandlerRootView`; tips mention the swipes; see [[Swipe gestures]]) — `ReanimatedSwipeable` from react-native-gesture-handler (already installed, no new library): Utang list (right → Bayad, left → 💬 reminder), Shopping list (tick / delete), Transactions (void, PIN).
3. [x] (⚠ not tested: `HoldMenu` component at the finger; Home cards: Sell 1 / 5 / 10, Restock, ☆ Quick sell, Edit (PIN), Other amount… → the old sheet; ⋯ still opens the sheet. Undo also gathers several deletes: "Deleted 3 items · UNDO") **Hold menus** — hold a product card → a small menu next to the finger: Sell 1 · 5 · 10 · Restock · ☆ Favorite · Edit (the ⋯ sheet stays).
4. [x] (⚠ not tested: `usePullRefresh` + `SarrySweeping` in `src/components/PullRefresh.tsx`; Sarry's busy pose rocks while it reloads) **Pull-to-refresh with Sarry** — Home and Utang.
5. [x] (⚠ not tested: shopping item, expense, remove product → done at once + UNDO toast; `showUndo()` in `src/undo.ts` + `UndoToast` in the root; `deleteWithUndo` / `putBack` in db.ts; see [[Undo instead of Are you sure]]) **Undo instead of "Are you sure?"** where it's safe (delete a shopping item, …): it happens at once with UNDO in the toast; confirm only what can't be undone.

**All 5 built. They ship INSIDE 1.5.0 / versionCode 8** (1.5 never shipped alone, so no 1.6.0). Status → done after the phone test.

Order: 1 → 2 → 5 → 3 → 4. Each: describe → OK → build → phone test.
