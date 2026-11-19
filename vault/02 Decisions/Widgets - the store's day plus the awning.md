---
date: 2026-11-19
status: decided
---
# Widgets - the store's day plus the awning

## Question
Mikkei: "Can we design the widgets, add more life, or the background change?" Then, after seeing two directions: "I like both."

## Options
- **A, the store's day:** the card's background tints with the store's moment (morning mint, selling, goal reached = full green card, after 5 PM warm, closed = night) and Sarry's pose (64 dp) sits top right.
- **B, storefront:** a striped sari-sari awning across the top, colored by the moment; a wooden SARADO sign when the store is closed.
- **Both (picked):** each widget gets the idea that suits its size.
Preview: https://claude.ai/artifact/QUcLmwFaiauoau4BrQA9Sq

## Decision
**Both** (Mikkei: "go with Both", 2026-11-19):
- Big Today (4x2) = A: moment tint + Sarry's pose. No awning (no room).
- Small Today (2x2) and the one-line widgets (Close the day, Utang, Expiring) = B's awning over A's tint. It fills their empty space (bug 4 in [[Conversations]] row 11).
- Goal reached = A's green card; on the small one the awning turns gold.
- Store closed = B's wooden SARADO sign + Sarry sleeping, on every widget.
Build order: 1. the 5 open widget bugs, 2. big Today (A), 3. awning widgets, 4. SARADO everywhere.

## Why
- A widget can't move (Android draws a still picture), so "life" = changing with the store's day ([[Widget clean pass]]).
- A uses colors Sarry already has (mint glow, green money card, wood), so app and widgets feel like one thing.
- A pose at 64 dp can be read; 24 dp couldn't.
- The awning costs about 20 dp: too tight on the 4x2 with the week strip, but the one-line widgets have spare height.
- Every number and button stays ([[Keep all fast operations on Home]]). No new library: `backgroundGradient`, `ImageWidget` (poses already in `assets/mascot`, ~25 KB each) and `SvgWidget` are all in react-native-android-widget.
- Built choices (2026-11-19, my call while building): the goal card is darker green (#1b7f4b → #0f5c35) than Home's money card so small white words pass 4.5 : 1; on it Scan to sell turns white with green words. The awning shows only when the numbers (and the week strip) already fit: numbers first, decoration second. Close the day's yellow outline went (the awning would cut it). SARADO replaces only the selling widgets (big Today, Today small, Close the day); Utang and Expiring keep their info under a wood awning, and Quick scan, Low stock and Streak stay as they are, so no information disappears on a closed day. Later the same day Mikkei asked for Scan to sell + Utang on the big SARADO sign too: added under it.
- Step 1's own choice: the Utang button became a soft purple fill (same shape as Scan to sell) instead of a purple outline, after Mikkei said the outline didn't match.
