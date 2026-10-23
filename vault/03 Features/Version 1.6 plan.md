---
status: todo
version: 1.6
---
# Version 1.6 plan: richer actions

Picked by Mikkei on 2026-10-24 (after 1.5 ships): actions that look and feel like Sarry instead of Android's defaults. Rule: every swipe / hold also has a visible button (nobody HAS to discover a gesture); Sarry's first-time tips mention the gestures.

1. [ ] **Sarry-style dialogs** — a `SarryDialog` (rounded card in our colors, Sarry's face, red / green / grey buttons) with an `await`-able API like `askYesNo` (src/confirm.ts); move the Alert.alert popups over screen by screen (dangerous ones first: remove product, void, delete utang, restore).
2. [ ] **Swipe actions** — `ReanimatedSwipeable` from react-native-gesture-handler (already installed, no new library): Utang list (right → Bayad, left → 💬 reminder), Shopping list (tick / delete), Transactions (void, PIN).
3. [ ] **Hold menus** — hold a product card → a small menu next to the finger: Sell 1 · 5 · 10 · Restock · ☆ Favorite · Edit (the ⋯ sheet stays).
4. [ ] **Pull-to-refresh with Sarry** — Home and Utang.
5. [ ] **Undo instead of "Are you sure?"** where it's safe (delete a shopping item, …): it happens at once with UNDO in the toast; confirm only what can't be undone.

Order: 1 → 2 → 5 → 3 → 4. Each: describe → OK → build → phone test.
