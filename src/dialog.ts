// Sarry's own popups, instead of Android's grey Alert boxes.
// sarryAlert() takes EXACTLY what Alert.alert() takes, so a screen only
// changes the name:
//   sarryAlert("Remove product?", "Its past sales are kept.", [
//     { text: "Cancel", style: "cancel" },
//     { text: "Remove", style: "destructive", onPress: remove },
//   ]);
// The <DialogHost /> in the root layout shows them (one at a time, in order).

import i18n from "@/i18n";

export type DialogButton = {
  text?: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
};

export type DialogRequest = {
  title: string;
  message?: string;
  buttons: DialogButton[];
  cancelable: boolean; // Android back / tapping outside = the cancel button
};

// The host listens here (a plain variable outside components, like celebrate.ts)
let listener: ((request: DialogRequest) => void) | null = null;
// Popups asked for before the host is ready wait here
const waiting: DialogRequest[] = [];

export function onDialog(callback: (request: DialogRequest) => void): () => void {
  listener = callback;
  while (waiting.length > 0) {
    const next = waiting.shift();
    if (next !== undefined) {
      callback(next);
    }
  }
  return () => {
    if (listener === callback) {
      listener = null;
    }
  };
}

export function sarryAlert(
  title: string,
  message?: string,
  buttons?: DialogButton[],
  options?: { cancelable?: boolean; onDismiss?: () => void }
) {
  const request: DialogRequest = {
    title: title,
    message: message,
    // No buttons given = one "OK", like Alert.alert
    buttons: buttons !== undefined && buttons.length > 0 ? buttons : [{ text: "OK" }],
    cancelable: options?.cancelable ?? true,
  };
  if (listener !== null) {
    listener(request);
  } else {
    waiting.push(request);
  }
}

// Something failed unexpectedly: plain words for the store, and the technical
// message for the Error log (More → For troubleshooting).
export function sarryError(error: unknown) {
  console.error("Couldn't finish an action:", error);
  sarryAlert(i18n.t("common.somethingWrong"), i18n.t("common.somethingWrongMessage"));
}
