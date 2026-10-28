// The live camera (src/components/LiveScanner.tsx, VisionCamera) — if this
// build of the app has it. It doesn't in:
//   - Expo Go (no Snap at all), and
//   - a Sarry Dev build made before VisionCamera was added.
// Then the selling screens use the older BarcodeScanner (expo-camera), so
// nothing crashes.
//
// `require` inside the function (not `import` at the top): the file is only
// loaded when its native part is really there.
// `typeof import(...)` only borrows the component's TYPE for TypeScript.
import { snapNeedsDevBuild } from "@/snap";

type LiveScannerComponent = typeof import("@/components/LiveScanner").default;

function loadLiveScanner(): LiveScannerComponent | null {
  if (snapNeedsDevBuild()) {
    return null;
  }
  try {
    // NitroModules is in every Sarry Dev build (the Snap model uses it).
    // hasHybridObject = "is this native part inside this build?"
    const { NitroModules } = require("react-native-nitro-modules");
    if (!NitroModules.hasHybridObject("CameraFactory") || !NitroModules.hasHybridObject("ResizerFactory")) {
      console.log("Live camera not in this build: using the older camera (make a new Sarry Dev build)");
      return null;
    }
    return require("@/components/LiveScanner").default;
  } catch (error) {
    console.log("Couldn't load the live camera:", error);
    return null;
  }
}

// null = use BarcodeScanner
export const LiveScanner: LiveScannerComponent | null = loadLiveScanner();
