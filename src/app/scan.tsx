import { BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// This file is the route "/scan".
// Step 1 of barcode: just show what the camera reads, to test it works.
export default function ScanScreen() {
  // `permission` = has the user allowed the camera? (null while still checking)
  // `requestPermission` = shows the phone's "Allow camera?" popup
  const [permission, requestPermission] = useCameraPermissions();

  // The last code we read. null = still looking.
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [scannedType, setScannedType] = useState("");

  // The camera calls this many times per second while a barcode is in view.
  // We keep only the first one, then stop scanning until "Scan again".
  function handleScanned(result: BarcodeScanningResult) {
    setScannedCode(result.data);
    setScannedType(result.type);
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
    <View style={styles.screen}>
      <CameraView
        style={styles.camera}
        facing="back"
        // The kinds of barcodes on store products (and QR codes)
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"],
        }}
        // undefined = stop scanning. So after the first code, it stops.
        onBarcodeScanned={scannedCode === null ? handleScanned : undefined}
      />

      <View style={styles.result}>
        {scannedCode === null ? (
          <Text style={styles.message}>Point the camera at a barcode…</Text>
        ) : (
          <>
            <Text style={styles.code}>{scannedCode}</Text>
            <Text style={styles.type}>type: {scannedType}</Text>
            <Pressable style={styles.button} onPress={() => setScannedCode(null)}>
              <Text style={styles.buttonText}>Scan again</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  camera: {
    flex: 1, // the camera takes the top part of the screen
  },
  result: {
    padding: 16,
    alignItems: "center",
    minHeight: 160,
    justifyContent: "center",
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
  code: {
    fontSize: 28,
    fontWeight: "bold",
  },
  type: {
    fontSize: 14,
    color: "#777",
    marginBottom: 12,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: "#1565c0", // blue
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
