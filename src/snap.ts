// Snap to identify: turn a photo into 1024 numbers (an "embedding") that
// describe how it looks, and compare embeddings to find similar photos.
//
// The model (assets/models/snap-embedder.tflite) is Google's MediaPipe image
// embedder, MobileNet V3 small, Apache 2.0. It takes a 224 × 224 color
// picture with every pixel value between 0 and 1, and gives back 1024 numbers.
//
// The model needs native code (react-native-fast-tflite), so this only works
// in the Sarry Dev build and real builds, NOT in Expo Go.
import Constants, { ExecutionEnvironment } from "expo-constants";
import { SQLiteDatabase } from "expo-sqlite";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { decode } from "jpeg-js";
// `import type` only brings in the TYPE (for TypeScript). It adds no code,
// so it's safe even in Expo Go.
import type { TfliteModel } from "react-native-fast-tflite";

import {
  addSnapPhoto,
  deleteSnapPhoto,
  getLearnedSnapPhotos,
  getProductById,
  getSalesAroundThisHour,
  getSnapPhotosForMatching,
  Product,
  setSnapEmbedding,
  SnapPhotoForMatching,
} from "@/db";
import { deletePhotoFile, photoUri, savePhotoBytes } from "@/photos";

const SIZE = 224; // the model's picture size
// Camera pictures (Snap button + hands-free) keep only the middle part, about
// where the aiming frame is, so the item fills the picture like in my Snap
// photos (close-ups). 0.65 = the middle 65% of the picture's short side.
export const CAMERA_ZOOM = 0.65;

// True in Expo Go: the model library isn't inside it
export function snapNeedsDevBuild(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

// The model is loaded once and kept here (loading takes a moment)
let loadedModel: TfliteModel | null = null;

export async function loadSnapModel(): Promise<TfliteModel> {
  if (loadedModel !== null) {
    return loadedModel;
  }
  if (snapNeedsDevBuild()) {
    throw new Error("Snap needs the Sarry Dev build. It can't run in Expo Go.");
  }
  // `require` here (not `import` at the top): the library starts its native
  // part the moment it's loaded, which would crash Expo Go. This way it's
  // only loaded when Snap is actually used.
  const tflite = require("react-native-fast-tflite");
  loadedModel = await tflite.loadTensorflowModel(require("../assets/models/snap-embedder.tflite"), []);
  return loadedModel as TfliteModel;
}

// What embedImage gives back: the 1024 numbers, and the small 224 × 224
// copy of the picture it made (kept when Snap learns from a sale)
export type EmbeddedImage = {
  embedding: Float32Array;
  smallUri: string;
};

// A picture's width and height, when we already know them
export type PictureSize = {
  width: number;
  height: number;
};

// Photo file (its full uri) → 1024 numbers.
// Steps: shrink to 224 × 224 → read the JPEG's pixels → divide each by 255
// → run the model → make the length 1 (see `similarity` below).
// `knownSize`: the picture's size if we already know it (the camera tells
// us), which saves reading the whole picture once just to measure it.
// `zoom`: keep only the middle part of the square (1 = all of it).
export async function embedImage(uri: string, knownSize?: PictureSize, zoom: number = 1): Promise<EmbeddedImage> {
  const model = await loadSnapModel();

  // 1. Cut out the middle square (a camera picture is taller than wide;
  //    Snap photos are already square), then shrink it to 224 × 224.
  let width: number;
  let height: number;
  if (knownSize !== undefined) {
    width = knownSize.width;
    height = knownSize.height;
  } else {
    const original = await ImageManipulator.manipulate(uri).renderAsync();
    width = original.width;
    height = original.height;
  }
  const side = Math.round(Math.min(width, height) * zoom);
  const context = ImageManipulator.manipulate(uri);
  if (width !== height || zoom < 1) {
    context.crop({
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
      width: side,
      height: side,
    });
  }
  context.resize({ width: SIZE, height: SIZE });
  const image = await context.renderAsync();
  const small = await image.saveAsync({ compress: 1, format: SaveFormat.JPEG });

  // 2. The JPEG file's bytes → pixels. formatAsRGBA: false = 3 numbers per
  //    pixel (red, green, blue), each 0–255, row by row.
  const jpegBytes = await new File(small.uri).bytes();
  const pixels = decode(jpegBytes, { useTArray: true, formatAsRGBA: false });

  // 3. A Float32Array is a list of decimal numbers stored in a block of raw
  //    bytes (an ArrayBuffer). The model reads that block directly.
  const input = new Float32Array(SIZE * SIZE * 3);
  for (let i = 0; i < input.length; i++) {
    input[i] = pixels.data[i] / 255;
  }

  const embedding = await runModel(model, input);
  return { embedding: embedding, smallUri: small.uri };
}

// The model part: pixel numbers in, 1024 numbers (length 1) out
async function runModel(model: TfliteModel, input: Float32Array): Promise<Float32Array> {
  // It takes a list of byte blocks and gives back a list (this model has one
  // input and one output). `await`: the work happens off the main thread,
  // so the screen doesn't freeze.
  const outputs = await model.run([input.buffer as ArrayBuffer]);
  // .slice() = make our OWN copy. The library reuses the same block of
  // memory for every run, so without a copy, the next photo would overwrite
  // this one's numbers (every photo then looked 100% alike: all 1.00).
  const embedding = new Float32Array(outputs[0]).slice();

  // Make the list's "length" 1 (divide by its size). Then comparing two
  // photos is just multiplying and adding (see similarity).
  let sumOfSquares = 0;
  for (let i = 0; i < embedding.length; i++) {
    sumOfSquares = sumOfSquares + embedding[i] * embedding[i];
  }
  const size = Math.sqrt(sumOfSquares);
  if (size > 0) {
    for (let i = 0; i < embedding.length; i++) {
      embedding[i] = embedding[i] / size;
    }
  }
  return embedding;
}

// Just the numbers (the Snap test and saving a new Snap photo use this)
export async function embedPhoto(uri: string): Promise<Float32Array> {
  const result = await embedImage(uri);
  return result.embedding;
}

// How alike two photos look: 1 = the same, around 0 = nothing alike.
// (Called "cosine similarity". Because both lists have length 1, it's
// just: multiply the numbers pair by pair and add them all up.)
export function similarity(a: Float32Array, b: Float32Array): number {
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    total = total + a[i] * b[i];
  }
  return total;
}

// ─── Saving embeddings, and finding the best products for a snap ────

// Below this, Sarry isn't sure (from the first phone test: right product
// about 0.6, wrong ones 0.1 to 0.26). Check again with more products.
export const SNAP_SURE = 0.35;
// Auto-sell (Settings, off by default) only when the best is at least this
// good AND this far ahead of number 2: a "clear winner"
export const SNAP_AUTO_SCORE = 0.5;
export const SNAP_AUTO_LEAD = 0.2;
// Habit tie-breaker: at most this much is added to a product's score when
// it's often sold around this hour (enough to break a near tie, never more)
export const HABIT_BONUS = 0.04;
// Snap learns from sales: at most this many learned photos per product
// (the oldest goes when a new one comes). Photos you took yourself stay.
export const LEARNED_MAX = 7;

// Float32Array → bytes for SQLite. Each number is 4 bytes, so 1024 numbers
// = 4096 bytes. A Uint8Array "view" reads the same memory byte by byte.
export function embeddingToBytes(embedding: Float32Array): Uint8Array {
  return new Uint8Array(embedding.buffer, embedding.byteOffset, embedding.byteLength);
}

// Bytes from SQLite → Float32Array. .slice() first: a copy that starts at
// the beginning of its own memory, which a Float32Array needs.
export function bytesToEmbedding(bytes: Uint8Array): Float32Array {
  return new Float32Array(bytes.slice().buffer);
}

// Every Snap photo's numbers, kept in memory by photo id, so a snap doesn't
// read and convert them from the database each time. (A Map is like an
// object, but its keys can be numbers and looking things up is quick.)
const embeddingCache = new Map<number, Float32Array>();

// The numbers for one saved photo: from memory, else from the database,
// else read the photo with the model now (once) and save them
async function photoEmbedding(db: SQLiteDatabase, photo: SnapPhotoForMatching): Promise<Float32Array> {
  const cached = embeddingCache.get(photo.id);
  if (cached !== undefined) {
    return cached;
  }
  let embedding: Float32Array;
  if (photo.embedding !== null) {
    embedding = bytesToEmbedding(photo.embedding);
  } else {
    embedding = await embedPhoto(photoUri(photo.file));
    await setSnapEmbedding(db, photo.id, embeddingToBytes(embedding));
  }
  embeddingCache.set(photo.id, embedding);
  return embedding;
}

// Read one saved Snap photo with the model and keep its numbers
export async function saveSnapEmbedding(db: SQLiteDatabase, photoId: number, file: string) {
  const embedding = await embedPhoto(photoUri(file));
  await setSnapEmbedding(db, photoId, embeddingToBytes(embedding));
  embeddingCache.set(photoId, embedding);
}

// Get Snap ready while the camera screen opens, so the first snap is quick:
// load the model, run it once on a blank picture (the first run is always
// the slowest), and fill the memory cache. Call it WITHOUT await.
let preparing: Promise<void> | null = null;

export function prepareSnap(db: SQLiteDatabase): Promise<void> {
  if (preparing === null) {
    preparing = (async () => {
      const model = await loadSnapModel();
      await runModel(model, new Float32Array(SIZE * SIZE * 3));
      const photos = await getSnapPhotosForMatching(db);
      for (const photo of photos) {
        await photoEmbedding(db, photo);
      }
    })();
    // If it failed, the next call tries again
    preparing.catch((error) => {
      console.log("Couldn't get Snap ready:", error);
      preparing = null;
    });
  }
  return preparing;
}

// One product's score for a snap
export type SnapMatch = {
  productId: number;
  score: number; // 0 to 1: its MOST alike Snap photo, + the habit bonus
};

// A new photo (uri) → products, most alike first, plus the snap's own
// numbers and small picture (to learn from it after the sale).
export async function findSnapMatches(
  db: SQLiteDatabase,
  uri: string,
  knownSize?: PictureSize
): Promise<{ matches: SnapMatch[]; snap: EmbeddedImage }> {
  const snap = await embedImage(uri, knownSize, knownSize !== undefined ? CAMERA_ZOOM : 1);
  return { matches: await scoreSnap(db, snap.embedding), snap: snap };
}

// A snap's numbers → every product's score, most alike first
async function scoreSnap(db: SQLiteDatabase, snapEmbedding: Float32Array): Promise<SnapMatch[]> {
  const photos = await getSnapPhotosForMatching(db);

  // Each product's best score: { 12: 0.61, 15: 0.2 }
  const best: Record<number, number> = {};
  for (const photo of photos) {
    const embedding = await photoEmbedding(db, photo);
    const score = similarity(snapEmbedding, embedding);
    const current = best[photo.productId];
    if (current === undefined || score > current) {
      best[photo.productId] = score;
    }
  }

  // Habit tie-breaker: a small bonus for what's usually sold at this hour.
  // { 12: 30, 15: 4 } = how many were sold around this hour lately
  const habits = await getSalesAroundThisHour(db);
  let mostSold = 0;
  for (const id of Object.keys(habits)) {
    mostSold = Math.max(mostSold, habits[Number(id)]);
  }

  // Turn { id: score } into a list and sort it, biggest score first.
  // Object.keys gives the ids as TEXT, so Number(...) makes them numbers again.
  const matches: SnapMatch[] = [];
  for (const id of Object.keys(best)) {
    const productId = Number(id);
    const sold = habits[productId] ?? 0;
    const bonus = mostSold > 0 ? HABIT_BONUS * (sold / mostSold) : 0;
    matches.push({ productId: productId, score: best[productId] + bonus });
  }
  matches.sort((a, b) => b.score - a.score);
  return matches;
}

// The Snap choices: the best 3 products, and how sure Sarry is
export type SnapChoice = {
  product: Product;
  score: number;
};

export type SnapResult = {
  choices: SnapChoice[]; // empty = no Snap photos saved yet
  sure: boolean; // false = even the best is below SNAP_SURE
  clearWinner: boolean; // true = good enough to auto-sell (if that's on)
  snap: EmbeddedImage; // the snap itself, to learn from after a sale
};

export async function findTopSnapProducts(
  db: SQLiteDatabase,
  uri: string,
  knownSize?: PictureSize
): Promise<SnapResult> {
  const found = await findSnapMatches(db, uri, knownSize);
  return await resultFor(db, found.matches, found.snap);
}

// Scores → the top 3 products and how sure Sarry is
async function resultFor(db: SQLiteDatabase, matches: SnapMatch[], snap: EmbeddedImage): Promise<SnapResult> {
  const choices: SnapChoice[] = [];
  for (const match of matches) {
    if (choices.length === 3) {
      break;
    }
    const product = await getProductById(db, match.productId);
    if (product !== null) {
      choices.push({ product: product, score: match.score });
    }
  }
  const first = choices.length > 0 ? choices[0].score : 0;
  const second = choices.length > 1 ? choices[1].score : 0;
  return {
    choices: choices,
    sure: choices.length > 0 && first >= SNAP_SURE,
    clearWinner: first >= SNAP_AUTO_SCORE && first - second >= SNAP_AUTO_LEAD,
    snap: snap,
  };
}

// The right product was tapped after a snap: keep that snap as one more
// reference photo ("learned"), so Snap gets better with every sale.
// Keeps at most LEARNED_MAX learned photos per product (the oldest goes).
// Never throws: learning is a bonus, and a sale must never fail because of it.
export async function learnFromSnap(db: SQLiteDatabase, productId: number, snap: EmbeddedImage) {
  try {
    const bytes = await new File(snap.smallUri).bytes();
    const fileName = "snap-" + Date.now() + ".jpg";
    savePhotoBytes(fileName, bytes);
    const photoId = await addSnapPhoto(db, productId, fileName, true);
    await setSnapEmbedding(db, photoId, embeddingToBytes(snap.embedding));
    embeddingCache.set(photoId, snap.embedding);

    // Too many learned photos: remove the oldest ones (row + file)
    const learned = await getLearnedSnapPhotos(db, productId);
    const extra = learned.length - LEARNED_MAX;
    for (let i = 0; i < extra; i++) {
      await deleteSnapPhoto(db, learned[i].id);
      deletePhotoFile(learned[i].file);
      embeddingCache.delete(learned[i].id);
    }
  } catch (error) {
    console.log("Snap couldn't learn from this sale:", error);
  }
}

// ─── Hands-free Snap: recognize an item without tapping Snap ─────────
//
// The scanner takes a small picture about every second (when it sees no
// barcode) and hands it to look(). look() decides, from picture to picture:
//   1. "Changed, then still": only a picture that looks like the one before
//      (someone holds the item still) is checked. Passing hands are ignored.
//   2. The empty counter learns itself: a still picture that matches no
//      product is remembered as the background and skipped quickly next time.
//   3. One per item: after an item is registered (or its choices shown),
//      nothing happens until the picture changes (the item is taken away).
// What it gives back:
//   "nothing" → keep looking
//   "sell"    → a clear match: register it right away (Undo is there)
//   "choose"  → sure, but close to number 2: show the 3 choices
// Every answer also has a `note`: why, in a few words (the live readout
// under the camera in Sarry Dev, to tune the numbers with real use).
export type HandsFreeLook =
  | { kind: "nothing"; note: string }
  | { kind: "sell"; result: SnapResult; note: string }
  | { kind: "choose"; result: SnapResult; note: string };

// Two pictures at least this alike = "the same scene" (held still / still
// there). Below CHANGED = "something changed" (the item was taken away).
// Only a scene whose best match is below BACKGROUND_MAX counts as the empty
// counter (so an item that scores low is never mistaken for it).
// First guesses: the readout shows the real numbers to tune them.
const STILL = 0.9;
const CHANGED = 0.85;
const BACKGROUND_MAX = 0.2;

// "Egg 0.41 · Bread 0.22" for the readout
function scoresNote(result: SnapResult): string {
  const parts: string[] = [];
  for (const choice of result.choices.slice(0, 2)) {
    parts.push(choice.product.name + " " + choice.score.toFixed(2));
  }
  return parts.join(" · ");
}

// A class = a blueprint for an object that keeps its own values (here:
// what the last pictures looked like) between calls. Each camera screen
// makes ONE with `new HandsFreeSnap()` and keeps it in a ref.
export class HandsFreeSnap {
  private previous: Float32Array | null = null; // the picture before this one
  private background: Float32Array | null = null; // the empty counter
  private handled: Float32Array | null = null; // the item just registered

  async look(db: SQLiteDatabase, uri: string, size: PictureSize): Promise<HandsFreeLook> {
    const snap = await embedImage(uri, size, CAMERA_ZOOM);
    const now = snap.embedding;
    const before = this.previous;
    this.previous = now;

    // 3. Still the item we just handled? Wait until it's taken away.
    if (this.handled !== null) {
      if (similarity(now, this.handled) >= CHANGED) {
        return { kind: "nothing", note: "done · take it away for the next one" };
      }
      this.handled = null;
    }

    // 1. Only a still picture (like the one before) is checked
    if (before === null) {
      return { kind: "nothing", note: "looking..." };
    }
    const stillness = similarity(now, before);
    if (stillness < STILL) {
      return { kind: "nothing", note: "moving (" + stillness.toFixed(2) + ")" };
    }

    // 2. The empty counter again: nothing to do (and no database work)
    if (this.background !== null && similarity(now, this.background) >= STILL) {
      return { kind: "nothing", note: "empty counter" };
    }

    const result = await resultFor(db, await scoreSnap(db, now), snap);
    if (result.choices.length === 0) {
      return { kind: "nothing", note: "no Snap photos yet" };
    }
    const best = result.choices[0].score;
    if (best < BACKGROUND_MAX) {
      this.background = now; // clearly nothing: remember the empty counter
      return { kind: "nothing", note: "empty counter? " + scoresNote(result) };
    }
    if (!result.sure) {
      return { kind: "nothing", note: "not sure: " + scoresNote(result) };
    }
    this.handled = now;
    if (result.clearWinner) {
      return { kind: "sell", result: result, note: "clear: " + scoresNote(result) };
    }
    return { kind: "choose", result: result, note: "close: " + scoresNote(result) };
  }
}
