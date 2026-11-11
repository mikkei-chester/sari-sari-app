import { sarryError } from "@/dialog";

// Saving in the background ("optimistic" saving).
//
// Normally a screen does: await the save → THEN go back. The owner waits.
// Here a screen starts the save, goes back right away, and the save finishes
// behind it. The screen behind reloads when it shows again, so it first waits
// for any save still running: then it reads the new data, never the old.
//
// If a save fails, the database still has the old data, so the reload shows
// the old values (the change is "rolled back") and a message explains it.

// The saves started so far, chained one after another. Promise.resolve() is
// a promise that's already done: "nothing to wait for yet".
let pending: Promise<void> = Promise.resolve();

// Start a save without waiting for it. `save` is an async function.
export function saveInBackground(save: () => Promise<void>) {
  // .then(save) = run this save after the earlier ones finish.
  // .catch: a failed save shows the message, and later saves still run.
  pending = pending.then(save).catch((error) => sarryError(error));
}

// A screen calls `await waitForSaves()` before it loads its data
export function waitForSaves(): Promise<void> {
  return pending;
}
