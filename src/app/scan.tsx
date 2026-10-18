import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import BarcodeScanner from "@/components/BarcodeScanner";
import { getActiveProductByBarcode, getProductByBarcode, Product } from "@/db";
import { colors, formatPeso } from "@/theme";

// This file is the route "/scan".
// Scan a barcode → see which product it is, or add it as a new product.
export default function ScanScreen() {
  const db = useSQLiteContext();

  // The last code we read. null = still looking.
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  // The product with that code (null = not found)
  const [found, setFound] = useState<Product | null>(null);
  // The code belongs to a REMOVED product: its name, else ""
  const [removedName, setRemovedName] = useState("");

  function handleScanned(code: string) {
    setScannedCode(code); // the useFocusEffect below then looks it up
  }

  // Runs when scannedCode changes (a new scan), AND when we come back to
  // this screen (e.g. after adding the product), so the result is always fresh.
  useFocusEffect(
    useCallback(() => {
      if (scannedCode !== null) {
        lookUp(scannedCode);
      }
    }, [scannedCode])
  );

  // Find which product has this code
  async function lookUp(code: string) {
    try {
      const product = await getActiveProductByBarcode(db, code);
      setFound(product);

      if (product === null) {
        // Not in the lists. Maybe it's a removed product?
        const anyProduct = await getProductByBarcode(db, code);
        setRemovedName(anyProduct !== null ? anyProduct.name : "");
      } else {
        setRemovedName("");
      }
    } catch (error) {
      console.log("Couldn't look up barcode:", error);
    }
  }

  function scanAgain() {
    setScannedCode(null);
    setFound(null);
    setRemovedName("");
  }

  // What to show under the camera, depending on what we found
  function renderResult() {
    if (scannedCode === null) {
      return <Text style={styles.message}>Point the camera at a barcode…</Text>;
    }

    // A known product: show it and offer to open it
    if (found !== null) {
      const isLow = found.stock <= found.lowStockLevel;
      return (
        <>
          <Text style={styles.name}>{found.name}</Text>
          <Text style={styles.info}>
            {formatPeso(found.price)} ·{" "}
            <Text style={isLow ? styles.low : undefined}>{found.stock} left</Text>
          </Text>
          <View style={styles.buttons}>
            <Pressable
              style={styles.button}
              onPress={() =>
                router.push({ pathname: "/product/[id]", params: { id: found.id } })
              }
            >
              <Text style={styles.buttonText}>Open</Text>
            </Pressable>
            <Pressable style={styles.greyButton} onPress={scanAgain}>
              <Text style={styles.buttonText}>Scan again</Text>
            </Pressable>
          </View>
        </>
      );
    }

    // The code is on a removed product
    if (removedName !== "") {
      return (
        <>
          <Text style={styles.message}>
            This barcode is on a removed product: "{removedName}". Bring it back from
            Removed products at the bottom of the list.
          </Text>
          <Pressable style={styles.greyButton} onPress={scanAgain}>
            <Text style={styles.buttonText}>Scan again</Text>
          </Pressable>
        </>
      );
    }

    // Nobody has this code yet: offer to add it
    return (
      <>
        <Text style={styles.message}>New barcode: {scannedCode}</Text>
        <View style={styles.buttons}>
          <Pressable
            style={styles.addButton}
            onPress={() => router.push({ pathname: "/add", params: { barcode: scannedCode } })}
          >
            <Text style={styles.buttonText}>Add as new product</Text>
          </Pressable>
          <Pressable style={styles.greyButton} onPress={scanAgain}>
            <Text style={styles.buttonText}>Scan again</Text>
          </Pressable>
        </View>
      </>
    );
  }

  return (
    <View style={styles.screen}>
      {/* The camera only shows while we're looking for a code.
          "Scan again" sets the code back to null, so a fresh camera appears. */}
      <View style={styles.cameraArea}>
        {scannedCode === null ? <BarcodeScanner onScanned={handleScanned} /> : null}
      </View>

      <View style={styles.result}>{renderResult()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  cameraArea: {
    flex: 1, // the camera takes the top part of the screen
    backgroundColor: colors.black,
  },
  result: {
    padding: 16,
    alignItems: "center",
    minHeight: 180,
    justifyContent: "center",
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
  },
  info: {
    fontSize: 16,
    color: colors.textSoft,
    marginBottom: 12,
  },
  low: {
    color: colors.red,
    fontWeight: "bold",
  },
  buttons: {
    flexDirection: "row",
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: colors.blue,
    marginHorizontal: 4,
  },
  addButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: colors.green,
    marginHorizontal: 4,
  },
  greyButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
    marginHorizontal: 4,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
});
