import { SQLiteDatabase } from "expo-sqlite";

import { getSetting, setSetting } from "@/db";

// How Android draws the live camera's picture. "performance" is the quick way
// (the default). On some phones it stays black while the camera itself works;
// "compatible" draws it another way, a little slower. One choice for every
// live camera, remembered in settings ("camera_compatible").
export type CameraView = "performance" | "compatible";

let remembered: CameraView | null = null; // null = not read from settings yet
// Cameras on screen that want to know when the choice changes
const listeners = new Set<(view: CameraView) => void>();

export function knownCameraView(): CameraView | null {
  return remembered;
}

export async function loadCameraView(db: SQLiteDatabase): Promise<CameraView> {
  if (remembered === null) {
    const saved = await getSetting(db, "camera_compatible");
    remembered = saved === "1" ? "compatible" : "performance";
  }
  return remembered;
}

export function saveCameraView(db: SQLiteDatabase, view: CameraView) {
  remembered = view;
  listeners.forEach((tell) => tell(view));
  setSetting(db, "camera_compatible", view === "compatible" ? "1" : "0").catch((error) =>
    console.log("Couldn't save the camera choice:", error)
  );
}

// Call `tell` on every change. Gives back a function that stops it.
export function onCameraViewChange(tell: (view: CameraView) => void): () => void {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}
