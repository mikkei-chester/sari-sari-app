import Ionicons from "@expo/vector-icons/Ionicons";
import { BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import { Theme, useStyles, useTheme } from "@/useTheme";

type BarcodeScannerProps = {
  // Called once with the code (as text) when a barcode is read.
  // The parent screen decides what to do with it.
  onScanned: (code: string) => void;
  // Front or back camera (default back). The SCREEN keeps this choice,
  // because the scanner is removed and made again after every scan.
  facing?: "back" | "front";
  // If given: a button to switch cameras (Counter Mode: the phone can lie on
  // the counter facing up, and the customer holds the item over it)
  onFlip?: () => void;
};

// How long the frame stays green before the result is handed over (ms),
// so you can see the scanner "lock on" to the barcode
const FOUND_DELAY_MS = 300;

// The camera + permission part, shared by every screen that scans.
// It reads ONE code, shows a green frame for a moment, calls onScanned, then pauses.
// Extras: a square frame to aim with, 2× zoom for small barcodes, a flashlight.
export default function BarcodeScanner(props: BarcodeScannerProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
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
  // which camera: "back" (normal) or "front" (the selfie camera)
  const facing = props.facing ?? "back";

  // The camera calls this many times per second while a barcode is in view.
  function handleScanned(result: BarcodeScanningResult) {
    setFound(true);
    // Wait a moment so the green frame is visible, then hand over the code
    setTimeout(() => {
      props.onScanned(result.data);
    }, FOUND_DELAY_MS);
  }

  // Still asking the phone about permission
  if (permission === null) {
    return null;
  }

  // Not allowed yet: explain why and ask
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>The camera is needed to scan barcodes.</Text>
        <Button title="Allow camera" icon="camera-outline" color="blue" onPress={requestPermission} />
      </View>
    );
  }

  const frameColor = found ? colors.green : colors.white;

  return (
    <View style={styles.wrap}>
      <CameraView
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
      />

      {/* The aiming frame: 4 corner brackets in the middle.
          pointerEvents="none" = taps go through it to whatever is below */}
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.frame}>
          <View style={[styles.corner, styles.topLeft, { borderColor: frameColor }]} />
          <View style={[styles.corner, styles.topRight, { borderColor: frameColor }]} />
          <View style={[styles.corner, styles.bottomLeft, { borderColor: frameColor }]} />
          <View style={[styles.corner, styles.bottomRight, { borderColor: frameColor }]} />
        </View>
        <Text style={styles.aimText}>{found ? "Found it!" : "Put the barcode inside the frame"}</Text>
      </View>

      {/* Round buttons on the camera: zoom and flashlight */}
      <View style={styles.controls}>
        <Pressable style={styles.control} onPress={() => setZoomed(!zoomed)}>
          <Text style={styles.controlText}>{zoomed ? "2×" : "1×"}</Text>
        </Pressable>
        {facing === "back" ? (
          <Pressable
            style={styles.control}
            onPress={() => setTorchOn(!torchOn)}
            accessibilityRole="button"
            accessibilityLabel="Flashlight"
          >
            <Ionicons name={torchOn ? "flashlight" : "flashlight-outline"} size={20} color={colors.white} />
          </Pressable>
        ) : null}
        {props.onFlip !== undefined ? (
          <Pressable
            style={styles.control}
            onPress={props.onFlip}
            accessibilityRole="button"
            accessibilityLabel="Switch camera"
          >
            <Ionicons name="camera-reverse" size={22} color={colors.white} />
          </Pressable>
        ) : null}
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
    frame: {
      width: FRAME_SIZE,
      height: FRAME_SIZE * 0.7, // a bit wider than tall, like a barcode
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
      fontWeight: "bold",
      textShadowColor: "rgba(0, 0, 0, 0.6)", // readable on any background
      textShadowRadius: 4,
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
      fontWeight: "bold",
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
