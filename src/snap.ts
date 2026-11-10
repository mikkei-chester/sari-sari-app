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
  addSnapPhoto,
  countNothingPhotos,
  deleteSnapPhoto,
  getAllSnapTrust,
  getLearnedSnapPhotos,
  getNothingPhotos,
  getProductById,
  getSalesAroundThisHour,
  getSetting,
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

// Hands-free on the live camera doesn't wait for the item to be still: it
// decides when AGREE of the last WINDOW sharp frames show the same item
// (blurry frames are skipped, they don't count either way).
const WINDOW = 4;
const AGREE = 3;
// After an item is registered, it can't be registered again until this many
// frames in a row showed something else (taken away). Selling 2 of the same:
// take it out of the box and back in.
const AWAY_TO_REARM = 3;

// Sarry Dev readout: what the frame Snap got looks like, to see that the
// camera really sends new pictures. light = average brightness (0–255),
// spread = how different the pixels are (about 0 = a blank, one-color frame).
// Both should change when the camera points somewhere else.
export function frameInfo(look: CameraLook): string {
  const pixels = look.main.pixels;
  if (pixels === undefined) {
    return "photo";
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
  return "light " + Math.round(mean) + " · spread " + Math.round(spread);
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
export type SnapTuning = {
  sure: number;
  autoScore: number;
  autoLead: number;
  mixAverage: boolean;
};

// mixAverage on: Mikkei's accuracy test got 26 of 30 with it, 25 without
export const DEFAULT_TUNING: SnapTuning = { sure: 0.35, autoScore: 0.5, autoLead: 0.2, mixAverage: true };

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

// Habit tie-breaker: at most this much is added to a product's score when
// it's often sold around this hour (enough to break a near tie, never more)
export const HABIT_BONUS = 0.04;
// Snap learns from sales: at most this many learned photos per product
// (the oldest goes when a new one comes). Photos you took yourself stay.
export const LEARNED_MAX = 7;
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
export function bytesToEmbedding(bytes: Uint8Array): Float32Array {
  return new Float32Array(bytes.slice().buffer);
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

// The same for the "Not an item" photos (their own table, so their own
// Map: a nothing photo and a product photo can have the same id)
const nothingCache = new Map<number, Float32Array>();

async function nothingEmbedding(db: SQLiteDatabase, photo: NothingPhoto): Promise<Float32Array> {
  const cached = nothingCache.get(photo.id);
  if (cached !== undefined) {
    return cached;
  }
  let embedding: Float32Array;
  if (photo.embedding !== null) {
    embedding = bytesToEmbedding(photo.embedding);
  } else {
    embedding = await embedPhoto(photoUri(photo.file));
    await setNothingEmbedding(db, photo.id, embeddingToBytes(embedding));
  }
  nothingCache.set(photo.id, embedding);
  return embedding;
}

// Every "Not an item" photo's numbers (an empty list = none taken yet)
async function nothingEmbeddings(db: SQLiteDatabase): Promise<Float32Array[]> {
  const photos = await getNothingPhotos(db);
  const list: Float32Array[] = [];
  for (const photo of photos) {
    list.push(await nothingEmbedding(db, photo));
  }
  return list;
}

// Read one new "Not an item" photo with the model now
export async function saveNothingEmbedding(db: SQLiteDatabase, photoId: number, file: string) {
  const embedding = await embedPhoto(photoUri(file));
  await setNothingEmbedding(db, photoId, embeddingToBytes(embedding));
  nothingCache.set(photoId, embedding);
}

// After a backup is restored: everything Snap keeps in memory belongs to
// the OLD data (photo ids can now mean other photos), so forget it all.
// The next camera screen fills it again (prepareSnap).
export function forgetSnapMemory() {
  embeddingCache.clear();
  nothingCache.clear();
  trust = {};
  habitsReadAt = 0;
  preparing = null;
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
      const photos = await getSnapPhotosForMatching(db);
      for (const photo of photos) {
        await photoEmbedding(db, photo);
      }
      await nothingEmbeddings(db);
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
  score: number; // 0 to 1, + the habit bonus
};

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
  const photos = await getSnapPhotosForMatching(db);

  // Each product's photos: { 12: [a, b, c], 15: [d] }
  const byProduct: Record<number, Float32Array[]> = {};
  for (const photo of photos) {
    if (byProduct[photo.productId] === undefined) {
      byProduct[photo.productId] = [];
    }
    byProduct[photo.productId].push(await photoEmbedding(db, photo));
  }

  // Habit tie-breaker: a small bonus for what's usually sold at this hour.
  // { 12: 30, 15: 4 } = how many were sold around this hour lately
  const habits = await habitsNow(db);
  let mostSold = 0;
  for (const id of Object.keys(habits)) {
    mostSold = Math.max(mostSold, habits[Number(id)]);
  }

  // Object.keys gives the ids as TEXT, so Number(...) makes them numbers again
  const matches: SnapMatch[] = [];
  for (const id of Object.keys(byProduct)) {
    const productId = Number(id);
    const own = byProduct[productId];
    const average = tuning.mixAverage ? averageLook(own) : null;
    let best = -1;
    for (const crop of crops) {
      best = Math.max(best, productScore(crop, own, average));
    }
    const sold = habits[productId] ?? 0;
    const bonus = mostSold > 0 ? HABIT_BONUS * (sold / mostSold) : 0;
    matches.push({ productId: productId, score: best + bonus });
  }

  // "Not an item" counts like one more product, with the id NOTHING_ID
  // (no habit bonus). resultFor takes it out of the choices again.
  const nothing = await nothingEmbeddings(db);
  if (nothing.length > 0) {
    let best = -1;
    for (const crop of crops) {
      best = Math.max(best, productScore(crop, nothing, null));
    }
    matches.push({ productId: NOTHING_ID, score: best });
  }
  matches.sort((a, b) => b.score - a.score);
  times.compare = Date.now() - startedAt;
  return matches;
}

// The id "Not an item" gets in the scores. Real products start at 1.
const NOTHING_ID = 0;
// A product must beat "Not an item" by at least this much to count.
// A first guess: the Sarry Dev readout shows both scores to tune it.
export const NOTHING_LEAD = 0.05;
// Snap sells WITHOUT a tap only once there are at least this many "Not an
// item" photos. With just one (say only the empty counter), a hand or a face
// still looks more like a product than like that one photo, so it could be
// sold. Two or more (the empty counter, your hand, your face) cover what
// usually sits in front of the camera. The screens use it too, to say how
// many are still needed.
export const MIN_NOTHING_PHOTOS = 2;

// The Snap choices: the best 3 products, and how sure Sarry is
export type SnapChoice = {
  product: Product;
  score: number;
};

export type SnapResult = {
  choices: SnapChoice[]; // empty = no Snap photos saved yet
  sure: boolean; // false = even the best is below tuning.sure
  clearWinner: boolean; // true = good enough to auto-sell / add by itself
  tapWinner: boolean; // true = good enough to sell when Snap was TAPPED
  nothing: boolean; // true = looks more like a "Not an item" photo: ignore it
  nothingScore: number | null; // how alike to "Not an item" (null = no such photos)
  snap: EmbeddedImage; // the snap itself, to learn from after a sale
};

// After a tap on Snap, number 1 is sold when Sarry is sure and it's at least
// this far ahead of number 2 (less strict than hands-free: you aimed on purpose)
export const TAP_LEAD = 0.05;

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
      choices.push({ product: product, score: match.score });
    }
  }
  const first = choices.length > 0 ? choices[0].score : 0;
  // No number 2 (only one product has Snap photos): its lead is measured
  // from the "sure" line, not from 0. Otherwise ANY view, even the empty
  // counter, looked far ahead and was registered.
  const second = choices.length > 1 ? choices[1].score : tuning.sure;
  // Looks as much like the empty counter / a hand / a face as like the best
  // product: it's nothing to sell, so no "sure", no auto-sell
  const nothing = nothingScore !== null && first < nothingScore + NOTHING_LEAD;
  // Selling WITHOUT asking needs "Not an item" photos (the empty counter, a
  // hand, a face) to compare with. Without them a hand or a face can look
  // "sure" (Mikkei, 2026-11-05: Snap sold things it shouldn't), so Snap only
  // shows its choices then. Since 2026-11-10 ONE photo is not enough either:
  // it needs at least MIN_NOTHING_PHOTOS. The matches don't say how many
  // photos there are (they may be averaged votes), so ask the database.
  const nothingPhotoCount = await countNothingPhotos(db);
  const canSellItself = nothingScore !== null && nothingPhotoCount >= MIN_NOTHING_PHOTOS;
  return {
    choices: choices,
    sure: !nothing && choices.length > 0 && first >= tuning.sure,
    clearWinner: canSellItself && !nothing && first >= tuning.autoScore && first - second >= tuning.autoLead,
    tapWinner: canSellItself && !nothing && first >= tuning.sure && first - second >= TAP_LEAD,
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
// Keeps at most LEARNED_MAX learned photos per product (the oldest goes).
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
    if (picked === null || picked.score < result.nothingScore + NOTHING_LEAD) {
      return null; // looks as much like "Not an item" as like this product
    }
  }
  try {
    const bytes = snap.smallUri !== "" ? await new File(snap.smallUri).bytes() : jpegFromPixels(snap.pixels!);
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
    return photoId;
  } catch (error) {
    console.log("Snap couldn't learn from this sale:", error);
    return null;
  }
}

// Undo on a sale Snap learned from: that snap may show the wrong item, so
// forget it (row + file). Never throws, like learnFromSnap.
export async function forgetLearnedPhoto(db: SQLiteDatabase, photoId: number) {
  try {
    const row = await db.getFirstAsync<{ file: string }>(
      "SELECT file FROM snap_photos WHERE id = ? AND learned = 1",
      photoId
    );
    if (row === null) {
      return; // already gone (pushed out by newer ones)
    }
    await deleteSnapPhoto(db, photoId);
    deletePhotoFile(row.file);
    embeddingCache.delete(photoId);
  } catch (error) {
    console.log("Snap couldn't forget the photo:", error);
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
}

// ─── Earned auto-sell: Snap sells an item by itself only after it was ──
// ─── right about it EARN_PICKS times in a row ─────────────────────────
//
// Every product starts in "ask" mode: the 3 choices show, you tap.
// When Snap's number 1 is the one you tap (and Snap was sure), it gets one
// "right pick". Enough of them = Snap knows this item and may sell it by
// itself. Undo on a Snap sale, or picking another item / None, puts it
// back to 0: it has to earn it again.
export const EARN_PICKS = 3; // was 10, then 5 (Mikkei, 2026-10-29: 3 is enough)

// productId → right picks in a row (a copy of the snap_trust table)
let trust: Record<number, number> = {};

async function loadSnapTrust(db: SQLiteDatabase) {
  trust = await getAllSnapTrust(db);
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
// The scanner takes a small picture every ~1.5 seconds (when it sees no
// barcode) and hands it to look(). look() decides, from picture to picture:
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

// "Egg 0.41 · Bread 0.22" for the readout
export function scoresNote(result: SnapResult): string {
  const parts: string[] = [];
  for (const choice of result.choices.slice(0, 2)) {
    parts.push(choice.product.name + " " + choice.score.toFixed(2));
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
  // Live frames: the last sharp, sure frames (their number 1 and scores)
  private recent: { top: number; matches: SnapMatch[] }[] = [];
  private handledProduct: number | null = null; // the item just registered (live)
  private awayFrames = 0; // frames in a row without that item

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
  // that view now counts as "nothing here". `handled` stays, so it also
  // waits until the view changes before registering anything again.
  wasWrong() {
    if (this.handled !== null) {
      this.addBackground(this.handled);
    }
    this.votes = [];
    this.recent = [];
  }

  // A photo from expo-camera (the older scanner)
  async look(db: SQLiteDatabase, uri: string, size: PictureSize): Promise<HandsFreeLook> {
    return await this.lookAt(db, await embedCamera(uri, size));
  }

  // A live frame (the hand may be moving). `info` = the frame + speed
  // numbers for the Sarry Dev readout.
  async lookAtFrame(db: SQLiteDatabase, frame: LiveFrame): Promise<{ look: HandsFreeLook; info: string }> {
    const cameraLook = await embedLiveFrame(frame);
    const look = await this.decideLive(db, cameraLook);
    return { look: look, info: frameInfo(cameraLook) + " · " + timesNote() };
  }

  private async decideLive(db: SQLiteDatabase, look: CameraLook): Promise<HandsFreeLook> {
    // Blurry (moving too fast): skip this frame, keep the others
    const sharp = look.main.sharpness;
    if (sharp < SHARP_MIN) {
      return { kind: "nothing", note: "blurry (" + Math.round(sharp) + "), skipped" };
    }
    const matches = await scoreSnap(db, [look.main.embedding]);
    const single = await resultFor(db, matches, look.main);
    if (single.choices.length === 0) {
      return { kind: "nothing", note: "no Snap photos yet" };
    }
    const top = single.choices[0].product.id;
    const empty = single.nothing || single.choices[0].score < BACKGROUND_MAX;

    // Something other than the item just registered: count it as "away"
    if (empty || !single.sure || top !== this.handledProduct) {
      this.awayFrames = this.awayFrames + 1;
      if (this.awayFrames >= AWAY_TO_REARM) {
        this.handledProduct = null; // it was taken away: ready for the next one
      }
    } else {
      this.awayFrames = 0;
      return { kind: "nothing", note: "done · take it away for the next one" };
    }

    // The empty counter, a hand, a face: start over
    if (empty) {
      this.recent = [];
      return { kind: "nothing", note: "empty: " + scoresNote(single) };
    }
    if (!single.sure) {
      return { kind: "nothing", note: "not sure: " + scoresNote(single) };
    }

    // Votes: do enough of the last frames agree on this item?
    this.recent.push({ top: top, matches: matches });
    if (this.recent.length > WINDOW) {
      this.recent.shift(); // keep the newest ones
    }
    const agreeing: SnapMatch[][] = [];
    for (const frame of this.recent) {
      if (frame.top === top) {
        agreeing.push(frame.matches);
      }
    }
    if (agreeing.length < AGREE) {
      return { kind: "nothing", note: agreeing.length + " of " + AGREE + ": " + scoresNote(single) };
    }
    const result = await resultFor(db, averageVotes(agreeing), look.main);
    this.recent = [];
    if (!result.sure || result.nothing) {
      return { kind: "nothing", note: "not sure: " + scoresNote(result) };
    }
    this.handledProduct = top;
    this.awayFrames = 0;
    const votesNote = " (" + agreeing.length + " frames)";
    if (result.clearWinner) {
      return { kind: "sell", result: result, note: "clear: " + scoresNote(result) + votesNote };
    }
    // An item Snap has earned (snapKnows) only needs what a Snap tap needs:
    // sure, and a little ahead of number 2. Before, hands-free still wanted a
    // "clear winner" for it, so earned items kept asking (2026-10-29).
    if (result.tapWinner && snapKnows(top)) {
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

// Several pictures' scores → one list: each product's average score
function averageVotes(votes: SnapMatch[][]): SnapMatch[] {
  const total: Record<number, number> = {};
  for (const vote of votes) {
    for (const match of vote) {
      total[match.productId] = (total[match.productId] ?? 0) + match.score;
    }
  }
  const matches: SnapMatch[] = [];
  for (const id of Object.keys(total)) {
    matches.push({ productId: Number(id), score: total[Number(id)] / votes.length });
  }
  matches.sort((a, b) => b.score - a.score);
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
    if (this.taken.length === 0 && similarity(now, this.start) >= CHANGED) {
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
  const photos = await getSnapPhotosForMatching(db);
  const byProduct: Record<number, Float32Array[]> = {};
  for (const photo of photos) {
    if (byProduct[photo.productId] === undefined) {
      byProduct[photo.productId] = [];
    }
    byProduct[photo.productId].push(await photoEmbedding(db, photo));
  }
  const own = byProduct[productId] ?? [];
  if (own.length < 2) {
    return null;
  }
  // Every other item's average look, worked out once
  const averages: Record<number, Float32Array | null> = {};
  for (const id of Object.keys(byProduct)) {
    averages[Number(id)] = tuning.mixAverage ? averageLook(byProduct[Number(id)]) : null;
  }
  const nothing = await nothingEmbeddings(db);

  let likeNothing = false;
  // { 15: 2 } = 2 of this item's photos are close to item 15
  const closeCount: Record<number, number> = {};
  for (let i = 0; i < own.length; i++) {
    const hidden = own[i];
    const rest = own.filter((_, j) => j !== i); // its other photos
    const ownScore = productScore(hidden, rest, tuning.mixAverage ? averageLook(rest) : null);
    if (nothing.length > 0 && productScore(hidden, nothing, null) + NOTHING_LEAD > ownScore) {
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
