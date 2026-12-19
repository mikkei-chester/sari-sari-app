// The rules of Train Snap (the "Fool Snap" game), without camera or database,
// so they're easy to check. The screen is src/app/train-snap.tsx.

// An item is "trained" after Snap got this many DIFFERENT sides right
export const DOTS_FULL = 3;
// Items in one round
export const ROUND_ITEMS = 5;

// Two views at least this alike count as the same side (1 = the same picture).
// A bit lower than the photo guide's 0.92: the same side in other light must
// not give a second dot. A first guess, to tune with real items.
export const SAME_SIDE = 0.85;

type Alike = (a: Float32Array, b: Float32Array) => number;

// Is this view a side Snap hasn't proven yet?
export function isNewSide(view: Float32Array, proven: Float32Array[], alike: Alike): boolean {
  for (const side of proven) {
    if (alike(view, side) >= SAME_SIDE) {
      return false;
    }
  }
  return true;
}

// An item that can be in a round
export type TrainItem = {
  id: number;
  dots: number; // sides proven, 0 to DOTS_FULL
  photos: number; // Snap photos it has (0 = Snap can't know it yet)
};

// The items of one round, most useful first:
//   1. items Snap has photos of but that aren't trained yet
//   2. items with no photos (Snap is always wrong, then you teach it)
//   3. trained ones, only to fill the round
// Inside a group: fewest dots first, and a random order between equals, so
// two rounds in a row aren't the same.
export function pickRound<T extends TrainItem>(items: T[], random: () => number = Math.random): T[] {
  function group(item: T): number {
    if (item.dots >= DOTS_FULL) {
      return 2;
    }
    return item.photos > 0 ? 0 : 1;
  }
  // Each item gets its random number ONCE: asking again inside sort() would
  // give a different answer every time and confuse the sorting
  const withOrder = items.map((item) => ({ item: item, order: random() }));
  withOrder.sort((a, b) => {
    if (group(a.item) !== group(b.item)) {
      return group(a.item) - group(b.item);
    }
    if (a.item.dots !== b.item.dots) {
      return a.item.dots - b.item.dots;
    }
    return a.order - b.order;
  });
  return withOrder.slice(0, ROUND_ITEMS).map((entry) => entry.item);
}
