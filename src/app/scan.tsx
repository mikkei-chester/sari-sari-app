import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { rememberProduct } from "@/peek";
import { StyleSheet, Text, View } from "react-native";

import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import ShimmerText from "@/components/motion/loaders/ShimmerText";
import SnapResults from "@/components/SnapResults";
import { getActiveProductByBarcode, getProductByBarcode, Product } from "@/db";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { scanOk } from "@/feedback";
import { LiveScanner } from "@/liveCamera";
import {
  embedLiveFrame,
  findTopForLook,
  findTopSnapProducts,
  LiveFrame,
  prepareSnap,
  SnapResult,
  snapNeedsDevBuild,
} from "@/snap";
import { sarryAlert } from "@/dialog";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { waitForSaves } from "@/pendingSave";

// This file is the route "/scan".
// Scan a barcode → see which product it is, or add it as a new product.
// Snap (the pill on the camera) finds an item without a barcode.
// Uses the live camera when this build has it (Sarry Dev, real app), like
// Scan to sell; Expo Go keeps the older BarcodeScanner.
export default function ScanScreen() {
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();

  // The last code we read. null = still looking.
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  // The product with that code (null = not found)
  const [found, setFound] = useState<Product | null>(null);
  // The code belongs to a REMOVED product: its name, else ""
  const [removedName, setRemovedName] = useState("");
  const { t } = useTranslation();
  // Snap (the shutter on the camera): true while the model looks at the
  // photo, then the best 3 products (null = sheet closed)
  const [snapLooking, setSnapLooking] = useState(false);
  const [snapResult, setSnapResult] = useState<SnapResult | null>(null);

  // Get Snap ready while the camera opens (no await)
  useEffect(() => {
    if (!snapNeedsDevBuild()) {
      prepareSnap(db).catch(() => {});
    }
  }, []);

  // Results from a Snap: the sheet, or "no photos yet"
  function showSnapResult(result: SnapResult) {
    if (result.choices.length === 0) {
      sarryAlert(t("snapResults.failed"), t("snapResults.noPhotos"));
    } else {
      setSnapResult(result);
    }
  }

  // The live camera sent a frame. Find has no hands-free Snap (it only
  // opens items), so only the Snap pill's frame (manual) counts.
  async function handleLiveFrame(frame: LiveFrame) {
    if (!frame.manual || snapLooking || snapResult !== null) {
      return;
    }
    setSnapLooking(true);
    try {
      const look = await embedLiveFrame(frame);
      showSnapResult(await findTopForLook(db, look));
    } catch (error) {
      sarryAlert(t("snapResults.failed"), String(error));
    }
    setSnapLooking(false);
  }

  // The older camera took a photo for Snap
  async function handleSnap(uri: string, size: { width: number; height: number }) {
    setSnapLooking(true);
    try {
      showSnapResult(await findTopSnapProducts(db, uri, size));
    } catch (error) {
      sarryAlert(t("snapResults.failed"), String(error));
    }
    setSnapLooking(false);
  }

  // A product chosen after a Snap: open it
  function openSnapPick(product: Product) {
    setSnapResult(null);
    rememberProduct(product); // the product screen draws it at once
    router.push({ pathname: "/product/[id]", params: { id: product.id } });
  }

  function handleScanned(code: string) {
    scanOk();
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
      // A product just added may still be saving: wait, then look
      await waitForSaves();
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
    if (snapLooking) {
      // The shimmer needs a box to measure, so it sits in a centered wrapper
      return (
        <View style={styles.lookingBox}>
          <ShimmerText text={t("snapResults.looking")} style={styles.lookingText} />
        </View>
      );
    }
    if (scannedCode === null) {
      return <Text style={styles.message}>{snapNeedsDevBuild() ? t("find.aim") : t("find.aimSnap")}</Text>;
    }

    // A known product: show it and offer to open it
    if (found !== null) {
      const isLow = found.stock <= found.lowStockLevel;
      return (
        <>
          <Text style={styles.name}>{found.name}</Text>
          <Text style={styles.info}>
            {formatPeso(found.price)} ·{" "}
            <Text style={isLow ? styles.low : undefined}>{t("find.stockLeft", { count: found.stock })}</Text>
          </Text>
          <View style={styles.buttons}>
            <Button
              title={t("find.open")}
              mIcon="open-in-new"
              color="blue"
              style={styles.flex1}
              onPress={() => {
                rememberProduct(found); // the product screen draws it at once
                router.push({ pathname: "/product/[id]", params: { id: found.id } });
              }}
            />
            <Button
              title={t("find.scanAgain")}
              cartoon="scan"
              color="grey"
              outline
              style={styles.flex1}
              onPress={scanAgain}
            />
          </View>
        </>
      );
    }

    // The code is on a removed product
    if (removedName !== "") {
      return (
        <>
          <Text style={styles.message}>{t("find.removed", { name: removedName })}</Text>
          <Button title={t("find.scanAgain")} cartoon="scan" color="grey" outline onPress={scanAgain} />
        </>
      );
    }

    // Nobody has this code yet: offer to add it
    return (
      <>
        <Text style={styles.message}>{t("find.newCode", { code: scannedCode })}</Text>
        <View style={styles.buttons}>
          <Button
            title={t("find.addProduct")}
            cartoon="add-product"
            color="green"
            style={styles.flex1}
            onPress={() => router.push({ pathname: "/add", params: { barcode: scannedCode } })}
          />
          <Button
            title={t("find.scanAgain")}
            cartoon="scan"
            color="grey"
            outline
            style={styles.flex1}
            onPress={scanAgain}
          />
        </View>
      </>
    );
  }

  return (
    <View style={styles.screen}>
      {/* The camera only shows while we're looking for a code.
          "Scan again" sets the code back to null, so a fresh camera appears. */}
      <View style={styles.cameraArea}>
        {LiveScanner !== null ? (
          // The live camera keeps running while a result shows (paused), so
          // "Scan again" or closing the Snap sheet is instant
          <LiveScanner
            onScanned={handleScanned}
            onFrame={handleLiveFrame}
            handsFree={false}
            paused={scannedCode !== null || snapLooking || snapResult !== null}
          />
        ) : /* Older camera: a new one after a Snap too (closing the sheet brings it back) */
        scannedCode === null && !snapLooking && snapResult === null ? (
          <BarcodeScanner onScanned={handleScanned} onSnap={snapNeedsDevBuild() ? undefined : handleSnap} />
        ) : null}
      </View>

      <View style={styles.result}>{renderResult()}</View>

      <SnapResults
        result={snapResult}
        pickLabel={t("snapResults.pickOpen")}
        allowSoldOut
        onPick={openSnapPick}
        onClose={() => setSnapResult(null)}
      />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    cameraArea: {
      flex: 1, // the camera takes the top part of the screen
      borderRadius: radius.large,
      overflow: "hidden", // keeps the camera inside the round corners
      backgroundColor: colors.black,
    },
    result: {
      marginTop: 12,
      padding: 16,
      alignItems: "center",
      minHeight: 170,
      justifyContent: "center",
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    flex1: {
      flex: 1,
    },
    message: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
      textAlign: "center",
      marginBottom: 12,
    },
    lookingBox: {
      alignSelf: "center",
      marginBottom: 12,
    },
    lookingText: {
      fontSize: font(16),
    },
    name: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(22),
      fontFamily: fonts.title,
      textAlign: "center",
    },
    info: {
      fontSize: font(16),
      color: colors.textSoft,
      marginBottom: 12,
    },
    low: {
      color: colors.red,
      fontFamily: fonts.label,
    },
    buttons: {
      flexDirection: "row",
      alignSelf: "stretch", // as wide as the card
      gap: 8,
    },
  });
}
