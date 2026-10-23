// Undo instead of "Are you sure?": the delete happens at once, and a toast
// with UNDO shows for a few seconds. Tapping UNDO runs the screen's own
// "put it back" function:
//   showUndo(t("undo.deleted", { name: item.name }), async () => {
//     await putBack(db, saved);
//     await load();
//   });
// The <UndoToast /> in the root layout shows it, so it still works after the
// screen closes (removing a product goes back to Home). Same idea as dialog.ts.

export type UndoRequest = {
  message: string;
  undo: () => void | Promise<void>; // void | Promise = can be async or not
};

// The host listens here (a plain variable outside components)
let listener: ((request: UndoRequest) => void) | null = null;

export function onUndo(callback: (request: UndoRequest) => void): () => void {
  listener = callback;
  return () => {
    if (listener === callback) {
      listener = null;
    }
  };
}

export function showUndo(message: string, undo: () => void | Promise<void>) {
  if (listener !== null) {
    listener({ message: message, undo: undo });
  }
}
