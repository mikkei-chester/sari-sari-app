// The outline around an item: Google's small MagicTouch model (6 MB) looks at
// the picture in the camera's box and marks which pixels belong to whatever is
// in the middle. Only Train Snap uses it, AFTER Snap's answer: it makes the
// answer easier to see, it doesn't help Snap recognize anything.
// Why this one: vault/02 Decisions/Outline around the item - MagicTouch tested.md
import { Asset } from "expo-asset";
import type { TfliteModel } from "react-native-fast-tflite";

import { MASK_SIZE, outlinePath } from "@/outlineShape";
import { MODEL_SIZE } from "@/snap";

const DOT = 3; // the "look here" dot in the middle, in pixels from its center

let model: TfliteModel | null = null;
let wanted = false; // Train Snap is open
// The work in line. Each new piece waits for the one before (.then), so the
// model is never closed while it's still running.
let line: Promise<unknown> = Promise.resolve();

// Put a piece of work at the end of the line
function inLine<T>(work: () => Promise<T>): Promise<T> {
  const result = line.then(work);
  line = result.catch(() => {}); // a failed piece doesn't block the next one
  return result;
}

// Train Snap opens: load the model ahead, so the first outline isn't late
export function openOutline(): void {
  wanted = true;
  inLine(loadModel).catch((error) => console.log("Couldn't load the outline model:", error));
}

// Train Snap closes: give back the memory (about 90 MB)
export function closeOutline(): void {
  wanted = false;
  inLine(async () => {
    if (!wanted && model !== null) {
      model.dispose();
      model = null;
    }
  });
}

async function loadModel(): Promise<TfliteModel | null> {
  if (model === null && wanted) {
    // Required here, not at the top: loading this library would crash Expo Go
    const tflite = require("react-native-fast-tflite");
    // A real file first, like Snap's own model (see loadSnapModel in snap.ts)
    const asset = await Asset.fromModule(require("../assets/models/outline.tflite")).downloadAsync();
    if (asset.localUri === null) {
      throw new Error("The outline model file couldn't be opened.");
    }
    model = await tflite.loadTensorflowModel({ url: asset.localUri }, []);
  }
  return model;
}

// The picture Snap looked at (224 × 224, red green blue) → an SVG path in a
// 100 × 100 drawing. null = no outline to trust, or it failed: keep the box.
export function findOutline(pixels: Uint8Array): Promise<string | null> {
  return inLine(async () => {
    try {
      const ready = await loadModel();
      if (ready === null) {
        return null; // Train Snap was closed meanwhile
      }
      const outputs = await ready.run([modelInput(pixels).buffer as ArrayBuffer]);
      return outlinePath(new Float32Array(outputs[0]));
    } catch (error) {
      console.log("Couldn't outline the item:", error);
      return null;
    }
  });
}

// Stretch the picture to the model's 512 × 512, smoothly: each new pixel is a
// mix of the 4 old ones around it. The model wants 4 numbers per pixel: red,
// green, blue (0 to 1), and 1 on the dot.
function modelInput(pixels: Uint8Array): Float32Array {
  const input = new Float32Array(MASK_SIZE * MASK_SIZE * 4);
  const last = MODEL_SIZE - 1;

  // For each column: the old pixel on its left, the one on its right (× 3:
  // three numbers per pixel), and how much of the right one to take. Worked
  // out once, because every row uses the same ones.
  const left = new Int32Array(MASK_SIZE);
  const right = new Int32Array(MASK_SIZE);
  const part = new Float32Array(MASK_SIZE);
  for (let x = 0; x < MASK_SIZE; x++) {
    const at = Math.min(last, Math.max(0, ((x + 0.5) * MODEL_SIZE) / MASK_SIZE - 0.5));
    left[x] = Math.floor(at) * 3;
    right[x] = Math.min(last, Math.floor(at) + 1) * 3;
    part[x] = at - Math.floor(at);
  }

  let k = 0;
  for (let y = 0; y < MASK_SIZE; y++) {
    // Rows use the same numbers as columns: the picture is a square
    const top = left[y] * MODEL_SIZE;
    const bottom = right[y] * MODEL_SIZE;
    const down = part[y];
    for (let x = 0; x < MASK_SIZE; x++) {
      const l = left[x];
      const r = right[x];
      const across = part[x];
      for (let c = 0; c < 3; c++) {
        const above = pixels[top + l + c] * (1 - across) + pixels[top + r + c] * across;
        const below = pixels[bottom + l + c] * (1 - across) + pixels[bottom + r + c] * across;
        input[k + c] = (above * (1 - down) + below * down) / 255;
      }
      k = k + 4;
    }
  }

  const middle = MASK_SIZE / 2;
  for (let y = -DOT; y <= DOT; y++) {
    for (let x = -DOT; x <= DOT; x++) {
      if (x * x + y * y <= DOT * DOT) {
        input[((middle + y) * MASK_SIZE + middle + x) * 4 + 3] = 1;
      }
    }
  }
  return input;
}
