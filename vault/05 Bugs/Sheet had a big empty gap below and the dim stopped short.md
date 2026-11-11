---
status: fixed
date: 2026-11-06
---
# Sheet had a big empty gap below and the dim stopped short

## Error message
No error. Mikkei's screenshots (Which wallet?, Which load SIM?, All tools): about 70 px below every bottom sheet the page showed through undimmed (even the tab bar), and the sheet had a wide empty strip under its last row.

## Cause
`Sheet` (`src/components/Sheet.tsx`) set `statusBarTranslucent` on its `Modal` but not `navigationBarTranslucent`. On Android the popup window then stops above the bottom bar, so the dim doesn't reach the bottom, and the sheet's own `insets.bottom` padding (room for that bar) was counted a second time.

## Fix
Added `navigationBarTranslucent` to the Modal, and the base bottom padding 16 → 10 (`10 + insets.bottom`). NOT tested on the phone yet: set to `fixed` once Mikkei confirms.

## Round 2 (same day)
After round 1 Mikkei still saw the gap on All tools, and said it was fine when first opened, then "suddenly not". That points to a state that changes, not a fixed setting: `KeyboardAvoidingView behavior="padding"` can keep a stale keyboard height on Android (edge-to-edge) after the keyboard was used, lifting the panel; the lifted strip is transparent, so the page shows under it. Fix: `enabled={keyboardUp}` (tracked with `Keyboard.isVisible()` + show / hide listeners, re-read each time the sheet opens). Not proven yet: if the gap still appears, the next step is to log `insets.bottom` and the KAV height when it happens. NOT tested on the phone yet.

## Round 3 (same day)
Screenshots 11:51 (flush, fine) and 11:52 (lifted ~72 px again): same sheet, same code, different open. Round 2's `enabled` flag didn't stop it, so `KeyboardAvoidingView` alone wasn't proven to be the cause. Nothing in the All tools code can lift the panel. Replaced both moving parts in `Sheet`: `KeyboardAvoidingView` is now a plain View with `paddingBottom = keyboard height` (0 when closed), and `entering={SlideInDown}` (a layout animation) is a shared value `slide` (700 → 0). A dev-only line at the top of the sheet shows `inset / kb / box height / screen height`: if the gap returns, a screenshot of it says whether the popup window is short (box < screen) or the panel is lifted inside a full window. Remove that line (`styles.debug`) once it is fixed. NOT tested on the phone yet.

## Round 4 (2026-11-07 screenshots)
Debug line, keyboard closed: `inset 16 · kb 0 · box 800/800`: full-height window, sheet flush at the bottom = the gap fix works on that open. Keyboard open: `kb 287 · box 513/800`: the hand-made keyboard lift was ~30 dp short (the real keyboard is taller than the reported height), so the Save button was half hidden. Back to `KeyboardAvoidingView behavior="padding"` but `enabled` only while a keyboard is open; the own `slide` value stays. Still open until Mikkei confirms several opens in a row + keyboard sheets. The debug line is still in (`styles.debug`): remove it when confirmed.

## Lesson
For an Android `Modal` that draws its own dim and uses safe-area insets, set BOTH `statusBarTranslucent` and `navigationBarTranslucent`. `DialogHost`, `HoldMenu`, `DayClosedShutter` and `AppLock` only set the status one: check them if their dim stops short too.

## Result
2026-11-07: Mikkei says it looks fine now (debug line removed). Keep an eye out on the other Modals (`DialogHost`, `HoldMenu`, `PinGate`, `DayClosedShutter`), which still only set `statusBarTranslucent`.
