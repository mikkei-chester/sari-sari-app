// The feature tour's "stops": parts of the screen that register themselves
// here, so the tour can find where they are and light them up.
//   const ref = useRef<View>(null);
//   useEffect(() => setTourTarget("scan", ref), []);
//   <View ref={ref} collapsable={false}>…</View>
// (collapsable={false}: on Android a plain View with no style can be
// "flattened" away, and then it can't be measured.)
import { RefObject } from "react";
import { View } from "react-native";

// "header" is not a stop: the tour keeps list stops BELOW the fixed header
export type TourTarget = "search" | "money" | "tiles" | "products" | "scan" | "bell" | "header";

// A plain object outside any component: the tour and the screens share it
const targets: Partial<Record<TourTarget, RefObject<View | null>>> = {};

export function setTourTarget(name: TourTarget, ref: RefObject<View | null>) {
  targets[name] = ref;
}

export type Box = { x: number; y: number; width: number; height: number };

// Where a stop is on the screen right now (null = not on screen / unknown).
// measureInWindow answers LATER (a callback), so it's wrapped in a Promise
// to use with `await` (same idea as askYesNo in src/confirm.ts).
export function measureTarget(name: TourTarget): Promise<Box | null> {
  const ref = targets[name];
  return ref !== undefined ? measureRef(ref) : Promise.resolve(null);
}

// Same, for any view (the tour also measures its own dark cover)
export function measureRef(ref: RefObject<View | null>): Promise<Box | null> {
  return new Promise((resolve) => {
    const view = ref.current;
    if (view === null || view === undefined) {
      resolve(null);
      return;
    }
    view.measureInWindow((x, y, width, height) => {
      if (width === 0 || height === 0) {
        resolve(null);
      } else {
        resolve({ x: x, y: y, width: width, height: height });
      }
    });
  });
}
