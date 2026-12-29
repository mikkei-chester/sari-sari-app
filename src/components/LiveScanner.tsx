// The live camera for selling (Scan to sell, Counter Mode), built on
// VisionCamera. Unlike BarcodeScanner (expo-camera), it never takes photos:
// it reads the camera's video frames directly, so hands-free Snap can look
// a few times per second without the preview stuttering.
//
// It needs native code, so it only exists in the Sarry Dev build and real
// builds. Screens load this file with `require` only there (Expo Go keeps
// using BarcodeScanner).
//
// How a frame travels:
//   camera → onFrame (a "worklet": a small function running on the camera's
//   own thread) → the GPU resizer shrinks the middle square → the box is cut
//   out and the Snap MODEL RUNS RIGHT THERE (runSync) → only its 1024 numbers
//   + the small box picture go to the app's normal JavaScript (scheduleOnRN)
//   → props.onFrame. If that ever fails, it falls back to the older way:
//   the whole 448 × 448 square is sent and the model runs in the app.
// While the app is still busy with one frame, new ones are skipped (the
// `busy` flag), so nothing piles up.
import { useIsFocused } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { Camera, Frame, useCameraPermission, useFrameOutput } from "react-native-vision-camera";
import { Barcode, TargetBarcodeFormat, useBarcodeScannerOutput } from "react-native-vision-camera-barcode-scanner";
import { useResizer } from "react-native-vision-camera-resizer";
import { createSynchronizable, scheduleOnRN } from "react-native-worklets";
// `import type`: only the type, no code (the model itself comes from loadSnapModel)
import type { TfliteModel } from "react-native-fast-tflite";

import SarryIcon from "@/components/SarryIcon";
import ScanCorners from "@/components/ScanCorners";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { Facing, knownFacing, loadFacing, saveFacing } from "@/cameraFacing";
import { CameraView, knownCameraView, loadCameraView, onCameraViewChange, saveCameraView } from "@/cameraView";
import { BOX_RESIZE, CameraOrientation, LIVE_SIZE, LiveFrame, loadSnapModel, MODEL_SIZE, SNAP_BOX } from "@/snap";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type LiveScannerProps = {
  // A barcode was read (once; the screen pauses the scanner after it)
  onScanned: (code: string) => void;
  // A frame for Snap: hands-free ones a few times per second (when
  // `handsFree`), or one right after the Snap pill is tapped (manual: true)
  onFrame: (frame: LiveFrame) => Promise<void>;
  handsFree: boolean;
  // true = the screen is resting (after a sale): the camera keeps running
  // (so it's instant again afterwards) but nothing is read
  paused: boolean;
  // Shown on top of the camera (e.g. the screen's ✓ while paused)
  overlay?: ReactNode;
  // The pill's word (default "Snap"; the guided Snap photos say "Take it now")
  pillLabel?: string;
  // true = the pill turns green: the screen is pointing at it ("Already in
  // the box? Tap Take it now"). No animation, just the color.
  pillLit?: boolean;
  // Snap's answer, shown right in the box: the picture it looked at stays
  // there with a name tag, and the corners close around it in green when Snap
  // knows the item. null / not given = the normal live box.
  snapped?: Snapped | null;
};

export type Snapped = {
  uri: string; // the picture Snap looked at (exactly what was in the box)
  label: string; // the words on the tag
  known: boolean; // true = green corners and a ✓
  // The line around the item itself (src/outline.ts), in a 100 × 100 drawing.
  // It comes a moment after the answer; null = not there (yet): a ring
  // around the whole picture instead
  outline: string | null;
};

// The barcode kinds on store products (and QR codes). Outside the component
// so it's the same list every time (a new list would restart the scanner).
const BARCODE_FORMATS: TargetBarcodeFormat[] = ["ean-13", "ean-8", "upc-a", "upc-e", "code-128", "code-39", "qr-code"];
// Hands-free: at most one frame every this many ms (about 12 per second;
// the `busy` flag skips frames while the app still works on one)
const HANDS_FREE_EVERY_MS = 80;
// A barcode in view = no hands-free frames for this long
const BARCODE_QUIET_MS = 1500;
// How long the frame stays green before the code is handed over (ms)
const FOUND_DELAY_MS = 300;
// No picture after this long = say so, with "Try again" (a slow phone needs
// a few seconds to open the camera)
const NO_PICTURE_MS = 8000;

export default function LiveScanner(props: LiveScannerProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const permission = useCameraPermission();

  const [facing, setFacing] = useState<Facing>(knownFacing() ?? "back");
  const [zoomed, setZoomed] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [found, setFound] = useState(false); // a barcode was just read (green frame)
  // The camera area's size on screen, to draw the "hold it here" box
  const [area, setArea] = useState({ width: 0, height: 0 });
  // The Snap model, for the camera's thread (null = not loaded yet)
  const [model, setModel] = useState<TfliteModel | null>(null);
  useEffect(() => {
    loadSnapModel()
      .then((loaded) => setModel(loaded))
      .catch((error) => console.log("Couldn't load the Snap model for the camera:", error));
  }, []);

  // Android blocks the camera for apps that aren't on screen ("Camera is
  // disabled"), so the camera only runs while this screen is showing AND
  // the app is in front (not behind another app / screen off).
  const screenShowing = useIsFocused();
  const [appInFront, setAppInFront] = useState(AppState.currentState === "active");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setAppInFront(state === "active");
    });
    return () => subscription.remove();
  }, []);
  // "Try again" turns the camera off for a moment, then on again
  const [restarting, setRestarting] = useState(false);
  const cameraOn = screenShowing && appInFront && !restarting;

  // How the picture is drawn (src/cameraView.ts), and whether it ever came
  const [view, setView] = useState<CameraView>(knownCameraView() ?? "performance");
  const pictureCameRef = useRef(false);
  const [noPicture, setNoPicture] = useState(false);
  useEffect(() => {
    loadCameraView(db)
      .then(setView)
      .catch((error) => console.log("Couldn't load the camera choice:", error));
    return onCameraViewChange(setView);
  }, []);
  // Wait for the first picture. Leaving the screen stops the clock.
  useEffect(() => {
    if (!cameraOn || !permission.hasPermission || pictureCameRef.current) {
      return;
    }
    const timer = setTimeout(() => {
      // The picture came while the clock was running: the camera is fine
      if (pictureCameRef.current) {
        return;
      }
      setNoPicture(true);
      console.log(`Couldn't show the camera picture (${view}, ${facing})`); // into the Error log
    }, NO_PICTURE_MS);
    return () => clearTimeout(timer);
  }, [cameraOn, permission.hasPermission, view, facing]);

  function handlePicture() {
    pictureCameRef.current = true;
    setNoPicture(false);
  }

  // Close and open the camera, and on Android draw the picture the other way
  function tryAgain() {
    setNoPicture(false);
    if (Platform.OS === "android") {
      saveCameraView(db, view === "performance" ? "compatible" : "performance");
    }
    setRestarting(true);
    setTimeout(() => setRestarting(false), 500);
  }

  useEffect(() => {
    if (knownFacing() === null) {
      loadFacing(db)
        .then(setFacing)
        .catch((error) => console.log("Couldn't load the camera choice:", error));
    }
  }, []);

  // Values shared with the camera's thread. A "synchronizable" is a box both
  // threads can read and write (a normal variable can't cross threads).
  // useMemo with [] = made once and kept.
  const shared = useMemo(
    () => ({
      busy: createSynchronizable(false), // the app is still handling a frame
      snapWanted: createSynchronizable(false), // the Snap pill was tapped
      paused: createSynchronizable(props.paused),
      handsFree: createSynchronizable(props.handsFree),
      lastSentAt: createSynchronizable(0), // when the last hands-free frame went
      lastBarcodeAt: createSynchronizable(0), // when a barcode was last seen
      modelFailed: createSynchronizable(false), // the camera-thread model broke: use the older way
    }),
    []
  );

  // Keep the shared boxes up to date with the props
  useEffect(() => {
    shared.paused.setBlocking(props.paused);
    if (!props.paused) {
      setFound(false); // ready for the next barcode
    }
  }, [props.paused]);
  useEffect(() => {
    shared.handsFree.setBlocking(props.handsFree);
  }, [props.handsFree]);

  // The GPU resizer: any frame → the middle square, 448 × 448, RGB, 0–255
  const { resizer } = useResizer({
    width: LIVE_SIZE,
    height: LIVE_SIZE,
    channelOrder: "rgb",
    dataType: "uint8",
    scaleMode: "cover",
    pixelLayout: "interleaved",
  });

  // The same, but cut to 345 × 345: its middle 224 × 224 is exactly the box
  const boxResizer = useResizer({
    width: BOX_RESIZE,
    height: BOX_RESIZE,
    channelOrder: "rgb",
    dataType: "uint8",
    scaleMode: "cover",
    pixelLayout: "interleaved",
  }).resizer;

  // Back on the app's normal thread: hand the frame to the screen, then
  // let the camera thread send the next one
  const onFrameRef = useRef(props.onFrame);
  onFrameRef.current = props.onFrame;
  const deliver = useCallback(
    async (buffer: ArrayBuffer, orientation: string, mirrored: boolean, manual: boolean, sentAt: number) => {
      try {
        await onFrameRef.current({
          pixels: new Uint8Array(buffer),
          embedding: null,
          modelMs: 0,
          orientation: orientation as CameraOrientation,
          mirrored: mirrored,
          manual: manual,
          sentAt: sentAt,
        });
      } catch (error) {
        console.log("Couldn't check the camera frame:", error);
      }
      shared.busy.setBlocking(false);
    },
    []
  );

  // The same, when the model already ran on the camera's thread
  const deliverEmbedded = useCallback(
    async (embedding: ArrayBuffer, box: ArrayBuffer, manual: boolean, sentAt: number, modelMs: number) => {
      try {
        await onFrameRef.current({
          pixels: new Uint8Array(box),
          embedding: new Float32Array(embedding),
          modelMs: modelMs,
          orientation: "up",
          mirrored: false,
          manual: manual,
          sentAt: sentAt,
        });
      } catch (error) {
        console.log("Couldn't check the camera frame:", error);
      }
      shared.busy.setBlocking(false);
    },
    []
  );

  // Runs on the camera's thread for EVERY frame (30 per second): decide
  // quickly whether to send this one, and always give the frame back.
  const onFrame = useCallback(
    (frame: Frame) => {
      "worklet";
      try {
        if (resizer == null || shared.paused.getDirty()) {
          return;
        }
        const now = Date.now();
        const manual = shared.snapWanted.getDirty();
        // Busy with a hands-free frame: skip, unless Snap was tapped (a tap
        // never waits in line; the screen drops the hands-free answer)
        if (shared.busy.getDirty() && !manual) {
          return;
        }
        const handsFreeDue =
          shared.handsFree.getDirty() &&
          now - shared.lastSentAt.getDirty() >= HANDS_FREE_EVERY_MS &&
          now - shared.lastBarcodeAt.getDirty() >= BARCODE_QUIET_MS;
        if (!manual && !handsFreeDue) {
          return;
        }
        shared.busy.setBlocking(true);
        shared.snapWanted.setBlocking(false);
        shared.lastSentAt.setBlocking(now);

        // The quick way: run the model here, on the camera's thread. Only for
        // upright, not mirrored frames (the box can't be turned here).
        const upright = frame.orientation === "up" && !frame.isMirrored;
        if (model != null && boxResizer != null && upright && !shared.modelFailed.getDirty()) {
          try {
            const shrunk = boxResizer.resize(frame);
            const all = new Uint8Array(shrunk.getPixelBuffer());
            // Cut out the middle MODEL_SIZE square (the box), row by row.
            // `box` keeps the 0–255 pixels (sharpness, learning); `input`
            // is the same divided by 255, the way the model wants it.
            const box = new Uint8Array(MODEL_SIZE * MODEL_SIZE * 3);
            const input = new Float32Array(MODEL_SIZE * MODEL_SIZE * 3);
            const offset = Math.floor((BOX_RESIZE - MODEL_SIZE) / 2);
            const rowLength = MODEL_SIZE * 3;
            let k = 0;
            for (let y = 0; y < MODEL_SIZE; y++) {
              const from = ((y + offset) * BOX_RESIZE + offset) * 3;
              for (let i = 0; i < rowLength; i++) {
                const value = all[from + i];
                box[k] = value;
                input[k] = value / 255;
                k = k + 1;
              }
            }
            shrunk.dispose();
            const modelStart = Date.now();
            const outputs = model.runSync([input.buffer as ArrayBuffer]);
            const modelMs = Date.now() - modelStart;
            // A COPY: the model reuses its output memory for the next run
            const embedding = outputs[0].slice(0);
            scheduleOnRN(deliverEmbedded, embedding, box.buffer as ArrayBuffer, manual, now, modelMs);
            return;
          } catch (error) {
            // Use the older way from now on (and keep going with it below)
            shared.modelFailed.setBlocking(true);
          }
        }

        const resized = resizer.resize(frame);
        // A COPY of the pixels: the resizer's memory is reused for the next frame
        const pixels = resized.getPixelBuffer().slice(0);
        resized.dispose();
        scheduleOnRN(deliver, pixels, frame.orientation, frame.isMirrored, manual, Date.now());
      } finally {
        frame.dispose(); // must always happen, or the camera stalls
      }
    },
    [resizer, boxResizer, model]
  );

  const frameOutput = useFrameOutput({
    pixelFormat: "yuv",
    enablePreviewSizedOutputBuffers: true, // small frames: quicker
    enablePhysicalBufferRotation: true, // upright frames, like my Snap photos
    onFrame: onFrame,
    // Skipped frames are on purpose (busy), so no warning for each one
    onFrameDropped: () => {},
  });

  // Barcodes: VisionCamera's own scanner (ML Kit) in the same camera
  const onScannedRef = useRef(props.onScanned);
  onScannedRef.current = props.onScanned;
  const foundRef = useRef(false);
  foundRef.current = found;
  const barcodeOutput = useBarcodeScannerOutput({
    barcodeFormats: BARCODE_FORMATS,
    onBarcodeScanned(barcodes: Barcode[]) {
      // This runs for every frame the scanner checks, often with an EMPTY
      // list. Only a real barcode pauses hands-free Snap (before, an empty
      // list did too, so hands-free never looked again after the first frame).
      if (barcodes.length === 0) {
        return;
      }
      shared.lastBarcodeAt.setBlocking(Date.now());
      const code = barcodes[0].rawValue;
      if (code === undefined || foundRef.current || shared.paused.getDirty()) {
        return;
      }
      foundRef.current = true;
      setFound(true);
      setTimeout(() => onScannedRef.current(code), FOUND_DELAY_MS);
    },
    onError(error: Error) {
      console.log("Couldn't scan barcodes:", error);
    },
  });

  // useMemo: the same list as long as the outputs are the same
  const outputs = useMemo(() => [frameOutput, barcodeOutput], [frameOutput, barcodeOutput]);

  // Camera problems. Without this, VisionCamera uses console.error (a red
  // error in the dev build) for everything. "Camera is not active" is
  // harmless: zoom / flashlight was set while the camera was still starting
  // (or flipping), Android cancelled it, and the camera opens anyway.
  function onCameraError(error: Error) {
    if (String(error).includes("Camera is not active")) {
      return;
    }
    console.log("Couldn't use the camera:", error); // "Couldn't" = it also goes in the Error log
  }

  function flipCamera() {
    const next: Facing = facing === "back" ? "front" : "back";
    saveFacing(db, next);
    setTorchOn(false); // the front camera has no flashlight
    setFacing(next);
  }

  // Still asking the phone about permission, or not allowed yet
  if (!permission.hasPermission) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{t("scanner.needCamera")}</Text>
        <Button title={t("scanner.allowCamera")} cartoon="camera" color="blue" onPress={permission.requestPermission} />
      </View>
    );
  }

  // The box: SNAP_BOX of the frame's short side. The frame is the middle
  // square of the camera picture, and the preview fills the area's width,
  // so that square is as wide as the area. (Never taller than the area.)
  const boxSide = Math.min(area.width * SNAP_BOX, area.height * 0.95);
  // A long label (the guided camera's "Take it now") is a pill under the box;
  // otherwise Snap is a round button on the left, across from the controls
  const pillBelow = props.pillLabel !== undefined;
  // The hint needs room under the box (and above that pill); a short camera
  // (Counter Mode) doesn't have it, and there the message under the camera says it
  const spaceBelowBox = (area.height - boxSide) / 2;
  const roomForHint = spaceBelowBox >= (pillBelow ? 84 : 24);
  const snapped = props.snapped ?? null;

  return (
    <View
      style={styles.wrap}
      onLayout={(event) => setArea({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
    >
      <Camera
        style={StyleSheet.absoluteFill}
        device={facing}
        isActive={cameraOn}
        outputs={outputs}
        zoom={zoomed ? 2 : 1}
        torchMode={torchOn && facing === "back" ? "on" : "off"}
        onError={onCameraError}
        implementationMode={view}
        onPreviewStarted={handlePicture}
      />

      {/* The "hold it here" box (corners only): Snap looks only inside it,
          barcodes are read anywhere. Taps go through it. */}
      <View style={[styles.overlay, snapped !== null ? styles.overlayDim : null]} pointerEvents="none">
        <ScanCorners
          width={boxSide}
          height={boxSide}
          cornerSize={CORNER_SIZE}
          found={found || (snapped !== null && snapped.known)}
        >
          {snapped !== null ? (
            <>
              <Image source={{ uri: snapped.uri }} style={styles.snappedPicture} accessibilityLabel={t("snapResults.whatSnapSaw")} />
              {/* Known: a green line around the item, or (no outline) the
                  corners join into one ring around the picture */}
              {snapped.known && snapped.outline !== null ? (
                <Animated.View entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}>
                  <Svg width="100%" height="100%" viewBox="0 0 100 100">
                    {/* White under green, so the line is clear on any picture */}
                    <Path d={snapped.outline} fill="none" stroke={colors.white} strokeWidth={3} strokeLinejoin="round" />
                    <Path d={snapped.outline} fill="none" stroke={colors.green} strokeWidth={2} strokeLinejoin="round" />
                  </Svg>
                </Animated.View>
              ) : snapped.known ? (
                <View style={styles.knownRing} />
              ) : null}
              <View style={styles.tagRow}>
                <Text style={[styles.tag, snapped.known ? styles.tagKnown : null]} numberOfLines={1}>
                  {snapped.known ? "✓ " + snapped.label : snapped.label}
                </Text>
              </View>
            </>
          ) : null}
        </ScanCorners>
      </View>

      {/* The hint, centered under the box */}
      {roomForHint && snapped === null ? (
        <Text
          style={[styles.aimText, { top: (area.height + boxSide) / 2 + 4 }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          pointerEvents="none"
        >
          {found ? t("scanner.found") : t("scanner.holdHere")}
        </Text>
      ) : null}

      {/* Snap: the next frame goes to Snap at once (no photo is taken) */}
      {snapped !== null ? null : pillBelow ? (
        <View style={styles.pillRow} pointerEvents="box-none">
          <Pressable
            style={({ pressed }) => [
              styles.snapPill,
              props.pillLit ? styles.snapPillLit : null,
              pressed ? styles.pressed : null,
            ]}
            onPress={() => shared.snapWanted.setBlocking(true)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={props.pillLabel}
          >
            <SarryIcon name="camera" size={font(18)} />
            <Text style={[styles.snapText, props.pillLit ? styles.snapTextLit : null]}>{props.pillLabel}</Text>
          </Pressable>
        </View>
      ) : props.paused ? null : (
        // Hidden while resting or while Snap is asking: it couldn't do anything then
        <View style={styles.snapColumn} pointerEvents="box-none">
          <Pressable
            style={({ pressed }) => [styles.snapRound, pressed ? styles.pressed : null]}
            onPress={() => shared.snapWanted.setBlocking(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("scanner.snapLabel")}
          >
            <SarryIcon name="camera" size={24} />
          </Pressable>
          <Text style={styles.snapLabel} numberOfLines={1} pointerEvents="none">
            {t("scanner.snap")}
          </Text>
        </View>
      )}

      {/* Zoom, flashlight, front / back: a column on the right (not while
          Snap's answer is in the box: there's nothing to aim at then) */}
      {snapped !== null ? null : (
        <View style={styles.controls} pointerEvents="box-none">
          <Pressable style={styles.control} onPress={() => setZoomed(!zoomed)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("scanner.zoom")}>
            <Text style={styles.controlText}>{zoomed ? "2×" : "1×"}</Text>
          </Pressable>
          {facing === "back" ? (
            <Pressable
              style={styles.control}
              hitSlop={6}
              onPress={() => setTorchOn(!torchOn)}
              accessibilityRole="button"
              accessibilityLabel={t("scanner.flashlight")}
            >
              <Icon name={torchOn ? "flashlight-on" : "flashlight-off"} size={20} color={colors.white} />
            </Pressable>
          ) : null}
          <Pressable
            style={styles.control}
            hitSlop={6}
            onPress={flipCamera}
            accessibilityRole="button"
            accessibilityLabel={facing === "back" ? t("scanner.useFront") : t("scanner.useBack")}
          >
            <Icon name="cameraswitch" size={20} color={colors.white} />
          </Pressable>
        </View>
      )}

      {noPicture ? (
        <View style={styles.noPicture}>
          <Text style={[styles.message, styles.noPictureText]}>{t("scanner.noPicture")}</Text>
          <Button title={t("scanner.tryAgain")} cartoon="camera" color="blue" onPress={tryAgain} />
        </View>
      ) : null}

      {/* The screen's own layer on top (e.g. the ✓ while resting) */}
      {props.overlay !== undefined ? <View style={StyleSheet.absoluteFill}>{props.overlay}</View> : null}
    </View>
  );
}

const CORNER_SIZE = 28;

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      flex: 1,
      backgroundColor: colors.black,
    },
    overlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    noPicture: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      padding: 16,
      backgroundColor: colors.black,
    },
    // White: this message sits on black, in light mode too
    noPictureText: {
      color: colors.white,
    },
    // The live camera steps back, so the picture in the box stands out
    overlayDim: {
      backgroundColor: "rgba(0, 0, 0, 0.6)",
    },
    snappedPicture: {
      width: "100%",
      height: "100%",
      borderRadius: 12,
    },
    // The white line outside keeps the green clear on a dark picture
    knownRing: {
      ...StyleSheet.absoluteFill,
      borderWidth: 4,
      borderColor: colors.green,
      borderRadius: 12,
      outlineWidth: 2,
      outlineColor: colors.white,
      outlineStyle: "solid",
    },
    tagRow: {
      position: "absolute",
      left: 10,
      right: 10,
      bottom: 14,
      alignItems: "center",
    },
    tag: {
      maxWidth: "100%",
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
      overflow: "hidden",
      backgroundColor: "rgba(0, 0, 0, 0.7)",
      color: colors.white,
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
    },
    tagKnown: {
      backgroundColor: colors.green,
    },
    aimText: {
      position: "absolute",
      left: 0,
      right: 0,
      textAlign: "center",
      color: colors.white,
      fontSize: font(13),
      fontFamily: fonts.label,
      textShadowColor: "rgba(0, 0, 0, 0.6)",
      textShadowRadius: 4,
    },
    pillRow: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 12,
      alignItems: "center",
    },
    snapPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: colors.white,
    },
    snapPillLit: {
      backgroundColor: colors.green,
    },
    snapTextLit: {
      color: colors.white,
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
      backgroundColor: colors.white,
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
    pressed: {
      opacity: 0.6,
    },
    snapText: {
      color: colors.black,
      fontSize: font(13),
      fontFamily: fonts.label,
    },
    // Small enough to stay right of the box's corners (the box leaves ~17%
    // of the width on each side)
    controls: {
      position: "absolute",
      right: 8,
      top: 0,
      bottom: 0,
      justifyContent: "center",
      gap: 6,
    },
    control: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "rgba(0, 0, 0, 0.45)",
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
