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

import { getProductById, getSnapPhotosForMatching, Product, setSnapEmbedding } from "@/db";
import { photoUri } from "@/photos";

const SIZE = 224; // the model's picture size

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

// Photo file (its full uri) → 1024 numbers.
// Steps: shrink to 224 × 224 → read the JPEG's pixels → divide each by 255
// → run the model → make the length 1 (see `similarity` below).
export async function embedPhoto(uri: string): Promise<Float32Array> {
  const model = await loadSnapModel();

  // 1. Cut out the middle square (a camera picture is taller than wide;
  //    Snap photos are already square), then shrink it to 224 × 224.
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(original.width, original.height);
  const context = ImageManipulator.manipulate(uri);
  if (original.width !== original.height) {
    context.crop({
      originX: Math.floor((original.width - side) / 2),
      originY: Math.floor((original.height - side) / 2),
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

  // 4. Run the model. It takes a list of byte blocks and gives back a list
  //    (this model has one input and one output). `await`: the work happens
  //    off the main thread, so the screen doesn't freeze.
  const outputs = await model.run([input.buffer as ArrayBuffer]);
  // .slice() = make our OWN copy. The library reuses the same block of
  // memory for every run, so without a copy, the next photo would overwrite
  // this one's numbers (every photo then looked 100% alike: all 1.00).
  const embedding = new Float32Array(outputs[0]).slice();

  // 5. Make the list's "length" 1 (divide by its size). Then comparing two
  //    photos is just multiplying and adding (see similarity).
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

// Read one saved Snap photo with the model and keep its numbers
export async function saveSnapEmbedding(db: SQLiteDatabase, photoId: number, file: string) {
  const embedding = await embedPhoto(photoUri(file));
  await setSnapEmbedding(db, photoId, embeddingToBytes(embedding));
}

// One product's score for a snap
export type SnapMatch = {
  productId: number;
  score: number; // 0 to 1, its MOST alike Snap photo
};

// A new photo (uri) → products, most alike first.
// Photos that weren't read yet (added in Expo Go, or brought back with Undo)
// are read now, once, and saved.
export async function findSnapMatches(db: SQLiteDatabase, uri: string): Promise<SnapMatch[]> {
  const photos = await getSnapPhotosForMatching(db);
  const snap = await embedPhoto(uri);

  // Each product's best score: { 12: 0.61, 15: 0.2 }
  const best: Record<number, number> = {};
  for (const photo of photos) {
    let embedding: Float32Array;
    if (photo.embedding !== null) {
      embedding = bytesToEmbedding(photo.embedding);
    } else {
      embedding = await embedPhoto(photoUri(photo.file));
      await setSnapEmbedding(db, photo.id, embeddingToBytes(embedding));
    }
    const score = similarity(snap, embedding);
    const current = best[photo.productId];
    if (current === undefined || score > current) {
      best[photo.productId] = score;
    }
  }

  // Turn { id: score } into a list and sort it, biggest score first.
  // Object.keys gives the ids as TEXT, so Number(...) makes them numbers again.
  const matches: SnapMatch[] = [];
  for (const id of Object.keys(best)) {
    matches.push({ productId: Number(id), score: best[Number(id)] });
  }
  matches.sort((a, b) => b.score - a.score);
  return matches;
}

// The Snap sheet's list: the best 3 products, and whether Sarry is sure
export type SnapChoice = {
  product: Product;
  score: number;
};

export type SnapResult = {
  choices: SnapChoice[]; // empty = no Snap photos saved yet
  sure: boolean; // false = even the best is below SNAP_SURE
};

export async function findTopSnapProducts(db: SQLiteDatabase, uri: string): Promise<SnapResult> {
  const matches = await findSnapMatches(db, uri);
  const choices: SnapChoice[] = [];
  for (const match of matches.slice(0, 3)) {
    const product = await getProductById(db, match.productId);
    if (product !== null) {
      choices.push({ product: product, score: match.score });
    }
  }
  const sure = choices.length > 0 && choices[0].score >= SNAP_SURE;
  return { choices: choices, sure: sure };
}
