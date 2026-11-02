---
date: 2026-11-02
confidence: 1
---
# Saving in the background (optimistic)

## In my own words
Don't make the owner wait for a save. Start it, move on right away, and let it finish behind the screen. Whoever reads the data next waits for it first. If it fails, the database still has the old values, so the screen shows those, plus a message.

## Smallest example
```ts
let pending: Promise<void> = Promise.resolve(); // nothing to wait for yet

function saveInBackground(save: () => Promise<void>) {
  pending = pending.then(save).catch((error) => sarryError(error));
}

// Edit screen: no `await` on the save
saveInBackground(async () => { await updateProduct(db, id, changes); });
router.back();

// The screen behind, when it loads:
await pending; // wait for any save still running
const product = await getProductById(db, id);
```
`.then(save)` = run this after the earlier saves. `.catch` = one failed save doesn't stop the next ones.

## Where I used it
`src/pendingSave.ts`, used by `add.tsx` and `edit/[id].tsx`; Home, product, Scan, Catalogue, Shopping list, Essentials and sell call `waitForSaves()`. The ☆ on the product screen was already optimistic (`toggleFavorite`).

## Gotchas
- Checks that can fail with a message for the form (barcode already used) still need `await` BEFORE going back.
- Every screen that reads the saved data must `await waitForSaves()` first, or it can show the old values.
