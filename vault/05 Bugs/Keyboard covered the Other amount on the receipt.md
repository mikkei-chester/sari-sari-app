---
date: 2026-11-10
status: open
---
# Keyboard covered the Other amount on the receipt

## Error message
No error. On the "Sold!" receipt, tapping Other (Sukli) opened the keyboard over the typing box, the change answer and Done (Mikkei, 2026-11-10).

## Cause
`ReceiptModal` is a full-screen `Modal` with a `ScrollView` and nothing that reacts to the keyboard. A Modal is its own window on Android, so the screen's keyboard handling doesn't reach inside. The ScrollView also had no `keyboardShouldPersistTaps`, so the first tap on Done or a chip only closed the keyboard.

## Fix
Same pattern as `Sheet.tsx`: `KeyboardAvoidingView behavior="padding"`, `enabled` only while the keyboard is open (listens to `keyboardDidShow` / `keyboardDidHide`), and the ScrollView scrolls to the end when it gets shorter (`onLayout` + `scrollToEnd`). Plus `keyboardShouldPersistTaps="handled"` and `keyboardDismissMode="on-drag"`. Set to fixed after the phone test.

## Lesson
Every popup (`Modal`) with a text box needs its own keyboard handling. See [[Keyboard handling without a library]].
