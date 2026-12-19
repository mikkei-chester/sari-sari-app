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
import { Asset } from "expo-asset";
import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { decode, encode } from "jpeg-js";
// `import type` only brings in the TYPE (for TypeScript). It adds no code,
// so it's safe even in Expo Go.
import type { TfliteModel } from "react-native-fast-tflite";

import {
  addNothingPhoto,
  addSnapPhoto,
  deleteSnapPhoto,
  getAllSnapTrust,
  getLearnedSnapPhotos,
  getNothingPhotos,
  getProductById,
  getSalesAroundThisHour,
  getSetting,
  getSnapLibrarySignature,
  getSnapPhotos,
  getSnapPhotosForMatching,
  Product,
  NothingPhoto,
  setNothingEmbedding,
  setSetting,
  setSnapEmbedding,
  setSnapTrust,
  SnapPhotoForMatching,
} from "@/db";
import { deletePhotoFile, photoUri, savePhotoBytes } from "@/photos";
import { logError } from "@/errorLog";
import { areMixedUp, learnedPhotoToDrop, Mixups, mixupsAfterPick } from "@/snapLearning";
import { snapLibraryChanged, snapLibraryVersion } from "@/snapLibraryVersion";

const SIZE = 224; // the model's picture size

// True in Expo Go: the model library isn't inside it
export function snapNeedsDevBuild(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

// The model is loaded once and kept here (loading takes a moment)
let loadedModel: TfliteModel | null = null;
// Why it couldn't load. Trying again on every camera frame (many per second)
// wouldn't help, and only slows the phone down.
let modelError: unknown = null;

export async function loadSnapModel(): Promise<TfliteModel> {
  if (loadedModel !== null) {
    return loadedModel;
  }
  if (modelError !== null) {
    throw modelError;
  }
  if (snapNeedsDevBuild()) {
    throw new Error("Snap needs the Sarry Dev build. It can't run in Expo Go.");
  }
  // `require` here (not `import` at the top): the library starts its native
  // part the moment it's loaded, which would crash Expo Go. This way it's
  // only loaded when Snap is actually used.
  const tflite = require("react-native-fast-tflite");
  try {
    // Copied to a real file first. In a real APK the model is only a resource
    // name ("assets_models_snapembedder"), which the library can't open; in
    // Sarry Dev it comes from the computer, so the problem doesn't show there.
    // See vault/05 Bugs/no protocol assets_models_snapembedder.md
    const asset = await Asset.fromModule(require("../assets/models/snap-embedder.tflite")).downloadAsync();
    if (asset.localUri === null) {
      throw new Error("The Snap model file couldn't be opened.");
    }
    loadedModel = await tflite.loadTensorflowModel({ url: asset.localUri }, []);
  } catch (error) {
    modelError = error;
    throw error;
  }
  return loadedModel as TfliteModel;
}

// What embedImage gives back: the 1024 numbers, the small 224 × 224 copy of
// the picture it made (kept when Snap learns from a sale), and how sharp it is
export type EmbeddedImage = {
  embedding: Float32Array;
  smallUri: string; // "" for a live camera frame (no file; see `pixels`)
  sharpness: number; // bigger = sharper (see sharpnessOf)
  pixels?: Uint8Array; // a live frame's 224 × 224 RGB pixels (to save it when learning)
};

// A picture's width and height, when we already know them
export type PictureSize = {
  width: number;
  height: number;
};

// Photo file (its full uri) → 1024 numbers.
// Steps: cut the middle square → shrink to 224 × 224 → read the JPEG's
// pixels → divide each by 255 → run the model → make the length 1.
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

  const result = await embedPixels(pixels.data, model);
  return { ...result, smallUri: small.uri, pixels: undefined };
}

// 224 × 224 RGB pixels (3 numbers per pixel, 0–255) → 1024 numbers
// measureSharpness = false skips the sharpness check (only the main crop of
// a live frame needs it; the check is a lot of work in JavaScript)
async function embedPixels(rgb: Uint8Array, model: TfliteModel, measureSharpness = true): Promise<EmbeddedImage> {
  // A Float32Array is a list of decimal numbers stored in a block of raw
  // bytes (an ArrayBuffer). The model reads that block directly.
  const input = new Float32Array(SIZE * SIZE * 3);
  for (let i = 0; i < input.length; i++) {
    input[i] = rgb[i] / 255;
  }
  const embedding = await runModel(model, input);
  const sharpness = measureSharpness ? sharpnessOf(rgb) : 0;
  return { embedding: embedding, smallUri: "", sharpness: sharpness, pixels: rgb };
}

// How sharp a 224 × 224 picture is. On a sharp edge, a pixel is very
// different from its 4 neighbours; on a blurry one they fade into each other.
// So: for every pixel, (4 × itself − the 4 neighbours), in grey; the spread
// (variance) of those numbers is big for sharp pictures, small for blurry
// ones. (Professionals call it "variance of the Laplacian".)
function sharpnessOf(rgb: Uint8Array): number {
  const grey = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
  }
  let sum = 0;
  let sumOfSquares = 0;
  let count = 0;
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      const i = y * SIZE + x;
      const edge = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - SIZE] - grey[i + SIZE];
      sum = sum + edge;
      sumOfSquares = sumOfSquares + edge * edge;
      count = count + 1;
    }
  }
  const mean = sum / count;
  return sumOfSquares / count - mean * mean;
}

// The model part: pixel numbers in, 1024 numbers (length 1) out
async function runModel(model: TfliteModel, input: Float32Array): Promise<Float32Array> {
  const startedAt = Date.now();
  // It takes a list of byte blocks and gives back a list (this model has one
  // input and one output). `await`: the work happens off the main thread,
  // so the screen doesn't freeze.
  const outputs = await model.run([input.buffer as ArrayBuffer]);
  // .slice() = make our OWN copy. The library reuses the same block of
  // memory for every run, so without a copy, the next photo would overwrite
  // this one's numbers (every photo then looked 100% alike: all 1.00).
  const embedding = new Float32Array(outputs[0]).slice();
  times.model = Date.now() - startedAt;
  return normalize(embedding);
}

// ─── Speed numbers (Sarry Dev readout) ───────────────────────────────
// How long the last live frame took, step by step, in ms:
//   handOff: camera thread → the app's JavaScript
//   prepare: turn upright, cut out the box, sharpness (in JavaScript)
//   model:   the Snap model itself
//   compare: scoring against every product's photos
//   onThread: true = the model ran on the camera's thread (LiveScanner)
const times = { handOff: 0, prepare: 0, model: 0, compare: 0, onThread: false };

// "camera thread · hand-off 12 · prep 9 · model 31 · compare 2 ms"
export function timesNote(): string {
  return (
    (times.onThread ? "camera thread" : "app thread") +
    " · hand-off " + times.handOff +
    " · prep " + times.prepare +
    " · model " + times.model +
    " · compare " + times.compare + " ms"
  );
}

// Make a list's "length" 1 (divide by its size). Then comparing two photos
// is just multiplying and adding (see similarity).
function normalize(list: Float32Array): Float32Array {
  let sumOfSquares = 0;
  for (let i = 0; i < list.length; i++) {
    sumOfSquares = sumOfSquares + list[i] * list[i];
  }
  const size = Math.sqrt(sumOfSquares);
  if (size > 0) {
    for (let i = 0; i < list.length; i++) {
      list[i] = list[i] / size;
    }
  }
  return list;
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

// A product's "average look": all its photos' numbers added up, then made
// length 1 again (professionals call it the "centroid" or "prototype")
export function averageLook(embeddings: Float32Array[]): Float32Array {
  const total = new Float32Array(embeddings[0].length);
  for (const embedding of embeddings) {
    for (let i = 0; i < total.length; i++) {
      total[i] = total[i] + embedding[i];
    }
  }
  return normalize(total);
}

// ─── Camera pictures: 3 crops ────────────────────────────────────────

// A camera picture is looked at 3 ways: the middle 50%, 65% and 80% of its
// short side, so a small item (one candy) and a big one (a bag of rice) both
// fill one of them. For each product the best of the 3 counts.
export const CAMERA_CROPS = [0.5, 0.65, 0.8];

export type CameraLook = {
  crops: EmbeddedImage[]; // one per CAMERA_CROPS
  main: EmbeddedImage; // the 65% crop: kept when Snap learns, used for "still?"
};

// Camera picture → its 3 crops. To keep it quick, the big picture is
// shrunk ONCE (the 80% middle, at 448 × 448); the 3 crops come from that.
export async function embedCamera(uri: string, size: PictureSize): Promise<CameraLook> {
  const widest = CAMERA_CROPS[CAMERA_CROPS.length - 1];
  const side = Math.round(Math.min(size.width, size.height) * widest);
  const context = ImageManipulator.manipulate(uri);
  context.crop({
    originX: Math.floor((size.width - side) / 2),
    originY: Math.floor((size.height - side) / 2),
    width: side,
    height: side,
  });
  context.resize({ width: SIZE * 2, height: SIZE * 2 });
  const image = await context.renderAsync();
  const base = await image.saveAsync({ compress: 0.95, format: SaveFormat.JPEG });
  const baseSize = { width: SIZE * 2, height: SIZE * 2 };

  const crops: EmbeddedImage[] = [];
  for (const crop of CAMERA_CROPS) {
    crops.push(await embedImage(base.uri, baseSize, crop / widest));
  }
  return { crops: crops, main: crops[1] };
}

// ─── Live camera frames (VisionCamera, src/components/LiveScanner.tsx) ──

// The live camera hands over its frames as a LIVE_SIZE × LIVE_SIZE square of
// RGB pixels: the middle of the picture, its full short side, already
// shrunk on the phone's graphics chip.
export const LIVE_SIZE = 448;

export type CameraOrientation = "up" | "right" | "down" | "left";

// Two ways a frame arrives:
//   - the model already ran on the camera's thread: `embedding` is set and
//     `pixels` is just the box (MODEL_SIZE × MODEL_SIZE × 3, upright)
//   - the older way (embedding null): `pixels` is the whole LIVE_SIZE ×
//     LIVE_SIZE square, and the model runs here
export type LiveFrame = {
  pixels: Uint8Array; // red, green, blue for each pixel (see above for the size)
  embedding: Float32Array | null; // the model's 1024 numbers, if it already ran
  modelMs: number; // how long the model took on the camera thread
  orientation: CameraOrientation; // which way is up in the frame
  mirrored: boolean; // the front camera's frames can be mirrored
  manual: boolean; // true = the Snap pill was tapped (not hands-free)
  sentAt: number; // when the camera thread sent it (Date.now(), for the speed numbers)
};

// The model's picture size, and the size the camera thread shrinks the
// frame's middle square to, so that its middle MODEL_SIZE square is exactly
// the box (224 / 0.65 = about 345)
export const MODEL_SIZE = SIZE;

// The "hold it here" box on the live camera: the middle SNAP_BOX of the
// frame's short side. Snap only looks inside it (LiveScanner draws it).
// Before (until 2026-10-29) it looked at 3 sizes (50 / 65 / 80%): 3 model
// runs per frame, with more counter and hands in the picture.
export const SNAP_BOX = 0.65;
export const BOX_RESIZE = Math.round(SIZE / SNAP_BOX);

// Turn a square of pixels upright (and un-mirror it), so it matches my Snap
// photos. "right" = the top of the scene is on the frame's right side.
// (The camera is asked to deliver upright frames already; this is in case
// a phone doesn't.)
function uprightSquare(src: Uint8Array, size: number, orientation: CameraOrientation, mirrored: boolean): Uint8Array {
  if (orientation === "up" && !mirrored) {
    return src;
  }
  const out = new Uint8Array(src.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Where in the frame is the upright picture's (x, y)?
      let sx = x;
      let sy = y;
      if (orientation === "right") {
        sx = size - 1 - y;
        sy = x;
      } else if (orientation === "down") {
        sx = size - 1 - x;
        sy = size - 1 - y;
      } else if (orientation === "left") {
        sx = y;
        sy = size - 1 - x;
      }
      if (mirrored) {
        sx = size - 1 - sx;
      }
      const to = (y * size + x) * 3;
      const from = (sy * size + sx) * 3;
      out[to] = src[from];
      out[to + 1] = src[from + 1];
      out[to + 2] = src[from + 2];
    }
  }
  return out;
}

// The middle `fraction` of a square of pixels, shrunk (or kept) to 224 × 224.
// Each new pixel is the average of the 4 nearest old ones, weighted by how
// near they are ("bilinear"), so it stays smooth instead of blocky.
function cropTo224(src: Uint8Array, size: number, fraction: number): Uint8Array {
  const out = new Uint8Array(SIZE * SIZE * 3);
  const cropSide = size * fraction;
  const start = (size - cropSide) / 2;
  const step = cropSide / SIZE;
  // Every row uses the same columns, so work them out once (not per row):
  // where each new column's 2 old pixels start (x0, x1) and the weight
  const startX0 = new Int32Array(SIZE);
  const startX1 = new Int32Array(SIZE);
  const weightX = new Float64Array(SIZE); // 64: exactly like a normal number
  for (let x = 0; x < SIZE; x++) {
    const fx = start + (x + 0.5) * step - 0.5;
    const x0 = Math.max(0, Math.min(size - 1, Math.floor(fx)));
    startX0[x] = x0 * 3;
    startX1[x] = Math.min(size - 1, x0 + 1) * 3;
    weightX[x] = Math.max(0, Math.min(1, fx - x0));
  }
  let to = 0;
  for (let y = 0; y < SIZE; y++) {
    const fy = start + (y + 0.5) * step - 0.5;
    const y0 = Math.max(0, Math.min(size - 1, Math.floor(fy)));
    const row0 = y0 * size * 3;
    const row1 = Math.min(size - 1, y0 + 1) * size * 3;
    const wy = Math.max(0, Math.min(1, fy - y0));
    for (let x = 0; x < SIZE; x++) {
      const wx = weightX[x];
      for (let c = 0; c < 3; c++) {
        const top = src[row0 + startX0[x] + c] * (1 - wx) + src[row0 + startX1[x] + c] * wx;
        const bottom = src[row1 + startX0[x] + c] * (1 - wx) + src[row1 + startX1[x] + c] * wx;
        out[to] = Math.round(top * (1 - wy) + bottom * wy);
        to = to + 1;
      }
    }
  }
  return out;
}

// A live frame (the older way), turned upright
function uprightFrame(frame: LiveFrame): Uint8Array {
  return uprightSquare(frame.pixels, LIVE_SIZE, frame.orientation, frame.mirrored);
}

// An upright frame → the box, read by the model (one crop)
async function embedBox(upright: Uint8Array): Promise<CameraLook> {
  const model = await loadSnapModel();
  const startedAt = Date.now();
  const box = await embedPixels(cropTo224(upright, LIVE_SIZE, SNAP_BOX), model);
  times.prepare = Date.now() - startedAt - times.model;
  return { crops: [box], main: box };
}

// A live frame → what's in the box (the Snap pill and hands-free use this)
export async function embedLiveFrame(frame: LiveFrame): Promise<CameraLook> {
  times.handOff = Math.max(0, Date.now() - frame.sentAt);
  if (frame.embedding === null) {
    times.onThread = false;
    return await embedBox(uprightFrame(frame));
  }
  // The model already ran on the camera's thread: only the sharpness is left
  times.onThread = true;
  times.model = frame.modelMs;
  const startedAt = Date.now();
  const box: EmbeddedImage = {
    embedding: normalize(frame.embedding), // our own copy, so changing it is fine
    smallUri: "",
    sharpness: sharpnessOf(frame.pixels),
    pixels: frame.pixels,
  };
  times.prepare = Date.now() - startedAt;
  return { crops: [box], main: box };
}

// Hands-free on the live camera (about 12 frames a second) doesn't wait for
// the item to be still: it decides when enough recent frames show the same
// item (blurry frames are skipped, they don't count either way).
// The waits are in TIME, not in frames: at 12 frames a second, 3 frames pass
// in a quarter of a second, too quick to be sure, and a slow phone sends
// fewer frames a second than a fast one.
// First guesses (2026-11-11): the Sarry Dev readout shows the real numbers.
//
// A sure frame stays in the vote for this long
const WINDOW_MS = 1000;
// To register an item: at least AGREE sure frames name it, they are more
// than half of the frames in the vote, and the first and the last of them
// are at least AGREE_MS apart (the item was seen for half a second, not
// just in a burst of 3 quick frames)
const AGREE = 3;
const AGREE_MS = 500;
// After an item is registered, it can't be registered again until it has
// been gone (empty box, a "nothing here" view, or a different sure item)
// for this long without a break. Before this was 3 frames (a quarter of a
// second), and a turned or half-covered item looked "gone" long enough to
// sell twice. Selling 2 of the same: take it out of the box, wait a second,
// put it back in.
const REARM_MS = 1000;

// Sarry Dev readout: what the frame Snap got looks like, to see that the
// camera really sends new pictures. light = average brightness (0–255),
// spread = how different the pixels are (about 0 = a blank, one-color frame).
// Both should change when the camera points somewhere else.
export function frameInfo(look: CameraLook): string {
  const numbers = frameLight(look);
  if (numbers === null) {
    return "photo";
  }
  return "light " + Math.round(numbers.light) + " · spread " + Math.round(numbers.spread);
}

// How bright the box is (light: 0 = black, 255 = white) and how much it
// changes from spot to spot (spread: low = a plain counter, high = lots of
// things or strong patterns). null = this look has no pixels.
export type FrameLight = { light: number; spread: number };

// First guesses for the Snap check-up's warnings (tune them with real
// readouts: Settings → Snap → Show Snap details shows "light · spread")
export const DARK_LIGHT = 60; // below this the box is too dark
export const BUSY_SPREAD = 70; // above this an "empty" counter is busy

export function frameLight(look: CameraLook): FrameLight | null {
  const pixels = look.main.pixels;
  if (pixels === undefined) {
    return null;
  }
  let sum = 0;
  let sumOfSquares = 0;
  let count = 0;
  // Every 16th pixel is plenty for a rough number
  for (let i = 0; i < pixels.length; i = i + 48) {
    const grey = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
    sum = sum + grey;
    sumOfSquares = sumOfSquares + grey * grey;
    count = count + 1;
  }
  const mean = sum / count;
  const spread = Math.sqrt(Math.max(0, sumOfSquares / count - mean * mean));
  return { light: mean, spread: spread };
}

// The Snap pill on the live camera: the 3 choices for one frame
export async function findTopForLook(db: SQLiteDatabase, look: CameraLook): Promise<SnapResult> {
  const matches = await scoreSnap(db, look.crops.map((crop) => crop.embedding));
  return await resultFor(db, matches, look.main);
}

// ─── The numbers Snap decides with (tunable) ─────────────────────────

// These start as my first guesses; Snap test → Calibrate works out better
// ones from the store's own photos and saves them in settings.
//   sure:      below this, Sarry isn't sure (ignored / "Not sure")
//   autoScore: a "clear winner" is at least this good ...
//   autoLead:  ... and at least this far ahead of number 2
//   mixAverage: also compare with each product's average look
//   nothingLead: a product must beat "Not an item" by at least this much,
//              else the view is "nothing" (a hand, the counter, a face)
//   tapLead:   after a TAP on Snap, number 1 sells when it's sure and at
//              least this far ahead of number 2 (you aimed on purpose)
//   knownLead: hands-free, an item Snap has earned (snapKnows) sells when
//              it's sure and at least this far ahead of number 2. Stricter
//              than tapLead: nobody aimed, so a near tie must still ask
// All the leads compare RAW scores (no habit bonus): the bonus only orders
// the choices, it never decides a sale by itself.
export type SnapTuning = {
  sure: number;
  autoScore: number;
  autoLead: number;
  mixAverage: boolean;
  nothingLead: number;
  tapLead: number;
  knownLead: number;
};

// mixAverage on: Mikkei's accuracy test got 26 of 30 with it, 25 without.
// nothingLead, tapLead and knownLead are first guesses (2026-11-11): the
// Sarry Dev readout shows the scores to tune them.
export const DEFAULT_TUNING: SnapTuning = {
  sure: 0.35,
  autoScore: 0.5,
  autoLead: 0.2,
  mixAverage: true,
  nothingLead: 0.05,
  tapLead: 0.05,
  knownLead: 0.1,
};

// The numbers in use right now (loaded from settings by prepareSnap)
let tuning: SnapTuning = { ...DEFAULT_TUNING };

export function currentTuning(): SnapTuning {
  return tuning;
}

export async function loadSnapTuning(db: SQLiteDatabase) {
  const saved = await getSetting(db, "snap_tuning");
  if (saved !== null) {
    try {
      // { ...defaults, ...saved }: anything missing in the saved one keeps its default
      tuning = { ...DEFAULT_TUNING, ...(JSON.parse(saved) as Partial<SnapTuning>) };
    } catch {
      tuning = { ...DEFAULT_TUNING };
    }
  }
}

export async function saveSnapTuning(db: SQLiteDatabase, next: SnapTuning | null) {
  tuning = next === null ? { ...DEFAULT_TUNING } : next;
  await setSetting(db, "snap_tuning", next === null ? null : JSON.stringify(next));
}

// Habit tie-breaker: at most this much is kept NEXT TO a product's score
// (SnapMatch.bonus) when it's often sold around this hour. It only decides
// the ORDER of the choices (a near tie goes to the usual item); every
// safety check (nothing / sure / tap / clear / known) ignores it, so a
// busy hour can never turn a hand into a sale.
export const HABIT_BONUS = 0.04;
// Snap learns from sales: at most this many learned photos per product
// (then the least useful one goes: learnedPhotoToDrop). Photos you took yourself stay.
export const LEARNED_MAX = 7;
// Two items Snap has mixed up before (src/snapLearning.ts): it only sells one
// of them by itself when it's at least this far ahead of the other. Bigger
// than knownLead (0.1), smaller than autoLead (0.2). A first guess.
const MIXUP_LEAD = 0.15;
// Pictures less sharp than this are skipped by hands-free Snap (blurry or
// moving). A first guess: the readout under the camera shows the real values.
export const SHARP_MIN = 30;

// ─── Saving embeddings, and finding the best products for a snap ────

// Float32Array → bytes for SQLite. Each number is 4 bytes, so 1024 numbers
// = 4096 bytes. A Uint8Array "view" reads the same memory byte by byte.
export function embeddingToBytes(embedding: Float32Array): Uint8Array {
  return new Uint8Array(embedding.buffer, embedding.byteOffset, embedding.byteLength);
}

// Bytes from SQLite → Float32Array. .slice() first: a copy that starts at
// the beginning of its own memory, which a Float32Array needs.
// Gives back null when the bytes are not a good set of numbers (see checkedEmbedding).
export function bytesToEmbedding(bytes: Uint8Array): Float32Array | null {
  // 4 bytes per number: a wrong byte count means damaged or partly saved data
  if (bytes.length !== EMBEDDING_LENGTH * 4) {
    return null;
  }
  return checkedEmbedding(new Float32Array(bytes.slice().buffer));
}

// The model gives 1024 numbers per photo
const EMBEDDING_LENGTH = 1024;

// Is this a usable set of numbers? Right count, every number a real number
// (not NaN or Infinity), and not all zeros. If so, give it back with its
// length set to 1 again (normalize); if not, give back null.
function checkedEmbedding(list: Float32Array): Float32Array | null {
  if (list.length !== EMBEDDING_LENGTH) {
    return null;
  }
  let hasSomething = false;
  for (let i = 0; i < list.length; i++) {
    if (!Number.isFinite(list[i])) {
      return null;
    }
    if (list[i] !== 0) {
      hasSomething = true;
    }
  }
  if (!hasSomething) {
    return null;
  }
  return normalize(list);
}

// Photos that failed this app session (file missing, model couldn't read it,
// or bad numbers). Remembered so a live camera (about 12 frames a second)
// doesn't try the same broken photo again on every frame. Keys look like
// "p12" (a product photo) or "n12" (a "Not an item" photo). A Set is a list
// where each thing can only be in once.
const brokenPhotos = new Set<string>();

// How many photos Snap is skipping right now (for a Snap test screen)
export function snapPhotoProblems(): number {
  return brokenPhotos.size;
}

// Write down that a photo can't be used. Logs once per photo per session.
function markBroken(key: string, why: unknown) {
  brokenPhotos.add(key);
  console.log("Snap: skipping photo", key, why);
  logError("Snap skipped a photo (" + key + ")", why);
}

// Read a photo file with the model and check the numbers. Throws if the file
// is missing, the model fails, or the numbers are bad.
async function readCheckedPhoto(file: string): Promise<Float32Array> {
  const embedding = checkedEmbedding(await embedPhoto(photoUri(file)));
  if (embedding === null) {
    throw new Error("the model gave bad numbers");
  }
  return embedding;
}

// The habit numbers (getSalesAroundThisHour), kept in memory for a minute:
// hands-free Snap looks several times a second, and they barely change
let habitsCache: Record<number, number> = {};
let habitsReadAt = 0;
const HABITS_KEEP_MS = 60 * 1000;

async function habitsNow(db: SQLiteDatabase): Promise<Record<number, number>> {
  if (Date.now() - habitsReadAt > HABITS_KEEP_MS) {
    habitsCache = await getSalesAroundThisHour(db);
    habitsReadAt = Date.now();
  }
  return habitsCache;
}

// Every Snap photo's numbers, kept in memory by photo id, so a snap doesn't
// read and convert them from the database each time. (A Map is like an
// object, but its keys can be numbers and looking things up is quick.)
const embeddingCache = new Map<number, Float32Array>();

// The numbers for one saved photo: from memory, else from the database,
// else read the photo with the model now (once) and save them
// Gives back null (the photo is skipped) if its numbers are bad AND the photo
// can't be read again.
async function photoEmbedding(db: SQLiteDatabase, photo: SnapPhotoForMatching): Promise<Float32Array | null> {
  const cached = embeddingCache.get(photo.id);
  if (cached !== undefined) {
    return cached;
  }
  const key = "p" + photo.id;
  if (brokenPhotos.has(key)) {
    return null;
  }
  try {
    // Saved numbers that pass the check are used as they are
    let embedding: Float32Array | null = null;
    if (photo.embedding !== null) {
      embedding = bytesToEmbedding(photo.embedding);
    }
    // Missing or bad numbers: read the photo file again and save fresh ones
    if (embedding === null) {
      embedding = await readCheckedPhoto(photo.file);
      await setSnapEmbedding(db, photo.id, embeddingToBytes(embedding));
    }
    embeddingCache.set(photo.id, embedding);
    return embedding;
  } catch (error) {
    markBroken(key, error);
    return null;
  }
}

// Read one saved Snap photo with the model and keep its numbers
export async function saveSnapEmbedding(db: SQLiteDatabase, photoId: number, file: string) {
  const embedding = await readCheckedPhoto(file);
  await setSnapEmbedding(db, photoId, embeddingToBytes(embedding));
  embeddingCache.set(photoId, embedding);
  brokenPhotos.delete("p" + photoId);
  snapLibraryChanged(); // this photo's numbers may be new
}

// The same for the "Not an item" photos (their own table, so their own
// Map: a nothing photo and a product photo can have the same id)
const nothingCache = new Map<number, Float32Array>();

async function nothingEmbedding(db: SQLiteDatabase, photo: NothingPhoto): Promise<Float32Array | null> {
  const cached = nothingCache.get(photo.id);
  if (cached !== undefined) {
    return cached;
  }
  const key = "n" + photo.id;
  if (brokenPhotos.has(key)) {
    return null;
  }
  try {
    let embedding: Float32Array | null = null;
    if (photo.embedding !== null) {
      embedding = bytesToEmbedding(photo.embedding);
    }
    if (embedding === null) {
      embedding = await readCheckedPhoto(photo.file);
      await setNothingEmbedding(db, photo.id, embeddingToBytes(embedding));
    }
    nothingCache.set(photo.id, embedding);
    return embedding;
  } catch (error) {
    markBroken(key, error);
    return null;
  }
}

// ─── The Snap library: everything a snap is compared with, in memory ──
//
// The live camera scores about 12 frames a second. Before, every frame read
// ALL photo rows (with their 4 KB of numbers each) from the database, counted
// the "Not an item" photos, and worked out every product's average look again.
// Now that is done ONCE and kept here, until something changes.
//
// How it knows something changed (two ways, so a miss in one is caught by
// the other):
//   1. Whoever changes the data calls snapLibraryChanged()
//      (src/snapLibraryVersion.ts). The db.ts functions that add or delete
//      Snap photos and "Not an item" photos, and archive / bring back /
//      delete products, do it themselves; so do the functions below. The
//      library remembers the version it was built at.
//   2. Safety net: every LIBRARY_CHECK_MS it asks the database for a tiny
//      fingerprint (photo counts and newest ids, no BLOBs). A different
//      fingerprint means something changed behind our back: load again.
//
// Product details for the top 3 (stock, price) are NOT kept here: resultFor
// still calls getProductById, so what SnapResults shows is never old.

// One product's photos and its average look (worked out once, not per frame)
type LibraryProduct = {
  productId: number;
  // The photos Snap matches with: every usable OWN photo (taken by the
  // owner, doubtful or not) + the learned photos that passed the trust
  // check. Broken photos and doubtful learned photos are not in here.
  embeddings: Float32Array[];
  // averageLook of the TRUSTED photos only (used when tuning.mixAverage).
  // Falls back to all of `embeddings` when none of them is trusted.
  average: Float32Array;
};

// ─── Photo trust: is each photo really a picture of its product? ─────
//
// Learned photos come from sales, not from the owner. A sale tapped on the
// wrong tile, or a hand in the box, saves a photo that looks like ANOTHER
// product or like "Not an item". Such a photo pulls the product's average
// look the wrong way and can make Snap pick the wrong item later. So when
// the library is built, every photo gets a trust check (once, not per frame):
//
//   ownScore:     how alike it is to its product's OTHER OWN photos (best one).
//                 Own photos are the "anchors": the owner took them on purpose.
//                 Learned photos are never anchors, so a run of bad learned
//                 photos can't make each other look right.
//   otherScore:   how alike it is to the closest OWN photo of ANOTHER product.
//   nothingScore: how alike it is to the closest "Not an item" photo.
//
// A photo is DOUBTFUL when
//   - "looksLike":   otherScore + TRUST_LEAD > ownScore (another product is
//                    as close, or closer, than its own photos), or
//   - "likeNothing": nothingScore + tuning.nothingLead > ownScore (it would
//                    not even beat "Not an item" by the lead Snap demands).
// A photo with no anchor to compare with (its product has no OTHER own
// photo) can't be checked: it counts as trusted.
//
// What happens with a doubtful photo:
//   - LEARNED: left out of matching and of the average look. It stays in
//     the database (the product screen still shows it; the owner can remove
//     it), and a new own photo or a removed look-alike can bring it back
//     next time the library is built.
//   - OWN: the owner took it, so it's never dropped silently: it stays in
//     matching, but it's left out of the AVERAGE look, and the product
//     screen marks it ("Looks like Bread") so the owner can retake it.
//
// TRUST_LEAD is a first guess (2026-11-11): 0.02 means "within a hair of,
// or beyond, its own photos". A bit under COACH_LEAD (0.05), which only
// ADVISES "more sides help"; trust actually drops photos, so it's stricter
// about what counts as a look-alike. The Snap test screen shows what it
// flagged, to tune it.
const TRUST_LEAD = 0.02;

export type PhotoDoubt = "none" | "looksLike" | "likeNothing";

export type PhotoTrust = {
  photoId: number;
  productId: number;
  learned: boolean;
  ownScore: number | null; // null = no other own photo to compare with (not checked)
  otherScore: number | null; // the closest own photo of another product (null = no other product)
  otherId: number; // that product's id (-1 = none)
  nothingScore: number | null; // the closest "Not an item" photo (null = none saved)
  doubt: PhotoDoubt;
};

type SnapLibrary = {
  products: LibraryProduct[]; // lowest id first
  byId: Record<number, LibraryProduct>;
  nothing: Float32Array[]; // usable "Not an item" photos
  nothingCount: number; // how many "Not an item" photos are saved (broken ones too)
  trust: PhotoTrust[]; // every usable product photo's trust check
  version: number; // snapLibraryVersion() when loading started
  signature: string; // getSnapLibrarySignature() when loading started
};

// One photo while the library is being built (before trust is known)
type LibraryPhoto = {
  photoId: number;
  productId: number;
  learned: boolean;
  embedding: Float32Array;
};

// The best likeness between one photo and a list of photos (-1 = empty list)
function bestSimilarity(photo: Float32Array, others: Float32Array[]): number {
  let best = -1;
  for (const other of others) {
    best = Math.max(best, similarity(photo, other));
  }
  return best;
}

// The trust check for every photo (see "Photo trust" above).
// `own` = each product's own (not learned) photos, the anchors.
function checkTrust(
  photos: LibraryPhoto[],
  own: Record<number, LibraryPhoto[]>,
  nothing: Float32Array[]
): PhotoTrust[] {
  const result: PhotoTrust[] = [];
  for (const photo of photos) {
    // Its product's OTHER own photos (itself left out)
    const anchors: Float32Array[] = [];
    for (const candidate of own[photo.productId] ?? []) {
      if (candidate.photoId !== photo.photoId) {
        anchors.push(candidate.embedding);
      }
    }
    // The closest own photo of any OTHER product
    let otherScore: number | null = null;
    let otherId = -1;
    for (const id of Object.keys(own)) {
      const productId = Number(id);
      if (productId === photo.productId) {
        continue;
      }
      const score = bestSimilarity(photo.embedding, own[productId].map((p) => p.embedding));
      if (otherScore === null || score > otherScore) {
        otherScore = score;
        otherId = productId;
      }
    }
    const nothingScore = nothing.length > 0 ? bestSimilarity(photo.embedding, nothing) : null;

    let doubt: PhotoDoubt = "none";
    const ownScore = anchors.length > 0 ? bestSimilarity(photo.embedding, anchors) : null;
    if (ownScore !== null) {
      if (nothingScore !== null && nothingScore + tuning.nothingLead > ownScore) {
        doubt = "likeNothing"; // the worse problem first
      } else if (otherScore !== null && otherScore + TRUST_LEAD > ownScore) {
        doubt = "looksLike";
      }
    }
    result.push({
      photoId: photo.photoId,
      productId: photo.productId,
      learned: photo.learned,
      ownScore: ownScore,
      otherScore: otherScore,
      otherId: otherId,
      nothingScore: nothingScore,
      doubt: doubt,
    });
  }
  return result;
}

// One product's library entry from its photos and their trust results.
// null = no photo is left to match with (all doubtful learned ones).
function productEntry(productId: number, photos: LibraryPhoto[], doubtById: Record<number, PhotoDoubt>): LibraryProduct | null {
  const embeddings: Float32Array[] = []; // the photos Snap matches with
  const trusted: Float32Array[] = []; // the ones for the average look
  for (const photo of photos) {
    const doubtful = doubtById[photo.photoId] !== undefined && doubtById[photo.photoId] !== "none";
    if (photo.learned && doubtful) {
      continue; // a doubtful learned photo is left out completely
    }
    embeddings.push(photo.embedding);
    if (!doubtful) {
      trusted.push(photo.embedding);
    }
  }
  if (embeddings.length === 0) {
    return null;
  }
  // The average look comes from trusted photos only, so a doubtful own
  // photo can't pull it away. Own and learned photos weigh the same: the
  // trust check already removes the learned ones that drifted, and the
  // ones left are real camera views at sale time, the closest thing to
  // the next snap. (If all its photos are doubtful, use them all: an
  // average of nothing isn't possible.)
  const forAverage = trusted.length > 0 ? trusted : embeddings;
  return { productId: productId, embeddings: embeddings, average: averageLook(forAverage) };
}

const LIBRARY_CHECK_MS = 5000;

let library: SnapLibrary | null = null;
// While the library is loading, everyone who asks waits for this one load
let loadingLibrary: Promise<SnapLibrary> | null = null;
let libraryCheckedAt = 0;

async function loadLibrary(db: SQLiteDatabase): Promise<SnapLibrary> {
  // Taken BEFORE reading: if something changes while we read, the library
  // is older than these, so the next call notices and loads again.
  const version = snapLibraryVersion();
  const signature = await getSnapLibrarySignature(db);

  // "Not an item" first: the trust check compares every photo with them
  const nothingPhotos = await getNothingPhotos(db);
  const nothing: Float32Array[] = [];
  for (const photo of nothingPhotos) {
    const embedding = await nothingEmbedding(db, photo);
    if (embedding !== null) {
      nothing.push(embedding);
    }
  }

  // Every usable product photo, and each product's OWN photos (the anchors
  // of the trust check): { 12: [a, b, c], 15: [d] }
  const rows = await getSnapPhotosForMatching(db);
  const photos: LibraryPhoto[] = [];
  const own: Record<number, LibraryPhoto[]> = {};
  for (const row of rows) {
    const embedding = await photoEmbedding(db, row);
    if (embedding === null) {
      continue; // a broken photo is skipped; a product with only broken photos gets no list
    }
    const photo: LibraryPhoto = {
      photoId: row.id,
      productId: row.productId,
      learned: row.learned === 1,
      embedding: embedding,
    };
    photos.push(photo);
    if (!photo.learned) {
      if (own[photo.productId] === undefined) {
        own[photo.productId] = [];
      }
      own[photo.productId].push(photo);
    }
  }

  // The trust check, once per photo (see "Photo trust")
  const trust = checkTrust(photos, own, nothing);
  const doubtById: Record<number, PhotoDoubt> = {};
  for (const check of trust) {
    doubtById[check.photoId] = check.doubt;
  }

  // Each product's photos: { 12: [a, b, c], 15: [d] }
  const byProduct: Record<number, LibraryPhoto[]> = {};
  for (const photo of photos) {
    if (byProduct[photo.productId] === undefined) {
      byProduct[photo.productId] = [];
    }
    byProduct[photo.productId].push(photo);
  }
  // Object.keys gives the ids as TEXT (in number order), so Number(...) makes them numbers again
  const products: LibraryProduct[] = [];
  const byId: Record<number, LibraryProduct> = {};
  for (const id of Object.keys(byProduct)) {
    const entry = productEntry(Number(id), byProduct[Number(id)], doubtById);
    if (entry !== null) {
      products.push(entry);
      byId[entry.productId] = entry;
    }
  }

  return {
    products: products,
    byId: byId,
    nothing: nothing,
    nothingCount: nothingPhotos.length,
    trust: trust,
    version: version,
    signature: signature,
  };
}

// ─── Quick update after a sale (no full rebuild) ─────────────────────
//
// Learning from a sale adds ONE learned photo to ONE product (and may push
// out its oldest learned ones); Undo removes one. A full rebuild would run
// the trust check on EVERY photo again, right when the sale shows on screen,
// so the camera and the Undo bar could stutter. That isn't needed:
// learned photos are never anchors of the trust check, so adding or
// removing one can't change any OTHER photo's result. Only the new photo
// is checked, and only that product's entry is made again.
//
// Safety: it only patches when the library was up to date before these
// writes AND exactly `writes` changes happened since (the db.ts functions
// each count one). If anything else changed meanwhile, it does nothing,
// and the normal full rebuild happens on the next frame, like before.
// How many quick updates are running (learnFromSnap / forgetLearnedPhoto)
let libraryPatching = 0;

// Runs `work` (the database writes + the quick update) while the camera
// keeps using the current library. try/finally: the count goes down again
// even if `work` fails, so the camera never stays on old data.
async function withQuickUpdate<T>(work: () => Promise<T>): Promise<T> {
  libraryPatching = libraryPatching + 1;
  try {
    return await work();
  } finally {
    libraryPatching = libraryPatching - 1;
  }
}

// Every own photo of a loaded library, with its numbers: the anchors of the
// trust check. null = some numbers are missing (shouldn't happen).
function ownPhotosOf(lib: SnapLibrary): Record<number, LibraryPhoto[]> | null {
  const own: Record<number, LibraryPhoto[]> = {};
  for (const check of lib.trust) {
    if (check.learned) {
      continue;
    }
    const embedding = embeddingCache.get(check.photoId);
    if (embedding === undefined) {
      return null;
    }
    if (own[check.productId] === undefined) {
      own[check.productId] = [];
    }
    own[check.productId].push({ photoId: check.photoId, productId: check.productId, learned: false, embedding: embedding });
  }
  return own;
}

// The ids of the learned photos to delete so a product keeps LEARNED_MAX.
// `learned` = its learned photos, oldest first, the new one included.
function learnedPhotosToDrop(productId: number, learned: { id: number }[]): number[] {
  const own = library !== null ? ownPhotosOf(library) : null;
  let left = learned.map((photo) => {
    const embedding = embeddingCache.get(photo.id) ?? null;
    let doubtful = false;
    if (library !== null && own !== null && embedding !== null) {
      const asPhoto: LibraryPhoto = { photoId: photo.id, productId: productId, learned: true, embedding: embedding };
      doubtful = checkTrust([asPhoto], own, library.nothing)[0].doubt !== "none";
    }
    return { id: photo.id, embedding: embedding, doubtful: doubtful };
  });
  const drop: number[] = [];
  while (left.length > LEARNED_MAX) {
    const id = learnedPhotoToDrop(left, similarity);
    drop.push(id);
    left = left.filter((photo) => photo.id !== id);
  }
  return drop;
}

async function patchLibraryAfterLearning(
  db: SQLiteDatabase,
  productId: number,
  versionBefore: number,
  writes: number,
  added: number | null, // the new learned photo's id (null = none added)
  removed: number[] // learned photo ids that were deleted
): Promise<void> {
  const lib = library;
  if (lib === null || loadingLibrary !== null || lib.version !== versionBefore) {
    return; // not loaded, loading, or already old: the full rebuild handles it
  }
  if (snapLibraryVersion() !== versionBefore + writes) {
    return; // something else changed too
  }
  // Every own photo, with its numbers (the trust check's anchors)
  const own = ownPhotosOf(lib);
  if (own === null) {
    return; // shouldn't happen; to be safe, let the full rebuild do it
  }

  // The trust list without the removed photos, plus the new one
  const trust: PhotoTrust[] = lib.trust.filter((check) => !removed.includes(check.photoId));
  if (added !== null) {
    const embedding = embeddingCache.get(added);
    if (embedding === undefined) {
      return;
    }
    const newPhoto: LibraryPhoto = { photoId: added, productId: productId, learned: true, embedding: embedding };
    trust.push(checkTrust([newPhoto], own, lib.nothing)[0]);
  }

  // This product's photos again, and its new entry
  const doubtById: Record<number, PhotoDoubt> = {};
  const photos: LibraryPhoto[] = [];
  for (const check of trust) {
    if (check.productId !== productId) {
      continue;
    }
    const embedding = embeddingCache.get(check.photoId);
    if (embedding === undefined) {
      return;
    }
    doubtById[check.photoId] = check.doubt;
    photos.push({ photoId: check.photoId, productId: productId, learned: check.learned, embedding: embedding });
  }
  const entry = productEntry(productId, photos, doubtById);

  // The other products stay as they are; this one is swapped (lowest id first)
  const products: LibraryProduct[] = [];
  const byId: Record<number, LibraryProduct> = {};
  for (const product of lib.products) {
    if (product.productId !== productId) {
      products.push(product);
      byId[product.productId] = product;
    }
  }
  if (entry !== null) {
    products.push(entry);
    byId[productId] = entry;
    products.sort((a, b) => a.productId - b.productId);
  }

  // The new fingerprint (the photo count and newest id changed)
  const signature = await getSnapLibrarySignature(db);
  // Checked again: something may have changed while we waited
  if (library !== lib || loadingLibrary !== null || snapLibraryVersion() !== versionBefore + writes) {
    return;
  }
  library = {
    products: products,
    byId: byId,
    nothing: lib.nothing,
    nothingCount: lib.nothingCount,
    trust: trust,
    version: snapLibraryVersion(),
    signature: signature,
  };
  libraryCheckedAt = Date.now();
}

// ─── The trust report (Snap test screen, product screen) ─────────────

export type SnapTrustReport = {
  photos: PhotoTrust[]; // every usable product photo
  learnedLeftOut: number; // doubtful learned photos: Snap doesn't match with them
  ownToCheck: number; // doubtful own photos: still matched, but worth a look
  broken: number; // photos Snap can't read (snapPhotoProblems)
  nothing: Float32Array[]; // the usable "Not an item" looks (Calibrate scores them)
};

// Everything the Snap test screen shows about trust (from the library in
// memory: no new model work unless the library is stale)
export async function snapTrustReport(db: SQLiteDatabase): Promise<SnapTrustReport> {
  const lib = await snapLibraryNow(db);
  let learnedLeftOut = 0;
  let ownToCheck = 0;
  for (const check of lib.trust) {
    if (check.doubt === "none") {
      continue;
    }
    if (check.learned) {
      learnedLeftOut = learnedLeftOut + 1;
    } else {
      ownToCheck = ownToCheck + 1;
    }
  }
  return {
    photos: lib.trust,
    learnedLeftOut: learnedLeftOut,
    ownToCheck: ownToCheck,
    broken: snapPhotoProblems(),
    nothing: lib.nothing,
  };
}

// One product's doubtful OWN photos (for the "Looks like Bread" mark on
// its Snap photos card). Learned ones are not in it: they're simply left out.
export async function doubtfulOwnPhotos(db: SQLiteDatabase, productId: number): Promise<PhotoTrust[]> {
  const lib = await snapLibraryNow(db);
  return lib.trust.filter((check) => check.productId === productId && !check.learned && check.doubt !== "none");
}

// Start (or join) a load. Two calls at the same time share ONE load.
function startLoadingLibrary(db: SQLiteDatabase): Promise<SnapLibrary> {
  if (loadingLibrary !== null) {
    return loadingLibrary;
  }
  const loading: Promise<SnapLibrary> = loadLibrary(db).then(
    (loaded) => {
      // (A restore may have started a newer load meanwhile: only clear our own)
      if (loadingLibrary === loading) {
        loadingLibrary = null;
      }
      library = loaded;
      libraryCheckedAt = Date.now();
      return loaded;
    },
    (error) => {
      if (loadingLibrary === loading) {
        loadingLibrary = null;
      }
      throw error;
    }
  );
  loadingLibrary = loading;
  return loading;
}

// The library, ready to use: from memory when nothing changed, else loaded
async function snapLibraryNow(db: SQLiteDatabase): Promise<SnapLibrary> {
  if (loadingLibrary !== null) {
    return await loadingLibrary;
  }
  // A learned photo is being saved (see withQuickUpdate): keep using the
  // library we have for that moment, so the camera doesn't start a full
  // rebuild before the quick update is done. One photo more or less for a
  // split second changes nothing.
  if (libraryPatching > 0 && library !== null) {
    return library;
  }
  const current = library;
  if (current !== null && current.version === snapLibraryVersion()) {
    if (Date.now() - libraryCheckedAt < LIBRARY_CHECK_MS) {
      return current; // the usual case, about 12 times a second
    }
    libraryCheckedAt = Date.now(); // set first, so frames arriving meanwhile don't ask too
    const signature = await getSnapLibrarySignature(db);
    // (library may have been replaced or forgotten while we waited)
    if (library === current && signature === current.signature && current.version === snapLibraryVersion()) {
      return current;
    }
  }
  return await startLoadingLibrary(db);
}

// Read one new "Not an item" photo with the model now
export async function saveNothingEmbedding(db: SQLiteDatabase, photoId: number, file: string) {
  const embedding = await readCheckedPhoto(file);
  await setNothingEmbedding(db, photoId, embeddingToBytes(embedding));
  nothingCache.set(photoId, embedding);
  brokenPhotos.delete("n" + photoId);
  snapLibraryChanged(); // this photo's numbers may be new
}

// After a backup is restored: everything Snap keeps in memory belongs to
// the OLD data (photo ids can now mean other photos), so forget it all.
// The next camera screen fills it again (prepareSnap).
export function forgetSnapMemory() {
  embeddingCache.clear();
  nothingCache.clear();
  brokenPhotos.clear();
  trust = {};
  mixups = {};
  habitsReadAt = 0;
  preparing = null;
  library = null;
  loadingLibrary = null;
  snapLibraryChanged();
}

// Get Snap ready while the camera screen opens, so the first snap is quick:
// load the model and the tuned numbers, run the model once on a blank
// picture (the first run is always the slowest), and fill the memory cache.
// Call it WITHOUT await.
let preparing: Promise<void> | null = null;

export function prepareSnap(db: SQLiteDatabase): Promise<void> {
  if (preparing === null) {
    preparing = (async () => {
      await loadSnapTuning(db);
      const model = await loadSnapModel();
      await runModel(model, new Float32Array(SIZE * SIZE * 3));
      await snapLibraryNow(db); // fills the memory cache too
      await loadSnapTrust(db);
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
  score: number; // 0 to 1: how alike the snap is (RAW, no habit bonus)
  bonus: number; // 0 to HABIT_BONUS: often sold at this hour (0 for "Not an item")
};

// Score + bonus: only for putting the choices in order (never for safety)
function orderScore(match: SnapMatch): number {
  return match.score + match.bonus;
}

// A product's score against one snap crop: its most alike photo, or (with
// mixAverage) half that + half the likeness to its average look
export function productScore(snap: Float32Array, photos: Float32Array[], average: Float32Array | null): number {
  let best = -1;
  for (const photo of photos) {
    best = Math.max(best, similarity(snap, photo));
  }
  if (average === null) {
    return best;
  }
  return 0.5 * best + 0.5 * similarity(snap, average);
}

// A new photo (uri) → products, most alike first, plus the snap's own
// numbers and small picture (to learn from it after the sale).
// With `knownSize` it's a camera picture: its 3 crops are checked.
export async function findSnapMatches(
  db: SQLiteDatabase,
  uri: string,
  knownSize?: PictureSize
): Promise<{ matches: SnapMatch[]; snap: EmbeddedImage }> {
  if (knownSize !== undefined) {
    const look = await embedCamera(uri, knownSize);
    return { matches: await scoreSnap(db, look.crops.map((crop) => crop.embedding)), snap: look.main };
  }
  const snap = await embedImage(uri);
  return { matches: await scoreSnap(db, [snap.embedding]), snap: snap };
}

// A snap's numbers (one per crop) → every product's score, most alike
// first. Each product counts its best crop.
async function scoreSnap(db: SQLiteDatabase, crops: Float32Array[]): Promise<SnapMatch[]> {
  const startedAt = Date.now();
  // Every product's photo numbers, their average looks and the "Not an
  // item" numbers, from memory (see "The Snap library")
  const lib = await snapLibraryNow(db);

  // Habit tie-breaker: a small bonus for what's usually sold at this hour.
  // It's kept NEXT TO the score (SnapMatch.bonus), not added into it, so
  // the safety checks in resultFor see the real likeness only.
  // { 12: 30, 15: 4 } = how many were sold around this hour lately
  const habits = await habitsNow(db);
  let mostSold = 0;
  for (const id of Object.keys(habits)) {
    mostSold = Math.max(mostSold, habits[Number(id)]);
  }

  const matches: SnapMatch[] = [];
  for (const product of lib.products) {
    const productId = product.productId;
    const own = product.embeddings;
    const average = tuning.mixAverage ? product.average : null;
    let best = -1;
    for (const crop of crops) {
      best = Math.max(best, productScore(crop, own, average));
    }
    const sold = habits[productId] ?? 0;
    const bonus = mostSold > 0 ? HABIT_BONUS * (sold / mostSold) : 0;
    matches.push({ productId: productId, score: best, bonus: bonus });
  }

  // "Not an item" counts like one more product, with the id NOTHING_ID
  // (no habit bonus). resultFor takes it out of the choices again.
  const nothing = lib.nothing;
  if (nothing.length > 0) {
    let best = -1;
    for (const crop of crops) {
      best = Math.max(best, productScore(crop, nothing, null));
    }
    matches.push({ productId: NOTHING_ID, score: best, bonus: 0 });
  }
  // Most alike first; the habit bonus only breaks near ties
  matches.sort((a, b) => orderScore(b) - orderScore(a));
  times.compare = Date.now() - startedAt;
  return matches;
}

// The id "Not an item" gets in the scores. Real products start at 1.
const NOTHING_ID = 0;
// How far a product must beat "Not an item" is tuning.nothingLead (it was
// a fixed NOTHING_LEAD 0.05 until 2026-11-11; the default is still 0.05).
// Snap sells WITHOUT a tap only once there are at least this many "Not an
// item" photos. With just one (say only the empty counter), a hand or a face
// still looks more like a product than like that one photo, so it could be
// sold. Two or more (the empty counter, your hand, your face) cover what
// usually sits in front of the camera. The screens use it too, to say how
// many are still needed.
export const MIN_NOTHING_PHOTOS = 2;
// At most this many "Not an item" photos (more = slower Snap, little gain).
// NothingPhotosCard and the Snap check-up both stop adding there.
export const NOTHING_MAX = 8;

// The Snap choices: the best 3 products, and how sure Sarry is.
// The choices are in order of score + bonus (the usual item at this hour
// wins a near tie), but every yes/no below is decided on `score` alone.
export type SnapChoice = {
  product: Product;
  score: number; // the raw likeness, 0 to 1
  bonus: number; // the habit bonus, 0 to HABIT_BONUS (for the readout)
};

export type SnapResult = {
  choices: SnapChoice[]; // empty = no Snap photos saved yet
  sure: boolean; // false = even the best is below tuning.sure
  clearWinner: boolean; // true = good enough to auto-sell / add by itself
  tapWinner: boolean; // true = good enough to sell when Snap was TAPPED (tuning.tapLead ahead)
  knownWinner: boolean; // true = good enough to sell hands-free an item Snap has EARNED (tuning.knownLead ahead)
  nothing: boolean; // true = looks more like a "Not an item" photo: ignore it
  nothingScore: number | null; // how alike to "Not an item" (null = no such photos)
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
  let nothingScore: number | null = null;
  for (const match of matches) {
    if (match.productId === NOTHING_ID) {
      nothingScore = match.score;
      continue; // not a choice
    }
    if (choices.length === 3) {
      continue; // keep going: "Not an item" may come later in the list
    }
    const product = await getProductById(db, match.productId);
    if (product !== null) {
      choices.push({ product: product, score: match.score, bonus: match.bonus });
    }
  }
  // Everything below uses the RAW scores: the habit bonus put the choices
  // in order, but it must never make a sale happen (2026-11-11: at a busy
  // hour the bonus, 0.04, was almost a whole lead, 0.05).
  const first = choices.length > 0 ? choices[0].score : 0;
  // Number 2 = the best raw score among the OTHER choices (the bonus may
  // have put a slightly lower score first; then the lead comes out
  // negative and nothing sells by itself, which is right).
  // No number 2 (only one product has Snap photos): its lead is measured
  // from the "sure" line, not from 0. Otherwise ANY view, even the empty
  // counter, looked far ahead and was registered.
  let second = tuning.sure;
  if (choices.length > 1) {
    second = choices[1].score;
    for (const choice of choices.slice(1)) {
      second = Math.max(second, choice.score);
    }
  }
  // Mixed up before (Egg and Salt)? Then number 1 must be further ahead of
  // that one item. Looked up in ALL the matches: it may not be in the top 3.
  let mixupClose = false;
  for (const match of matches) {
    if (
      choices.length > 0 &&
      match.productId !== NOTHING_ID &&
      areMixedUp(mixups, choices[0].product.id, match.productId) &&
      first - match.score < MIXUP_LEAD
    ) {
      mixupClose = true;
    }
  }
  // Looks as much like the empty counter / a hand / a face as like the best
  // product: it's nothing to sell, so no "sure", no auto-sell
  const nothing = nothingScore !== null && first < nothingScore + tuning.nothingLead;
  // Selling WITHOUT asking needs "Not an item" photos (the empty counter, a
  // hand, a face) to compare with. Without them a hand or a face can look
  // "sure" (Mikkei, 2026-11-05: Snap sold things it shouldn't), so Snap only
  // shows its choices then. Since 2026-11-10 ONE photo is not enough either:
  // it needs at least MIN_NOTHING_PHOTOS. The matches don't say how many
  // photos there are (they may be averaged votes), so ask the library.
  // (from the library in memory: the same count, without a database query)
  const nothingPhotoCount = (await snapLibraryNow(db)).nothingCount;
  const canSellItself = nothingScore !== null && nothingPhotoCount >= MIN_NOTHING_PHOTOS;
  return {
    choices: choices,
    sure: !nothing && choices.length > 0 && first >= tuning.sure,
    clearWinner: canSellItself && !nothing && first >= tuning.autoScore && first - second >= tuning.autoLead,
    // A tap: you aimed on purpose, so a small lead is enough
    tapWinner: canSellItself && !nothing && !mixupClose && first >= tuning.sure && first - second >= tuning.tapLead,
    // Hands-free, an item Snap has earned: nobody aimed, so it needs a
    // bigger lead than a tap (the screens also check snapKnows)
    knownWinner: canSellItself && !nothing && !mixupClose && first >= tuning.sure && first - second >= tuning.knownLead,
    nothing: nothing,
    nothingScore: nothingScore,
    snap: snap,
  };
}

// 224 × 224 RGB pixels → JPEG bytes (a live frame has no file of its own).
// jpeg-js wants 4 numbers per pixel (red, green, blue, see-through), and at
// the end it calls Node's `Buffer.from`, which React Native doesn't have: a
// tiny stand-in that just makes a normal byte list is put there first.
function jpegFromPixels(rgb: Uint8Array): Uint8Array {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    rgba[i * 4] = rgb[i * 3];
    rgba[i * 4 + 1] = rgb[i * 3 + 1];
    rgba[i * 4 + 2] = rgb[i * 3 + 2];
    rgba[i * 4 + 3] = 255; // not see-through
  }
  const global = globalThis as any;
  if (global.Buffer === undefined) {
    global.Buffer = { from: (list: number[]) => Uint8Array.from(list) };
  }
  const result = encode({ data: rgba, width: SIZE, height: SIZE }, 90);
  return new Uint8Array(result.data as unknown as ArrayLike<number>);
}

// The right product was tapped after a snap: keep that snap as one more
// reference photo ("learned"), so Snap gets better with every sale.
// Keeps at most LEARNED_MAX learned photos per product (learnedPhotoToDrop
// picks which one goes: a useless one, or one of the two most alike).
// Never throws: learning is a bonus, and a sale must never fail because of it.
// Gives back the new photo's id (so Undo can forget it), or null.
// Only learns from a GOOD snap: sharp, and the picked product clearly beats
// "Not an item". A junk snap (a face, a hand) saved as a product's photo
// made Snap sell a face as Salt (2026-10-29).
export async function learnFromSnap(db: SQLiteDatabase, productId: number, result: SnapResult): Promise<number | null> {
  const snap = result.snap;
  if (snap.sharpness < SHARP_MIN) {
    return null; // blurry
  }
  if (result.nothingScore !== null) {
    let picked: SnapChoice | null = null;
    for (const choice of result.choices) {
      if (choice.product.id === productId) {
        picked = choice;
      }
    }
    // The raw score (no habit bonus): a busy hour must not make a hand "learnable"
    if (picked === null || picked.score < result.nothingScore + tuning.nothingLead) {
      return null; // looks as much like "Not an item" as like this product
    }
  }
  return await withQuickUpdate(async () => {
    try {
      // The version before our writes, so the quick update below can tell
      // whether only OUR changes happened (see patchLibraryAfterLearning)
      const versionBefore = snapLibraryVersion();
      const bytes = snap.smallUri !== "" ? await new File(snap.smallUri).bytes() : jpegFromPixels(snap.pixels!);
      const fileName = "snap-" + Date.now() + ".jpg";
      savePhotoBytes(fileName, bytes);
      const photoId = await addSnapPhoto(db, productId, fileName, true); // counts 1 change
      await setSnapEmbedding(db, photoId, embeddingToBytes(snap.embedding));
      embeddingCache.set(photoId, snap.embedding);
      let writes = 1;

      // Too many learned photos: remove the least useful ones (row + file)
      const learned = await getLearnedSnapPhotos(db, productId);
      const removed = learnedPhotosToDrop(productId, learned);
      for (const photo of learned) {
        if (!removed.includes(photo.id)) {
          continue;
        }
        await deleteSnapPhoto(db, photo.id); // counts 1 change each
        deletePhotoFile(photo.file);
        embeddingCache.delete(photo.id);
        writes = writes + 1;
      }
      // The new photo itself can be the least useful one: then nothing was learned
      const kept = removed.includes(photoId) ? null : photoId;
      // Update Snap's memory for this one product, instead of a full rebuild
      await patchLibraryAfterLearning(db, productId, versionBefore, writes, kept, removed);
      return kept;
    } catch (error) {
      console.log("Snap couldn't learn from this sale:", error);
      return null;
    }
  });
}

// Undo on a sale Snap learned from: that snap may show the wrong item, so
// forget it (row + file). Never throws, like learnFromSnap.
export async function forgetLearnedPhoto(db: SQLiteDatabase, photoId: number) {
  await withQuickUpdate(async () => {
    try {
      const row = await db.getFirstAsync<{ file: string; productId: number }>(
        "SELECT file, product_id AS productId FROM snap_photos WHERE id = ? AND learned = 1",
        photoId
      );
      if (row === null) {
        return; // already gone (pushed out by newer ones)
      }
      const versionBefore = snapLibraryVersion();
      await deleteSnapPhoto(db, photoId); // counts 1 change
      deletePhotoFile(row.file);
      embeddingCache.delete(photoId);
      // Update Snap's memory for this one product, instead of a full rebuild
      await patchLibraryAfterLearning(db, row.productId, versionBefore, 1, null, [photoId]);
    } catch (error) {
      console.log("Snap couldn't forget the photo:", error);
    }
  });
}

// ─── Teach Snap: you corrected it and tapped "Teach" ─────────────────
//
// The trust check leaves out LEARNED photos that look more like another item,
// and a snap Snap got wrong usually does. You saw this picture and said what
// it is, so it's saved like a photo you took yourself (learned = 0): those
// are never left out. They show on the product's Snap photos card too.

// Own photos can go over SNAP_MAX (5) by teaching, up to this many
const TAUGHT_MAX = 10;

// Is this snap good enough to teach with? (sharp, and an item was seen)
export function canTeachSnap(result: SnapResult): boolean {
  return !result.nothing && result.choices.length > 0 && result.snap.sharpness >= SHARP_MIN;
}

// Gives back the new photo's id (so Undo can forget it), null = not saved.
// Never throws, like learnFromSnap.
export async function teachSnap(db: SQLiteDatabase, productId: number, result: SnapResult): Promise<number | null> {
  try {
    const own = await getSnapPhotos(db, productId);
    if (own.length >= TAUGHT_MAX) {
      return null;
    }
    const snap = result.snap;
    const bytes = snap.smallUri !== "" ? await new File(snap.smallUri).bytes() : jpegFromPixels(snap.pixels!);
    const fileName = "snap-" + Date.now() + ".jpg";
    savePhotoBytes(fileName, bytes);
    const photoId = await addSnapPhoto(db, productId, fileName);
    await setSnapEmbedding(db, photoId, embeddingToBytes(snap.embedding));
    embeddingCache.set(photoId, snap.embedding);
    snapLibraryChanged();
    return photoId;
  } catch (error) {
    console.log("Couldn't teach Snap:", error);
    return null;
  }
}

// Undo on a sale you taught Snap with: the photo goes (row + file)
export async function forgetTaughtPhoto(db: SQLiteDatabase, photoId: number) {
  try {
    const row = await db.getFirstAsync<{ file: string }>("SELECT file FROM snap_photos WHERE id = ?", photoId);
    if (row === null) {
      return; // already deleted on the product screen
    }
    await deleteSnapPhoto(db, photoId);
    deletePhotoFile(row.file);
    embeddingCache.delete(photoId);
  } catch (error) {
    console.log("Couldn't forget the taught photo:", error);
  }
}

// "Forget learned photos" on the product screen: every photo Snap kept
// after sales of this product goes. The photos I took myself stay.
export async function forgetLearnedPhotos(db: SQLiteDatabase, productId: number) {
  const learned = await getLearnedSnapPhotos(db, productId);
  for (const photo of learned) {
    await deleteSnapPhoto(db, photo.id);
    deletePhotoFile(photo.file);
    embeddingCache.delete(photo.id);
  }
  snapLibraryChanged();
}

// ─── Earned auto-sell: Snap sells an item by itself only after it was ──
// ─── right about it EARN_PICKS times in a row ─────────────────────────
//
// Every product starts in "ask" mode: the 3 choices show, you tap.
// When Snap's number 1 is the one you tap (and Snap was sure), it gets one
// "right pick". Enough of them = Snap knows this item and may sell it by
// itself. Undo on a Snap sale, or picking another item / None, puts it
// back to 0: it has to earn it again.
// Knowing an item is not the whole story: hands-free it still needs
// SnapResult.knownWinner (sure, and tuning.knownLead ahead of number 2 on
// the raw scores); a Snap TAP needs tapWinner (a smaller lead: you aimed).
export const EARN_PICKS = 3; // was 10, then 5 (Mikkei, 2026-10-29: 3 is enough)

// productId → right picks in a row (a copy of the snap_trust table)
let trust: Record<number, number> = {};

// The pairs Snap has mixed up (a copy of the setting "snap_mixups")
let mixups: Mixups = {};

async function loadSnapTrust(db: SQLiteDatabase) {
  trust = await getAllSnapTrust(db);
  const saved = await getSetting(db, "snap_mixups");
  try {
    mixups = saved !== null ? (JSON.parse(saved) as Mixups) : {};
  } catch {
    mixups = {}; // unreadable: start again
  }
}

// Remember (or forget a little) which items Snap mixes up, after a pick
async function saveMixups(db: SQLiteDatabase, result: SnapResult, pickedId: number) {
  const choiceIds = result.choices.map((choice) => choice.product.id);
  const before = JSON.stringify(mixups);
  mixups = mixupsAfterPick(mixups, choiceIds[0], pickedId, choiceIds);
  const after = JSON.stringify(mixups);
  if (after !== before) {
    await setSetting(db, "snap_mixups", after);
  }
}

// May Snap sell this product without a tap? (no await needed: from memory)
export function snapKnows(productId: number): boolean {
  return (trust[productId] ?? 0) >= EARN_PICKS;
}

// How many right picks in a row this product has (for "Snap learning ●●○")
export function snapPicks(productId: number): number {
  return trust[productId] ?? 0;
}

// "●●○" for 2 of 3: one dot per pick needed, filled for the ones done
export function pickDots(picks: number): string {
  let dots = "";
  for (let i = 0; i < EARN_PICKS; i++) {
    dots += i < picks ? "●" : "○";
  }
  return dots;
}

async function setTrust(db: SQLiteDatabase, productId: number, rightPicks: number) {
  trust[productId] = rightPicks;
  await setSnapTrust(db, productId, rightPicks);
}

// A product was tapped in the 3 choices. Never throws (a sale must not
// fail because of this). Gives back true when this pick was the one that
// made Snap know the item (the 3rd right pick in a row): the screen says so.
export async function recordSnapPick(db: SQLiteDatabase, result: SnapResult, pickedId: number): Promise<boolean> {
  try {
    if (!result.sure || result.choices.length === 0) {
      return false; // Snap wasn't sure: nothing to praise or blame
    }
    const top = result.choices[0].product.id;
    await saveMixups(db, result, pickedId);
    if (pickedId === top) {
      const before = trust[top] ?? 0;
      await setTrust(db, top, before + 1);
      return before + 1 === EARN_PICKS;
    }
    await setTrust(db, top, 0); // Snap's number 1 was wrong
  } catch (error) {
    console.log("Couldn't save the Snap pick:", error);
  }
  return false;
}

// Snap was wrong about this product (Undo on a Snap sale, or None after
// it was sure): back to ask mode. Never throws.
export async function snapWasWrong(db: SQLiteDatabase, productId: number) {
  try {
    await setTrust(db, productId, 0);
  } catch (error) {
    console.log("Couldn't save the Snap pick:", error);
  }
}

// ─── Hands-free Snap: recognize an item without tapping Snap ─────────
//
// Two cameras feed it:
//   - the live camera (src/components/LiveScanner.tsx) sends about 12 frames
//     a second to lookAtFrame() → decideLive(). That's the path in use now.
//   - the older expo-camera scanner took a small picture every ~1.5 seconds
//     (when it saw no barcode) and handed it to look() → lookAt().
// lookAt() decides, from picture to picture:
//   0. Sharp enough? Blurry or moving pictures are skipped.
//   1. "Changed, then still": only a picture that looks like the one before
//      (someone holds the item still) is checked. Passing hands are ignored.
//   2. The empty counter learns itself: a still picture whose best match is
//      clearly nothing is remembered as the background, skipped next time.
//   3. Votes: the still pictures in a row (up to 3) are added up, so one
//      unlucky picture can't decide alone.
//   4. One per item: after an item is registered (or its choices shown),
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
const VOTES_MAX = 3;
// How many "nothing here" views are remembered (light changes over the day)
const BACKGROUNDS_MAX = 5;

// "Egg 0.41+0.03 · Bread 0.22 · nothing 0.30" for the readout: the raw
// score, then the habit bonus when there is one (it only orders the choices)
export function scoresNote(result: SnapResult): string {
  const parts: string[] = [];
  for (const choice of result.choices.slice(0, 2)) {
    let words = choice.product.name + " " + choice.score.toFixed(2);
    if (choice.bonus >= 0.005) {
      words = words + "+" + choice.bonus.toFixed(2);
    }
    parts.push(words);
  }
  if (result.nothingScore !== null) {
    parts.push("nothing " + result.nothingScore.toFixed(2));
  }
  return parts.join(" · ");
}

// A class = a blueprint for an object that keeps its own values (here:
// what the last pictures looked like) between calls. Each camera screen
// makes ONE with `new HandsFreeSnap()` and keeps it in a ref.
export class HandsFreeSnap {
  private previous: CameraLook | null = null; // the picture before this one
  private backgrounds: Float32Array[] = []; // views with nothing to sell (empty counter)
  private handled: Float32Array | null = null; // the item just registered
  private votes: SnapMatch[][] = []; // the scores of the still pictures in a row
  // Live frames: the sharp, sure frames of the last WINDOW_MS (their
  // number 1, their scores, and when the camera saw them)
  private recent: { top: number; matches: SnapMatch[]; at: number }[] = [];
  private handledProduct: number | null = null; // the item just registered (live)
  // The view (embedding) of the frame that registered it, so Undo can say
  // "this view was wrong" (wasWrong). Kept until the next item registers.
  private handledView: Float32Array | null = null;
  // When the registered item was first seen gone (null = it's there, or
  // nothing is registered). Gone for REARM_MS without a break = taken away.
  private awaySince: number | null = null;
  // The frame before this one, if it was clearly empty (to learn the empty
  // counter from two alike empty frames, not from one)
  private lastEmpty: Float32Array | null = null;

  // Remember a view as "nothing here" (the newest few)
  private addBackground(view: Float32Array) {
    this.backgrounds.push(view);
    if (this.backgrounds.length > BACKGROUNDS_MAX) {
      this.backgrounds.shift(); // forget the oldest
    }
  }

  // Is this view like one of the "nothing here" views?
  private isBackground(view: Float32Array): boolean {
    for (const background of this.backgrounds) {
      if (similarity(view, background) >= STILL) {
        return true;
      }
    }
    return false;
  }

  // Undo was tapped on what hands-free just registered: it was wrong, so
  // that view now counts as "nothing here" (both cameras: `handled` is the
  // older scanner's view, `handledView` the live camera's). `handled` stays,
  // so the older path also waits until the view changes before registering
  // anything again. `handledView` is dropped so a second Undo (unlikely)
  // doesn't remember the same view twice.
  wasWrong() {
    if (this.handled !== null) {
      this.addBackground(this.handled);
    }
    if (this.handledView !== null) {
      this.addBackground(this.handledView);
      this.handledView = null;
    }
    this.votes = [];
    this.recent = [];
    this.lastEmpty = null;
  }

  // (Live camera) This frame doesn't show the item just registered. Once
  // that has been so for REARM_MS without a break, it was taken away: the
  // next item (even the same one again) may register.
  private markAway(seenAt: number) {
    if (this.handledProduct === null) {
      return; // nothing is registered: nothing to wait for
    }
    if (this.awaySince === null) {
      this.awaySince = seenAt; // the first frame without it
    }
    if (seenAt - this.awaySince >= REARM_MS) {
      this.handledProduct = null;
      this.awaySince = null;
    }
  }

  // "· away 0.4 s" for the readout, while a registered item is on its way out
  private awayNote(seenAt: number): string {
    if (this.handledProduct === null || this.awaySince === null) {
      return "";
    }
    return " · away " + ((seenAt - this.awaySince) / 1000).toFixed(1) + " s";
  }

  // A photo from expo-camera (the older scanner)
  async look(db: SQLiteDatabase, uri: string, size: PictureSize): Promise<HandsFreeLook> {
    return await this.lookAt(db, await embedCamera(uri, size));
  }

  // A live frame (the hand may be moving). `info` = the frame + speed
  // numbers for the Sarry Dev readout.
  async lookAtFrame(db: SQLiteDatabase, frame: LiveFrame): Promise<{ look: HandsFreeLook; info: string }> {
    const cameraLook = await embedLiveFrame(frame);
    // frame.sentAt = when the camera thread saw the frame: the waits in
    // decideLive are measured from it, in real time, not in frames
    const look = await this.decideLive(db, cameraLook, frame.sentAt);
    return { look: look, info: frameInfo(cameraLook) + " · " + timesNote() };
  }

  // One live frame. `seenAt` = when the camera saw it (Date.now() on the
  // camera thread). Every wait here is in milliseconds of real time, because
  // a slow phone sends fewer frames a second than a fast one.
  private async decideLive(db: SQLiteDatabase, look: CameraLook, seenAt: number): Promise<HandsFreeLook> {
    const now = look.main.embedding;

    // Blurry (moving too fast): skip this frame, keep the others. A blurry
    // frame says nothing about whether the item is still there, so the
    // "away" clock is left alone too.
    const sharp = look.main.sharpness;
    if (sharp < SHARP_MIN) {
      return { kind: "nothing", note: "blurry (" + Math.round(sharp) + "), skipped" };
    }

    // A remembered "nothing here" view (the learned empty counter, or a view
    // Undo said was wrong): nothing to sell, and no database work. The
    // registered item isn't in it, so it counts as "away".
    if (this.isBackground(now)) {
      this.markAway(seenAt);
      this.recent = [];
      this.lastEmpty = null;
      return { kind: "nothing", note: "empty counter" + this.awayNote(seenAt) };
    }

    const matches = await scoreSnap(db, [now]);
    const single = await resultFor(db, matches, look.main);
    if (single.choices.length === 0) {
      return { kind: "nothing", note: "no Snap photos yet" };
    }
    const top = single.choices[0].product.id;
    const clearlyEmpty = single.choices[0].score < BACKGROUND_MAX; // every score is tiny
    const empty = single.nothing || clearlyEmpty;

    // Is the item just registered still in the box? Which frames count:
    //   - empty (nothing wins, or every score is tiny): it's gone
    //   - SURE about a different item: it's gone (something else is there)
    //   - sure about the same item: still there, the away clock starts over
    //   - not sure: neither. A turned or half-covered item is often "not
    //     sure" for a moment; counting that as gone is what sold items twice.
    //     (If only unknown, not-sure things sit in the box for a long time,
    //     the item stays blocked until an empty or sure-different frame
    //     comes. Taking the unknown thing out of the box does that.)
    if (this.handledProduct !== null) {
      if (empty || (single.sure && top !== this.handledProduct)) {
        this.markAway(seenAt);
      } else if (single.sure) {
        this.awaySince = null;
        return { kind: "nothing", note: "done · take it away for the next one" };
      }
    }

    // The empty counter, a hand, a face: start the votes over
    if (empty) {
      this.recent = [];
      // The empty counter learns itself: two sharp frames in a row that are
      // clearly nothing AND look alike (held still, not a hand passing) are
      // remembered, so the next ones are skipped without database work.
      // Only "clearly nothing" (every score tiny) is remembered, never a
      // view where "Not an item" merely won by a little: that could be a
      // real item at a bad angle, and remembering it would hide it.
      if (clearlyEmpty && this.lastEmpty !== null && similarity(now, this.lastEmpty) >= STILL) {
        this.addBackground(now);
        this.lastEmpty = null;
        return { kind: "nothing", note: "empty counter learned: " + scoresNote(single) + this.awayNote(seenAt) };
      }
      this.lastEmpty = clearlyEmpty ? now : null;
      return { kind: "nothing", note: "empty: " + scoresNote(single) + this.awayNote(seenAt) };
    }
    this.lastEmpty = null;
    if (!single.sure) {
      return { kind: "nothing", note: "not sure: " + scoresNote(single) + this.awayNote(seenAt) };
    }

    // Votes: do enough of the recent frames agree on this item, for long
    // enough? Frames older than the window are forgotten first.
    this.recent.push({ top: top, matches: matches, at: seenAt });
    while (this.recent.length > 0 && seenAt - this.recent[0].at > WINDOW_MS) {
      this.recent.shift(); // forget the oldest
    }
    const agreeing: SnapMatch[][] = [];
    let firstAgreeAt = seenAt; // when the oldest agreeing frame was seen
    for (const frame of this.recent) {
      if (frame.top === top) {
        if (agreeing.length === 0) {
          firstAgreeAt = frame.at;
        }
        agreeing.push(frame.matches);
      }
    }
    const spanMs = seenAt - firstAgreeAt; // how long this item has been number 1
    const enoughFrames = agreeing.length >= AGREE;
    const mostAgree = agreeing.length * 2 > this.recent.length; // more than half
    const longEnough = spanMs >= AGREE_MS;
    const spanNote = " · " + (spanMs / 1000).toFixed(1) + " s";
    if (!enoughFrames || !mostAgree || !longEnough) {
      return {
        kind: "nothing",
        note: agreeing.length + " of " + this.recent.length + spanNote + ": " + scoresNote(single) + this.awayNote(seenAt),
      };
    }
    const result = await resultFor(db, averageVotes(agreeing), look.main);
    this.recent = [];
    if (!result.sure || result.nothing) {
      return { kind: "nothing", note: "not sure: " + scoresNote(result) };
    }
    this.handledProduct = top;
    this.handledView = now; // so Undo can remember this view as "nothing here"
    this.awaySince = null;
    const votesNote = " (" + agreeing.length + " frames" + spanNote + ")";
    if (result.clearWinner) {
      return { kind: "sell", result: result, note: "clear: " + scoresNote(result) + votesNote };
    }
    // An item Snap has earned (snapKnows) sells itself with a smaller lead
    // than a clear winner, but a bigger one than a Snap tap (knownWinner):
    // nobody aimed on purpose here. Before, hands-free wanted a "clear
    // winner" for it, so earned items kept asking (2026-10-29).
    if (result.knownWinner && snapKnows(top)) {
      return { kind: "sell", result: result, note: "known: " + scoresNote(result) + votesNote };
    }
    return { kind: "choose", result: result, note: "close: " + scoresNote(result) + votesNote };
  }

  // A photo's 3 crops, already read by the model (the older scanner)
  async lookAt(db: SQLiteDatabase, look: CameraLook): Promise<HandsFreeLook> {
    const now = look.main.embedding;
    const before = this.previous;
    this.previous = look;

    // 4. Still the item we just handled? Wait until it's taken away.
    if (this.handled !== null) {
      if (similarity(now, this.handled) >= CHANGED) {
        return { kind: "nothing", note: "done · take it away for the next one" };
      }
      this.handled = null;
    }

    // 0. Blurry or moving: skip it (and start the votes again)
    const sharp = look.main.sharpness;
    if (sharp < SHARP_MIN) {
      this.votes = [];
      return { kind: "nothing", note: "blurry (" + Math.round(sharp) + ")" };
    }

    // 2. The empty counter again: nothing to do (and no database work)
    if (this.isBackground(now)) {
      this.votes = [];
      return { kind: "nothing", note: "empty counter" };
    }

    // 1. Only a still picture (like the one before) is checked. One picture
    //    alone never decides: it sold a face as Salt (2026-10-29).
    const stillness = before === null ? 0 : similarity(now, before.main.embedding);
    if (stillness < STILL) {
      this.votes = [];
      const single = await resultFor(db, await scoreSnap(db, look.crops.map((crop) => crop.embedding)), look.main);
      return { kind: "nothing", note: (before === null ? "looking" : "moving (" + stillness.toFixed(2) + ")") + " · " + scoresNote(single) };
    }

    // 3. Votes: the first still picture also counts the one before it
    if (this.votes.length === 0 && before !== null) {
      this.votes.push(await scoreSnap(db, before.crops.map((crop) => crop.embedding)));
    }
    this.votes.push(await scoreSnap(db, look.crops.map((crop) => crop.embedding)));
    if (this.votes.length > VOTES_MAX) {
      this.votes.shift(); // keep the newest ones
    }
    const result = await resultFor(db, averageVotes(this.votes), look.main);
    const votesNote = " (" + this.votes.length + " pictures)";

    if (result.choices.length === 0) {
      return { kind: "nothing", note: "no Snap photos yet" };
    }
    // Never decide on one picture alone: wait for a second still one
    if (this.votes.length < 2) {
      return { kind: "nothing", note: "steady: " + scoresNote(result) + votesNote };
    }
    if (result.nothing) {
      this.addBackground(now); // a "Not an item" view: skip it next time too
      this.votes = [];
      return { kind: "nothing", note: "not an item: " + scoresNote(result) };
    }
    if (result.choices[0].score < BACKGROUND_MAX) {
      this.addBackground(now); // clearly nothing: remember the empty counter
      this.votes = [];
      return { kind: "nothing", note: "empty counter? " + scoresNote(result) };
    }
    if (!result.sure) {
      return { kind: "nothing", note: "not sure: " + scoresNote(result) + votesNote };
    }
    this.handled = now;
    this.votes = [];
    if (result.clearWinner) {
      return { kind: "sell", result: result, note: "clear: " + scoresNote(result) + votesNote };
    }
    return { kind: "choose", result: result, note: "close: " + scoresNote(result) + votesNote };
  }
}

// Several pictures' scores → one list: each product's average score (and
// average bonus, kept apart like in one picture)
function averageVotes(votes: SnapMatch[][]): SnapMatch[] {
  const total: Record<number, number> = {};
  const totalBonus: Record<number, number> = {};
  for (const vote of votes) {
    for (const match of vote) {
      total[match.productId] = (total[match.productId] ?? 0) + match.score;
      totalBonus[match.productId] = (totalBonus[match.productId] ?? 0) + match.bonus;
    }
  }
  const matches: SnapMatch[] = [];
  for (const id of Object.keys(total)) {
    const productId = Number(id);
    matches.push({
      productId: productId,
      score: total[productId] / votes.length,
      bonus: totalBonus[productId] / votes.length,
    });
  }
  matches.sort((a, b) => orderScore(b) - orderScore(a));
  return matches;
}

// ─── Guided Snap photos (src/components/SnapCapture.tsx) ─────────────
//
// Adding Snap photos with the live camera: the item goes in the box, and
// the photo is taken BY ITSELF when it's sharp, held still for a moment,
// not the view from before the item came, and not like a photo just taken
// (so each photo shows a new side). The shutter takes one at once.

export type CaptureStatus =
  | "blurry" // too blurry to keep
  | "empty" // still the view from before the item came
  | "same" // like a photo already taken: turn the item
  | "hold" // looks good: hold still a moment
  | "take"; // take it now

// A photo saved by the guide: its file and the model's numbers
export type CapturedPhoto = {
  file: string;
  embedding: Float32Array;
};

// How long the item must be held still before the photo is taken (ms)
const CAPTURE_HOLD_MS = 600;
// A new photo must be less alike than this to every photo taken already
const CAPTURE_SAME = 0.92;

export class SnapPhotoGuide {
  private start: Float32Array | null = null; // the very first view (before the item)
  private previous: Float32Array | null = null; // the frame before this one
  private stillSince = 0; // when the item started being held still (0 = not still)
  private taken: Float32Array[] = []; // the photos taken in this session
  // true = wait for the view to change first (an item has to come in).
  // false = the view as it is now is what we want (the check-up's empty
  // counter), so a sharp, still view is enough.
  private waitForChange: boolean;

  // `waitForChange = true` is a default value: `new SnapPhotoGuide()` works
  // like before, `new SnapPhotoGuide(false)` skips the wait
  constructor(waitForChange = true) {
    this.waitForChange = waitForChange;
  }

  // One frame → what to do. `look` is kept, so the screen can save it.
  async check(frame: LiveFrame): Promise<{ status: CaptureStatus; look: CameraLook }> {
    const look = await embedLiveFrame(frame);
    const now = look.main.embedding;
    const time = Date.now();
    if (this.start === null) {
      this.start = now;
    }
    const before = this.previous;
    this.previous = now;

    // The shutter: take this one, no questions
    if (frame.manual) {
      return { status: "take", look: look };
    }
    if (look.main.sharpness < SHARP_MIN) {
      this.stillSince = 0;
      return { status: "blurry", look: look };
    }
    // Before the first photo: wait until the view changed (the item came)
    if (this.waitForChange && this.taken.length === 0 && similarity(now, this.start) >= CHANGED) {
      this.stillSince = 0;
      return { status: "empty", look: look };
    }
    for (const photo of this.taken) {
      if (similarity(now, photo) >= CAPTURE_SAME) {
        this.stillSince = 0;
        return { status: "same", look: look };
      }
    }
    const still = before !== null && similarity(now, before) >= STILL;
    if (!still) {
      this.stillSince = 0;
      return { status: "hold", look: look };
    }
    if (this.stillSince === 0) {
      this.stillSince = time;
    }
    if (time - this.stillSince < CAPTURE_HOLD_MS) {
      return { status: "hold", look: look };
    }
    return { status: "take", look: look };
  }

  // A photo was saved: the next one has to show something new
  remember(look: CameraLook) {
    this.taken.push(look.main.embedding);
    this.stillSince = 0;
  }
}

// Save what's in the box as a photo file (224 × 224 JPEG, like learned ones)
export function saveCapturedBox(look: CameraLook): CapturedPhoto {
  const pixels = look.main.pixels;
  if (pixels === undefined) {
    throw new Error("No picture in this frame");
  }
  const fileName = "snap-" + Date.now() + ".jpg";
  savePhotoBytes(fileName, jpegFromPixels(pixels));
  return { file: fileName, embedding: look.main.embedding };
}

// The small picture Snap looked at, as something an <Image> can show: the
// camera keeps moving, so without it a right answer can look wrong. One file
// at a time in the cache. null = there's no picture to show.
let lastPreviewFile: File | null = null;

export function snapPreviewUri(result: SnapResult): string | null {
  const snap = result.snap;
  if (snap.smallUri !== "") {
    return snap.smallUri;
  }
  if (snap.pixels === undefined) {
    return null;
  }
  if (lastPreviewFile !== null && lastPreviewFile.exists) {
    lastPreviewFile.delete();
  }
  // A new name each time, or <Image> would keep showing the old picture
  const file = new File(Paths.cache, "snap-preview-" + Date.now() + ".jpg");
  file.create();
  file.write(jpegFromPixels(snap.pixels));
  lastPreviewFile = file;
  return file.uri;
}

// A saved product: add the photo with its numbers at once (no re-reading)
export async function addCapturedPhoto(db: SQLiteDatabase, productId: number, photo: CapturedPhoto) {
  const photoId = await addSnapPhoto(db, productId, photo.file);
  await setSnapEmbedding(db, photoId, embeddingToBytes(photo.embedding));
  embeddingCache.set(photoId, photo.embedding);
  snapLibraryChanged();
}

// The Snap check-up: save a live frame as a "Not an item" photo (the empty
// counter, a hand), with its numbers at once, like addCapturedPhoto above
export async function addCapturedNothingPhoto(db: SQLiteDatabase, photo: CapturedPhoto) {
  const photoId = await addNothingPhoto(db, photo.file);
  await setNothingEmbedding(db, photoId, embeddingToBytes(photo.embedding));
  nothingCache.set(photoId, photo.embedding);
  snapLibraryChanged();
}

// The guided check-up's score, kept in settings ("snap_checkup_last") so
// the next check-up can say "Last time: 7 of 10". It's the baseline for
// later changes (lighting correction, each item's own sure line).
export type SnapCheckupScore = {
  date: string; // "2026-12-10" (local day)
  right: number; // items Snap named right and sure
  total: number; // items checked (skipped ones don't count)
  ignored: boolean | null; // the "something you don't sell" test: null = skipped
};

export async function loadCheckupScore(db: SQLiteDatabase): Promise<SnapCheckupScore | null> {
  const saved = await getSetting(db, "snap_checkup_last");
  if (saved === null) {
    return null;
  }
  try {
    return JSON.parse(saved) as SnapCheckupScore;
  } catch {
    return null; // unreadable: as if there was none
  }
}

export async function saveCheckupScore(db: SQLiteDatabase, score: SnapCheckupScore) {
  await setSetting(db, "snap_checkup_last", JSON.stringify(score));
}

// ─── Photo coach (Snap step 3) ───────────────────────────────────────
// After the Snap photos of an item change, the product's Snap card says
// whether they're good, or what to fix. Each photo is hidden in turn and
// compared like a real snap (the same scoring as Snap itself):
// - "likeNothing": a photo is closer to the "Not an item" photos (empty
//   counter, hand) than to the item's other photos: a bad photo.
// - "looksLike": a photo is about as close to ANOTHER item as to its own
//   photos (Egg ↔ Salt): Snap will mix them up, more sides help.
export type PhotoAdvice = { kind: "good" } | { kind: "looksLike"; productId: number } | { kind: "likeNothing" };

// Another item this close (or closer) to a photo counts as a look-alike
const COACH_LEAD = 0.05;

// null = fewer than 2 photos (the card already says "take more")
export async function adviseSnapPhotos(db: SQLiteDatabase, productId: number): Promise<PhotoAdvice | null> {
  const lib = await snapLibraryNow(db);
  const byProduct: Record<number, Float32Array[]> = {};
  for (const product of lib.products) {
    byProduct[product.productId] = product.embeddings;
  }
  const own = byProduct[productId] ?? [];
  if (own.length < 2) {
    return null;
  }
  // Every other item's average look, worked out once
  const averages: Record<number, Float32Array | null> = {};
  for (const id of Object.keys(byProduct)) {
    averages[Number(id)] = tuning.mixAverage ? lib.byId[Number(id)].average : null;
  }
  const nothing = lib.nothing;

  let likeNothing = false;
  // { 15: 2 } = 2 of this item's photos are close to item 15
  const closeCount: Record<number, number> = {};
  for (let i = 0; i < own.length; i++) {
    const hidden = own[i];
    const rest = own.filter((_, j) => j !== i); // its other photos
    const ownScore = productScore(hidden, rest, tuning.mixAverage ? averageLook(rest) : null);
    if (nothing.length > 0 && productScore(hidden, nothing, null) + tuning.nothingLead > ownScore) {
      likeNothing = true;
    }
    for (const id of Object.keys(byProduct)) {
      const otherId = Number(id);
      if (otherId === productId) {
        continue;
      }
      const score = productScore(hidden, byProduct[otherId], averages[otherId]);
      if (score + COACH_LEAD > ownScore) {
        closeCount[otherId] = (closeCount[otherId] ?? 0) + 1;
      }
    }
  }

  if (likeNothing) {
    return { kind: "likeNothing" }; // the worst problem first
  }
  // The item it's mixed up with most
  let worstId = -1;
  for (const id of Object.keys(closeCount)) {
    if (worstId === -1 || closeCount[Number(id)] > closeCount[worstId]) {
      worstId = Number(id);
    }
  }
  if (worstId !== -1) {
    return { kind: "looksLike", productId: worstId };
  }
  return { kind: "good" };
}
