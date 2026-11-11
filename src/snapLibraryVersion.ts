// A tiny counter that says "the data Snap compares with has changed".
//
// Snap keeps a "library" in memory (every product's photo numbers, see
// src/snap.ts). When a Snap photo, a "Not an item" photo or a product's
// removed / brought back state changes, whoever changes it calls
// snapLibraryChanged(). Snap sees the new number and loads the library again.
//
// Why a separate file: src/snap.ts imports src/db.ts, so db.ts can't import
// snap.ts back (they would import each other in a circle). Both can safely
// import this small file, which imports nothing.

let version = 0;

// Call this after anything that changes Snap photos, "Not an item" photos,
// or which products are in use (removed / brought back / deleted).
export function snapLibraryChanged() {
  version = version + 1;
}

// Snap compares this number with the one its library was built at
export function snapLibraryVersion(): number {
  return version;
}
