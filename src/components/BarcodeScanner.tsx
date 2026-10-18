import { BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme";

type BarcodeScannerProps = {
  // Called once with the code (as text) when a barcode is read.
  // The parent screen decides what to do with it.
  onScanned: (code: string) => void;
};

// The camera + permission part, shared by the Scan screen and the product form.
// It reads ONE code, calls onScanned, then pauses.
export default function BarcodeScanner(props: BarcodeScannerProps) {
  // `permission` = has the user allowed the camera? (null while still checking)
  // `requestPermission` = shows the phone's "Allow camera?" popup
  const [permission, requestPermission] = useCameraPermissions();

  // true after a code is read, so we don't call onScanned many times
  const [paused, setPaused] = useState(false);

  // The camera calls this many times per second while a barcode is in view.
  function handleScanned(result: BarcodeScanningResult) {
    setPaused(true);
    props.onScanned(result.data);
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
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Allow camera</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <CameraView
      style={styles.camera}
      facing="back"
      // The kinds of barcodes on store products (and QR codes)
      barcodeScannerSettings={{
        barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"],
      }}
      // undefined = stop scanning. So after the first code, it stops.
      onBarcodeScanned={paused ? undefined : handleScanned}
    />
  );
}

const styles = StyleSheet.create({
  camera: {
    flex: 1,
  },
  center: {
    flex: 1,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 12,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: colors.blue,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
});
