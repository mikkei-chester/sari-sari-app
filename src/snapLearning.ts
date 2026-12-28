// Two small rules for how Snap learns from your picks. No camera, model or
// database in here: only lists and numbers, so they're easy to check.

// ─── Which learned photo goes when a product has too many ────────────

// One learned photo, OLDEST first in every list below
export type LearnedPhoto = {
  id: number;
  embedding: Float32Array | null; // null = its numbers can't be read
  doubtful: boolean; // the trust check leaves it out (see "Photo trust" in snap.ts)
};

// Before 2026-12-19 the oldest one always went, so 7 almost equal photos
// could push out the only one of the back. Now the least useful one goes:
//   1. one Snap can't use anyway (broken or doubtful), oldest first
//   2. else the two most alike photos: one is enough, so the older goes
// `alike` gives 1 for the same look, around 0 for nothing alike.
export function learnedPhotoToDrop(
  photos: LearnedPhoto[],
  alike: (a: Float32Array, b: Float32Array) => number
): number {
  for (const photo of photos) {
    if (photo.embedding === null || photo.doubtful) {
      return photo.id;
    }
  }
  let dropId = photos[0].id;
  let mostAlike = -2; // lower than any real score
  for (let i = 0; i < photos.length; i++) {
    for (let j = i + 1; j < photos.length; j++) {
      const score = alike(photos[i].embedding!, photos[j].embedding!);
      if (score > mostAlike) {
        mostAlike = score;
        dropId = photos[i].id; // i comes before j, so it's the older one
      }
    }
  }
  return dropId;
}

// ─── Mixed-up pairs (Egg and Salt) ───────────────────────────────────

// { "12-15": 5 } = Snap was sure it was one of 12 and 15, but you picked the
// other. The number = how many right picks it still needs to be trusted
// between these two again.
export type Mixups = Record<string, number>;

export const MIXUP_PICKS = 5;

// The same key whichever comes first: (15, 12) and (12, 15) → "12-15"
function pairKey(a: number, b: number): string {
  return Math.min(a, b) + "-" + Math.max(a, b);
}

export function areMixedUp(mixups: Mixups, a: number, b: number): boolean {
  return mixups[pairKey(a, b)] !== undefined;
}

// After a pick: Snap was sure it was `topId`, you tapped `pickedId`, and
// `choiceIds` were on the card. Gives back the new list.
export function mixupsAfterPick(mixups: Mixups, topId: number, pickedId: number, choiceIds: number[]): Mixups {
  const next = { ...mixups }; // a copy, so the old list isn't changed
  if (pickedId !== topId) {
    next[pairKey(topId, pickedId)] = MIXUP_PICKS;
    return next;
  }
  // Right, with its look-alike on the card too: one step closer to trusted
  for (const otherId of choiceIds) {
    const key = pairKey(topId, otherId);
    if (otherId === topId || next[key] === undefined) {
      continue;
    }
    if (next[key] <= 1) {
      delete next[key];
    } else {
      next[key] = next[key] - 1;
    }
  }
  return next;
}
