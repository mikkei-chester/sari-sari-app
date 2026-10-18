import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import BarcodeScanner from "@/components/BarcodeScanner";

// This file is the route "/scan".
// For now it just shows what the camera reads (Barcode 2b will look it up).
export default function ScanScreen() {
  // The last code we read. null = still looking.
  const [scannedCode, setScannedCode] = useState<string | null>(null);

  return (
    <View style={styles.screen}>
      {/* The camera only shows while we're looking for a code.
          "Scan again" sets the code back to null, so a fresh camera appears. */}
      <View style={styles.cameraArea}>
        {scannedCode === null ? <BarcodeScanner onScanned={setScannedCode} /> : null}
      </View>

      <View style={styles.result}>
        {scannedCode === null ? (
          <Text style={styles.message}>Point the camera at a barcode…</Text>
        ) : (
          <>
            <Text style={styles.code}>{scannedCode}</Text>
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
  cameraArea: {
    flex: 1, // the camera takes the top part of the screen
    backgroundColor: "#000",
  },
  result: {
    padding: 16,
    alignItems: "center",
    minHeight: 160,
    justifyContent: "center",
  },
  message: {
    fontSize: 16,
    textAlign: "center",
  },
  code: {
    fontSize: 28,
    fontWeight: "bold",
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
