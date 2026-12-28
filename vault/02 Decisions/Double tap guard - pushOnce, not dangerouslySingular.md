---
date: 2026-11-19
---
# Double tap guard - pushOnce, not dangerouslySingular

## Question
How do we stop a fast double tap from opening the same screen twice ([[Status check 2026-11-18]], row 14 in [[Conversations]])?

## Options
- **A: `dangerouslySingular` on each `<Stack.Screen>`** (expo-router 57). One line per screen; a push to a screen
  that's already open (same name + `[id]`) moves that screen to the top instead of adding a copy.
- **B: a `pushOnce(href)` helper** (`src/nav.ts`): ignores a second push within about half a second.
  Replaces `router.push(` in about 100 places (one simple change, repeated).

## Decision
B, proposed by Claude 2026-11-19; **waiting for Mikkei's OK**, not built.

## Why
expo-router's own code (`StackClient.js`) says moving an existing screen "can cause React Native Screens to
freeze", and we already have an open native-screens bug ([[The screen (tabs) was removed natively]]). B is
plain JavaScript we can read, with no native side effects.
