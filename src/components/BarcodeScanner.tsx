import { BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import SarryIcon from "@/components/SarryIcon";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { Facing, knownFacing, loadFacing, saveFacing } from "@/cameraFacing";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type BarcodeScannerProps = {
  // Called once with the code (as text) when a barcode is read.
  // The parent screen decides what to do with it.
  onScanned: (code: string) => void;
  // If given: a round Snap button on the camera. Tapping it takes a picture
  // with THIS camera (for items without a barcode) and gives its file uri
  // and size. Leave it out where Snap can't run (Expo Go).
  onSnap?: (uri: string, size: { width: number; height: number }) => void;
  // If given: hands-free Snap. About every 2 seconds (while no barcode is in
  // view) a small picture is taken by itself and handed over; the screen
  // decides what's in it (HandsFreeSnap in src/snap.ts).
  onAutoPicture?: (uri: string, size: { width: number; height: number }) => Promise<void>;
};

// Front or back camera: the same remembered choice on every scanner (src/cameraFacing.ts)

// Snap pictures don't need the full 12 megapixels: the smallest size the
// camera offers with at least SNAP_PICTURE_MIN pixels on its short side is
// several times quicker to take and to shrink. Found once per camera
// (front / back) and kept here. undefined = not looked up yet, null = use
// the camera's normal size.
const SNAP_PICTURE_MIN = 720;
const smallPictureSize: Record<Facing, string | null | undefined> = { back: undefined, front: undefined };

// "1920x1080" sizes → the smallest one with a short side of at least `min`
function pickSmallSize(sizes: string[], min: number): string | null {
  let best: string | null = null;
  let bestPixels = Infinity;
  for (const size of sizes) {
    const parts = size.split("x");
    const w = parseInt(parts[0], 10);
    const h = parseInt(parts[1], 10);
    if (isNaN(w) || isNaN(h) || Math.min(w, h) < min) {
      continue;
    }
    if (w * h < bestPixels) {
      bestPixels = w * h;
      best = size;
    }
  }
  return best;
}

// Hands-free Snap: how often a picture is taken, and how long a barcode
// "counts" after it was last seen (a barcode in view = no pictures)
const AUTO_EVERY_MS = 1500; // each picture makes some phones' preview stutter for a moment
const BARCODE_QUIET_MS = 1500;

// How long the frame stays green before the result is handed over (ms),
// so you can see the scanner "lock on" to the barcode
const FOUND_DELAY_MS = 300;

// The camera + permission part, shared by every screen that scans.
// It reads ONE code, shows a green frame for a moment, calls onScanned, then pauses.
// Extras: a square frame to aim with, 2× zoom for small barcodes, a flashlight.
export default function BarcodeScanner(props: BarcodeScannerProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // A ref = a direct handle on the camera, to call takePictureAsync on it
  // (like getElementById on a web page)
  const cameraRef = useRef<CameraView>(null);
  // true while a Snap picture is being taken. A ref, not state: changing it
  // doesn't redraw, so the camera's settings stay exactly the same.
  // (Turning barcode reading off REBUILDS the camera on Android, and a
  // picture taken at that moment fails: "Failed to capture image".)
  const snappingRef = useRef(false);
  // Hands-free Snap: is the camera ready, when was a barcode last seen, and
  // the screen's newest callback (a ref: the loop below always calls the
  // newest one without restarting)
  const cameraReadyRef = useRef(false);
  const lastBarcodeAtRef = useRef(0);
  const autoPictureRef = useRef(props.onAutoPicture);
  autoPictureRef.current = props.onAutoPicture;
  const autoOn = props.onAutoPicture !== undefined;

  // The hands-free loop: wait a second, take a small silent picture, let the
  // screen look at it, repeat. It stops when the camera goes away (the
  // `return` function runs then and sets stopped).
  useEffect(() => {
    if (!autoOn) {
      return;
    }
    let stopped = false;
    // `new Promise` + setTimeout = a pause we can `await`
    const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

    async function loop() {
      while (!stopped) {
        await pause(AUTO_EVERY_MS);
        const busy = snappingRef.current || !cameraReadyRef.current || cameraRef.current === null;
        const barcodeInView = Date.now() - lastBarcodeAtRef.current < BARCODE_QUIET_MS;
        if (stopped || busy || barcodeInView || autoPictureRef.current === undefined) {
          continue;
        }
        // Same as a Snap: barcodes are ignored while the picture is taken,
        // and NO camera setting changes (that would restart the camera)
        snappingRef.current = true;
        try {
          const picture = await cameraRef.current!.takePictureAsync({ quality: 0.5, shutterSound: false });
          snappingRef.current = false;
          if (!stopped) {
            await autoPictureRef.current(picture.uri, { width: picture.width, height: picture.height });
          }
        } catch (error) {
          console.log("Hands-free Snap picture didn't work:", error);
        }
        snappingRef.current = false;
      }
    }

    loop();
    return () => {
      stopped = true;
    };
  }, [autoOn]);
  // `permission` = has the user allowed the camera? (null while still checking)
  // `requestPermission` = shows the phone's "Allow camera?" popup
  const [permission, requestPermission] = useCameraPermissions();

  // true after a code is read, so we don't call onScanned many times
  // (and the frame turns green)
  const [found, setFound] = useState(false);
  // false = normal, true = zoomed in (for small barcodes)
  const [zoomed, setZoomed] = useState(false);
  // the phone's flashlight, for a dark store
  const [torchOn, setTorchOn] = useState(false);
  // The camera box's size (from onLayout), so the aiming frame fits in it
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  // The shutter looks pressed while a Snap picture is being taken
  const [snapping, setSnapping] = useState(false);
  // which camera: "back" (normal) or "front" (the selfie camera)
  const db = useSQLiteContext();
  const [facing, setFacing] = useState<Facing>(knownFacing() ?? "back");

  // The first scanner after the app starts reads the saved choice
  useEffect(() => {
    if (knownFacing() !== null) {
      return;
    }
    loadFacing(db)
      .then(setFacing)
      .catch((error) => console.log("Couldn't load the camera choice:", error));
  }, []);

  // The small picture size for Snap (see smallPictureSize), once known
  const [pictureSize, setPictureSize] = useState<string | null | undefined>(smallPictureSize[facing]);

  // The camera is ready. With Snap, the first time for this camera: look up
  // the small picture size. Setting it restarts the camera once (then this
  // runs again, and now the size is known).
  async function handleCameraReady() {
    cameraReadyRef.current = true;
    if (props.onSnap === undefined && props.onAutoPicture === undefined) {
      return;
    }
    if (smallPictureSize[facing] !== undefined) {
      if (pictureSize !== smallPictureSize[facing]) {
        setPictureSize(smallPictureSize[facing]);
      }
      return;
    }
    try {
      const sizes = await cameraRef.current!.getAvailablePictureSizesAsync();
      smallPictureSize[facing] = pickSmallSize(sizes, SNAP_PICTURE_MIN);
    } catch (error) {
      smallPictureSize[facing] = null; // keep the normal size
    }
    if (smallPictureSize[facing] !== null) {
      cameraReadyRef.current = false; // the camera restarts with the new size
      setPictureSize(smallPictureSize[facing]);
    }
  }

  // The flip button: switch, and remember it for every scanner
  function flipCamera() {
    if (snappingRef.current) {
      return; // a picture is being taken: switching now would make it fail
    }
    const next: Facing = facing === "back" ? "front" : "back";
    saveFacing(db, next);
    cameraReadyRef.current = false; // the camera restarts
    setPictureSize(smallPictureSize[next]);
    setFacing(next);
    setTorchOn(false); // the front camera has no flashlight
  }

  // The camera calls this many times per second while a barcode is in view.
  function handleScanned(result: BarcodeScanningResult) {
    lastBarcodeAtRef.current = Date.now(); // hands-free waits while a barcode is in view
    if (snappingRef.current) {
      return; // taking a Snap picture: ignore barcodes for now
    }
    setFound(true);
    // Wait a moment so the green frame is visible, then hand over the code
    setTimeout(() => {
      props.onScanned(result.data);
    }, FOUND_DELAY_MS);
  }

  // Snap: stop reading barcodes, take a picture, hand over its uri
  async function handleSnap() {
    if (cameraRef.current === null || props.onSnap === undefined) {
      return;
    }
    if (snappingRef.current) {
      return; // already taking one
    }
    snappingRef.current = true;
    setSnapping(true); // only greys the shutter; the camera's props don't change
    try {
      // Lower quality = a smaller file, ready sooner (Snap shrinks it to
      // 224 × 224 anyway). No shutter sound at a busy counter.
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.6, shutterSound: false });
      props.onSnap(picture.uri, { width: picture.width, height: picture.height });
    } catch (error) {
      console.log("Couldn't take the Snap picture:", error);
    }
    snappingRef.current = false;
    setSnapping(false);
  }

  // Still asking the phone about permission
  if (permission === null) {
    return null;
  }

  // Not allowed yet: explain why and ask
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{t("scanner.needCamera")}</Text>
        <Button title={t("scanner.allowCamera")} cartoon="camera" color="blue" onPress={requestPermission} />
      </View>
    );
  }

  const frameColor = found ? colors.green : colors.white;
  const hasSnap = props.onSnap !== undefined;

  // The aiming frame: 220 × 154 at most, smaller in a short or narrow camera
  // (Counter Mode), leaving room for the round buttons on the right and the
  // Snap pill at the bottom so nothing sits on the frame's corners.
  let frameWidth = FRAME_SIZE;
  let frameHeight = FRAME_SIZE * 0.7;
  if (box !== null) {
    const sideRoom = hasSnap ? 70 : 16; // the buttons' column on the right (both sides, to stay centered)
    const bottomRoom = 16; // Snap and the buttons stand in the side columns now
    frameWidth = Math.max(100, Math.min(FRAME_SIZE, box.width - sideRoom * 2));
    frameHeight = Math.max(60, Math.min(FRAME_SIZE * 0.7, box.height - bottomRoom * 2));
  }

  return (
    <View
      style={styles.wrap}
      onLayout={(event) => setBox({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
    >
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill} // fill the whole box
        facing={facing}
        zoom={zoomed ? 0.3 : 0} // 0 = normal … 1 = most zoom
        enableTorch={torchOn && facing === "back"} // the front camera has no flashlight
        // The kinds of barcodes on store products (and QR codes)
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"],
        }}
        // undefined = stop scanning. So after the first code, it stops.
        onBarcodeScanned={found ? undefined : handleScanned}
        pictureSize={hasSnap ? pictureSize ?? undefined : undefined}
        onCameraReady={handleCameraReady}
      />

      {/* The aiming frame: 4 corner brackets in the middle.
          pointerEvents="none" = taps go through it to whatever is below */}
      <View style={styles.overlay} pointerEvents="none">
        <View style={{ width: frameWidth, height: frameHeight }}>
          <View style={[styles.corner, styles.topLeft, { borderColor: frameColor }]} />
          <View style={[styles.corner, styles.topRight, { borderColor: frameColor }]} />
          <View style={[styles.corner, styles.bottomLeft, { borderColor: frameColor }]} />
          <View style={[styles.corner, styles.bottomRight, { borderColor: frameColor }]} />
        </View>
        {/* With Snap, the hint is under the camera (the screen's message) */}
        {found ? (
          <Text style={styles.aimText}>{t("scanner.found")}</Text>
        ) : !hasSnap ? (
          <Text style={styles.aimText}>{t("scanner.aim")}</Text>
        ) : null}
      </View>

      {/* Snap: a round button on the left, across from the controls, so
          nothing sits on the frame's corners */}
      {props.onSnap !== undefined ? (
        <View style={styles.snapColumn} pointerEvents="box-none">
          <Pressable
            style={({ pressed }) => [styles.snapRound, pressed || snapping ? styles.snapPressed : null]}
            onPress={handleSnap}
            disabled={snapping || found}
            hitSlop={8} // a bigger tap area than it looks
            accessibilityRole="button"
            accessibilityLabel={t("scanner.snapLabel")}
          >
            <SarryIcon name="camera" size={24} />
          </Pressable>
          <Text style={styles.snapLabel} numberOfLines={1} pointerEvents="none">
            {t("scanner.snap")}
          </Text>
        </View>
      ) : null}

      {/* Round buttons on the camera: zoom and flashlight */}
      {/* With Snap, the round buttons stand in a column on the right, away
          from the frame and the Snap pill */}
      <View style={[styles.controls, hasSnap ? styles.controlsSide : null]} pointerEvents="box-none">
        <Pressable
          style={styles.control}
          onPress={() => setZoomed(!zoomed)}
          accessibilityRole="button"
          accessibilityLabel={t("scanner.zoom")}
        >
          <Text style={styles.controlText}>{zoomed ? "2×" : "1×"}</Text>
        </Pressable>
        {facing === "back" ? (
          <Pressable
            style={styles.control}
            onPress={() => setTorchOn(!torchOn)}
            accessibilityRole="button"
            accessibilityLabel={t("scanner.flashlight")}
          >
            <Icon name={torchOn ? "flashlight-on" : "flashlight-off"} size={20} color={colors.white} />
          </Pressable>
        ) : null}
        {/* Front / back camera, on every scanner */}
        <Pressable
          style={styles.control}
          onPress={flipCamera}
          accessibilityRole="button"
          accessibilityLabel={facing === "back" ? t("scanner.useFront") : t("scanner.useBack")}
        >
          <Icon name="cameraswitch" size={20} color={colors.white} />
        </Pressable>
      </View>
    </View>
  );
}

const FRAME_SIZE = 220; // the aiming square, in pixels
const CORNER_SIZE = 34; // how long each bracket is
const CORNER_WIDTH = 4; // how thick

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      flex: 1,
      backgroundColor: colors.black,
    },
    // Covers the camera exactly, and centers the frame in it
    overlay: {
      position: "absolute", // on top of the camera, from edge to edge
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    corner: {
      position: "absolute", // placed by top/left/right/bottom below
      width: CORNER_SIZE,
      height: CORNER_SIZE,
    },
    // Each corner only draws the two borders that make its "L"
    topLeft: {
      top: 0,
      left: 0,
      borderTopWidth: CORNER_WIDTH,
      borderLeftWidth: CORNER_WIDTH,
      borderTopLeftRadius: 12,
    },
    topRight: {
      top: 0,
      right: 0,
      borderTopWidth: CORNER_WIDTH,
      borderRightWidth: CORNER_WIDTH,
      borderTopRightRadius: 12,
    },
    bottomLeft: {
      bottom: 0,
      left: 0,
      borderBottomWidth: CORNER_WIDTH,
      borderLeftWidth: CORNER_WIDTH,
      borderBottomLeftRadius: 12,
    },
    bottomRight: {
      bottom: 0,
      right: 0,
      borderBottomWidth: CORNER_WIDTH,
      borderRightWidth: CORNER_WIDTH,
      borderBottomRightRadius: 12,
    },
    aimText: {
      marginTop: 14,
      color: colors.white,
      fontSize: font(13),
      fontFamily: fonts.label,
      textShadowColor: "rgba(0, 0, 0, 0.6)", // readable on any background
      textShadowRadius: 4,
    },
    // Snap's column on the left, the same height as the controls on the right
    snapColumn: {
      position: "absolute",
      left: 6,
      top: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    snapRound: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.white, // white on the camera, like a phone's buttons
      alignItems: "center",
      justifyContent: "center",
    },
    // Its own dark backing, like the controls: readable on a bright picture
    snapLabel: {
      marginTop: 4,
      paddingHorizontal: 7,
      paddingVertical: 1,
      borderRadius: 999,
      overflow: "hidden",
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      color: colors.white,
      fontSize: font(12),
      fontFamily: fonts.label,
    },
    snapPressed: {
      opacity: 0.6,
    },
    controlsSide: {
      right: 8,
      top: 0,
      bottom: 0,
      flexDirection: "column",
      justifyContent: "center",
      gap: 6,
    },
    controls: {
      position: "absolute",
      right: 12,
      bottom: 12,
      flexDirection: "row",
      gap: 8,
    },
    control: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: "rgba(0, 0, 0, 0.45)", // dark, see-through
      alignItems: "center",
      justifyContent: "center",
    },
    controlText: {
      color: colors.white,
      fontFamily: fonts.label,
      fontSize: font(14),
    },
    center: {
      flex: 1,
      padding: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
    },
    message: {
      fontSize: font(16),
      textAlign: "center",
      marginBottom: 12,
      color: colors.text,
    },
  });
}
