import { sarryAlert } from "@/dialog";

// Sarry's popup (src/dialog.ts) with two buttons that you can `await`:
//   const ok = await askYesNo("Over the limit", "Add anyway?", "Add", "Cancel");
//   if (!ok) { return; }
//
// sarryAlert doesn't wait: it shows the popup and moves on, and calls the
// button's onPress LATER. A Promise turns that "call me later" into something
// `await` can wait for: `resolve(true)` is the moment the await finishes.
export function askYesNo(title: string, message: string, yesLabel: string, noLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    sarryAlert(
      title,
      message,
      [
        { text: noLabel, style: "cancel", onPress: () => resolve(false) },
        { text: yesLabel, onPress: () => resolve(true) },
      ],
      // Tapping outside the popup (Android) counts as "no"
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
