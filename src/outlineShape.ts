// From the outline model's answer to a line that can be drawn. Plain math, no
// camera or model, so it's easy to check. Used by src/outline.ts.
//
// The model gives one number per pixel: 0 = background, 1 = the item.
//   1. shrink that to a GRID × GRID board of yes / no squares
//   2. cut off thin bits, and keep only the piece in the middle (that's where
//      the item is held)
//   3. walk around its edge, and round the corners off

export const MASK_SIZE = 512; // the model's picture: 512 × 512
const GRID = 128;
const CELL = MASK_SIZE / GRID; // one square = 4 × 4 pixels

// When the outline is not to be trusted, the plain box stays (all guesses,
// from 4 photos: the wallet had 1 to 3% unsure pixels, an empty shelf 22%)
const UNSURE_MAX = 0.12;
const SMALLEST = 0.04; // the item covers less of the picture than this: too small to be it
const BIGGEST = 0.95; // more than this: it took the whole picture

const THIN = 2; // bits narrower than about twice this (in squares) are cut off
const SMOOTH = 3; // how many neighbors on each side a point is averaged with

type Point = { x: number; y: number };

// Returns an SVG path in a 100 × 100 drawing, or null (= keep the box)
export function outlinePath(mask: Float32Array): string | null {
  let unsure = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] > 0.2 && mask[i] < 0.8) {
      unsure = unsure + 1;
    }
  }
  if (unsure / mask.length > UNSURE_MAX) {
    return null;
  }

  const piece = middlePiece(cutThinBits(shrink(mask)));
  if (piece === null) {
    return null;
  }
  const covered = piece.reduce((sum, square) => sum + square, 0) / piece.length;
  if (covered < SMALLEST || covered > BIGGEST) {
    return null;
  }
  return toPath(smooth(walkEdge(piece)));
}

// Step 1: a square is 1 when its 16 pixels are, on average, the item
function shrink(mask: Float32Array): Uint8Array {
  const board = new Uint8Array(GRID * GRID);
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      let sum = 0;
      for (let y = gy * CELL; y < (gy + 1) * CELL; y++) {
        for (let x = gx * CELL; x < (gx + 1) * CELL; x++) {
          sum = sum + mask[y * MASK_SIZE + x];
        }
      }
      board[gy * GRID + gx] = sum / (CELL * CELL) > 0.5 ? 1 : 0;
    }
  }
  return board;
}

// Step 2a: shave THIN squares off all around, then put them back on. A thin
// bit is gone after the shaving, so nothing grows back there.
function cutThinBits(board: Uint8Array): Uint8Array {
  return spread(spread(board, 0), 1);
}

// Every square next to a `value` square (THIN squares around) gets it too.
// With 0 the item shrinks, with 1 it grows.
function spread(board: Uint8Array, value: 0 | 1): Uint8Array {
  const result = board.slice(); // a copy: read the old board, write the new one
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (board[y * GRID + x] !== value) {
        continue;
      }
      for (let ny = Math.max(0, y - THIN); ny <= Math.min(GRID - 1, y + THIN); ny++) {
        for (let nx = Math.max(0, x - THIN); nx <= Math.min(GRID - 1, x + THIN); nx++) {
          result[ny * GRID + nx] = value;
        }
      }
    }
  }
  return result;
}

// Step 2b: start in the middle and spread to every touching square (like the
// paint bucket in a drawing app). Loose specks elsewhere are left out.
function middlePiece(board: Uint8Array): Uint8Array | null {
  const start = (GRID / 2) * GRID + GRID / 2;
  if (board[start] === 0) {
    return null;
  }
  const piece = new Uint8Array(board.length);
  const todo = [start];
  piece[start] = 1;
  while (todo.length > 0) {
    const at = todo.pop()!; // "!" = it can't be empty: the line above checked
    const x = at % GRID;
    const y = Math.floor(at / GRID);
    const neighbors = [
      x > 0 ? at - 1 : -1,
      x < GRID - 1 ? at + 1 : -1,
      y > 0 ? at - GRID : -1,
      y < GRID - 1 ? at + GRID : -1,
    ];
    for (const next of neighbors) {
      if (next !== -1 && board[next] === 1 && piece[next] === 0) {
        piece[next] = 1;
        todo.push(next);
      }
    }
  }
  return piece;
}

// Step 3: walk along the edge with the item always on the right hand, until
// we're back where we started. Holes inside the item are never visited.
function walkEdge(piece: Uint8Array): Point[] {
  const isItem = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < GRID && y < GRID && piece[y * GRID + x] === 1;

  // The first item square from the top: its top-left corner is on the edge
  const first = piece.indexOf(1);
  const startX = first % GRID;
  const startY = Math.floor(first / GRID);

  // Directions: 0 right, 1 down, 2 left, 3 up
  const stepX = [1, 0, -1, 0];
  const stepY = [0, 1, 0, -1];
  // Standing on a corner and facing a direction: the squares ahead of us, on
  // the left and on the right (as steps from that corner)
  const leftX = [0, 0, -1, -1];
  const leftY = [-1, 0, 0, -1];
  const rightX = [0, -1, -1, 0];
  const rightY = [0, 0, -1, -1];

  const points: Point[] = [];
  let x = startX;
  let y = startY;
  let facing = 0;
  do {
    points.push({ x: x, y: y });
    x = x + stepX[facing];
    y = y + stepY[facing];
    // At the next corner: nothing on the right = turn right; something on
    // the left = turn left; otherwise straight on
    if (!isItem(x + rightX[facing], y + rightY[facing])) {
      facing = (facing + 1) % 4;
    } else if (isItem(x + leftX[facing], y + leftY[facing])) {
      facing = (facing + 3) % 4;
    }
  } while (!(x === startX && y === startY && facing === 0));
  return points;
}

// Each point becomes the average of itself and its neighbors, so the stairs
// of the squares turn into a soft line
function smooth(points: Point[]): Point[] {
  const count = points.length;
  return points.map((_, i) => {
    let x = 0;
    let y = 0;
    for (let k = -SMOOTH; k <= SMOOTH; k++) {
      const near = points[(i + k + count) % count]; // the line is a ring: after the last comes the first
      x = x + near.x;
      y = y + near.y;
    }
    return { x: x / (SMOOTH * 2 + 1), y: y / (SMOOTH * 2 + 1) };
  });
}

// "M x y L x y … Z" = go there, draw a line to each point, close the ring.
// Every second point is enough. Kept 1 away from the picture's own edge, so
// the line isn't cut in half there.
function toPath(points: Point[]): string {
  const place = (value: number) => Math.min(99, Math.max(1, (value * 100) / GRID)).toFixed(1);
  const parts: string[] = [];
  for (let i = 0; i < points.length; i += 2) {
    parts.push(`${place(points[i].x)} ${place(points[i].y)}`);
  }
  return "M" + parts.join("L") + "Z";
}
