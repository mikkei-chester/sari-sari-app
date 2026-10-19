---
date: 2026-10-19
status: decided
---
# Keyboard handling without a library

## The question
The keyboard covered input fields (restock, count shelf, payment, close the day…). How do we fix it?

## Options I considered
- **A: `react-native-keyboard-controller`** (Expo's guide recommends it; `KeyboardAwareScrollView` scrolls to the focused box). But the guide says: "The Keyboard Controller library is not included in Expo Go" → we couldn't test in Expo Go anymore.
- **B: React Native's built-in `KeyboardAvoidingView`** (behavior "padding") around screens with text boxes, + scroll the restock row to the top on Home.
- **C: `android.softwareKeyboardLayoutMode: "pan"`** in app.json (moves the whole window). Native setting: only works in a real build, not in Expo Go.

## Decision
B, through a small `src/components/KeyboardSafe.tsx` wrapper. On Home, `openRestock` scrolls the row near the top with `scrollToIndex`.

## Why
No install, works in Expo Go AND the APK, and keeps the Expo Go testing workflow.

## When I'd revisit this
If some screens are still covered after testing → try C in the next APK build, or switch to a development build (then A becomes possible).
