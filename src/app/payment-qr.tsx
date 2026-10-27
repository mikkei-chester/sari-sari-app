import { scanFromURLAsync } from "expo-camera";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Image, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import Button from "@/components/Button";
import Card from "@/components/Card";
import Input from "@/components/Input";
import { usePinGate } from "@/components/PinGate";
import { getSetting, setSetting } from "@/db";
import { deletePhotoFile, photoUri, pickImageFromGallery } from "@/photos";
import { readQrPh, withAmount } from "@/qrph";
import { formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// The two wallets, and the settings key where each QR picture's file name is saved.
// `color` is the NAME of a theme color; the screen looks up the real one.
const WALLETS: { key: string; label: string; color: "blue" | "purple" }[] = [
  { key: "qr_gcash", label: "GCash", color: "blue" },
  { key: "qr_maya", label: "Maya", color: "purple" },
];

// This file is the route "/payment-qr": my own GCash / Maya QR codes.
// Customers scan them to pay utang (shown from the customer screen).
// No online payment system: the money goes straight to my wallet, and I
// write down the reference number in the app.
export default function PaymentQrScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();
  // { qr_gcash: "file.jpg" or null, qr_maya: ... }
  const [files, setFiles] = useState<Record<string, string | null>>({});
  // The text inside each QR picture (read once, saved as "qr_gcash_text").
  // With it, Sarry can make a QR that already has the amount in it.
  const [texts, setTexts] = useState<Record<string, string | null>>({});
  // The test box: the amount typed per wallet
  const [testAmounts, setTestAmounts] = useState<Record<string, string>>({});
  // The QR shown big in the popup (null = popup closed)
  const [shown, setShown] = useState<{ label: string; amount: number; text: string } | null>(null);

  async function load() {
    try {
      const loaded: Record<string, string | null> = {};
      const loadedTexts: Record<string, string | null> = {};
      for (const wallet of WALLETS) {
        loaded[wallet.key] = await getSetting(db, wallet.key);
        loadedTexts[wallet.key] = await getSetting(db, wallet.key + "_text");
      }
      setFiles(loaded);
      setTexts(loadedTexts);
    } catch (error) {
      console.log("Couldn't load the QR codes:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function choose(key: string, label: string) {
    try {
      const fileName = await pickImageFromGallery(key);
      if (fileName === null) {
        return; // cancelled
      }
      const old = files[key];
      await setSetting(db, key, fileName);
      if (old) {
        deletePhotoFile(old); // the old picture isn't needed anymore
      }
      const readOk = await readCode(key, fileName);
      await load();
      if (readOk) {
        sarryAlert(`${label} QR saved`, "Sarry can also show it with the amount already in it.");
      } else {
        sarryAlert(
          `${label} QR saved`,
          "Customers can scan it, but Sarry couldn't read the code inside, so they type the amount themselves. A sharper screenshot may help."
        );
      }
    } catch (error) {
      sarryAlert("Couldn't save the picture", String(error));
    }
  }

  // Read the QR code inside a saved picture and keep its text.
  // `await` waits for the camera library to look at the picture; it gives
  // back a list of every code it found (usually just one).
  // Returns true if it was a real GCash / Maya payment QR.
  async function readCode(key: string, fileName: string): Promise<boolean> {
    let found: string | null = null;
    try {
      const results = await scanFromURLAsync(photoUri(fileName), ["qr"]);
      for (const result of results) {
        if (readQrPh(result.data).ok) {
          found = result.data.trim();
          break;
        }
      }
    } catch (error) {
      console.log("Couldn't read the QR picture:", error);
    }
    await setSetting(db, key + "_text", found);
    return found !== null;
  }

  // For a picture saved before Sarry could read codes
  async function readExisting(key: string, label: string) {
    const file = files[key];
    if (!file) {
      return;
    }
    try {
      const readOk = await readCode(key, file);
      await load();
      if (!readOk) {
        sarryAlert("Couldn't read the code", `Try Replace with a sharper ${label} screenshot.`);
      }
    } catch (error) {
      sarryAlert("Couldn't read the code", String(error));
    }
  }

  // The test: show my QR with the typed amount inside
  function showTest(key: string, label: string) {
    const saved = texts[key];
    if (!saved) {
      return;
    }
    const amount = parseFloat(testAmounts[key] ?? "");
    if (isNaN(amount) || amount <= 0) {
      sarryAlert("Type an amount", "For example 10.");
      return;
    }
    const text = withAmount(saved, amount);
    if (text === null) {
      sarryAlert("Couldn't make the QR", "Try Replace with a new screenshot.");
      return;
    }
    setShown({ label, amount, text });
  }

  async function remove(key: string) {
    try {
      const old = files[key];
      await setSetting(db, key, null);
      await setSetting(db, key + "_text", null);
      if (old) {
        deletePhotoFile(old);
      }
      await load();
    } catch (error) {
      sarryAlert("Couldn't remove", String(error));
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.intro}>
        Take a screenshot of your QR in the GCash / Maya app ("Receive money" or "My QR"), then
        choose it here. Customers scan it to pay their utang; the money goes straight to your
        wallet.
      </Text>

      {WALLETS.map((wallet) => {
        const file = files[wallet.key] ?? null;
        const text = texts[wallet.key] ?? null;
        return (
          <Card key={wallet.key}>
            <Text style={[styles.title, { color: colors[wallet.color] }]}>{wallet.label}</Text>
            {file !== null ? (
              <Image source={{ uri: photoUri(file) }} style={styles.qr} resizeMode="contain" />
            ) : (
              <Text style={styles.none}>No QR yet.</Text>
            )}
            <View style={styles.buttons}>
              <Button
                title={file !== null ? "Replace" : "Choose picture"}
                icon="image-outline"
                color="blue"
                outline
                style={styles.flex1}
                onPress={() => askPin(() => choose(wallet.key, wallet.label))}
              />
              {file !== null ? (
                <Button
                  title=""
                  icon="trash-outline"
                  color="red"
                  outline
                  onPress={() => askPin(() => remove(wallet.key))}
                />
              ) : null}
            </View>

            {/* Amount QR: a button to read the code from the picture, or the test */}
            {file !== null && text === null ? (
              <View style={styles.amountBox}>
                <Text style={styles.none}>Sarry hasn't read the code in this picture yet.</Text>
                <Button
                  title="Read the QR code"
                  icon="scan-outline"
                  color="blue"
                  outline
                  onPress={() => readExisting(wallet.key, wallet.label)}
                />
              </View>
            ) : null}
            {file !== null && text !== null ? (
              <View style={styles.amountBox}>
                <Text style={styles.amountTitle}>Test: QR with the amount inside</Text>
                <Text style={styles.none}>
                  Scan it with {wallet.label} on another phone. The amount should already be filled in.
                </Text>
                <View style={styles.buttons}>
                  <Input
                    prefix="₱"
                    placeholder="10"
                    keyboardType="decimal-pad"
                    value={testAmounts[wallet.key] ?? ""}
                    onChangeText={(value) => setTestAmounts({ ...testAmounts, [wallet.key]: value })}
                    containerStyle={styles.flex1}
                  />
                  <Button
                    title="Show QR"
                    icon="qr-code-outline"
                    color="green"
                    onPress={() => showTest(wallet.key, wallet.label)}
                  />
                </View>
              </View>
            ) : null}
          </Card>
        );
      })}
      {pinModal}

      {/* The QR with the amount, big. A white box around it even in dark
          mode: scanners need dark squares on a light background. */}
      <Modal visible={shown !== null} animationType="fade" onRequestClose={() => setShown(null)}>
        {shown !== null ? (
          <View style={styles.qrScreen}>
            <Text style={styles.qrTitle}>Scan to pay with {shown.label}</Text>
            <Text style={styles.qrAmount}>{formatPeso(shown.amount)}</Text>
            <View style={styles.qrWhite}>
              <QRCode value={shown.text} size={260} backgroundColor="#FFFFFF" color="#000000" />
            </View>
            <Text style={styles.qrHint}>The amount is already in the code.</Text>
            <Button title="Done" color="green" size="big" style={styles.qrDone} onPress={() => setShown(null)} />
          </View>
        ) : null}
      </Modal>
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 12,
      paddingBottom: 32,
    },
    intro: {
      fontSize: font(14),
      color: colors.textSoft,
      marginBottom: 10,
    },
    title: {
      fontSize: font(17),
      fontWeight: "bold",
      marginBottom: 8,
    },
    qr: {
      width: "100%",
      height: 260,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    none: {
      fontSize: font(14),
      color: colors.textMuted,
      marginBottom: 4,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    flex1: {
      flex: 1,
    },
    amountBox: {
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.greyBg,
      gap: 6,
    },
    amountTitle: {
      fontSize: font(15),
      fontWeight: "bold",
      color: colors.text,
    },
    qrScreen: {
      flex: 1,
      padding: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.card,
    },
    qrTitle: {
      fontSize: font(18),
      fontWeight: "bold",
      color: colors.text,
    },
    qrAmount: {
      fontSize: font(34),
      fontWeight: "bold",
      color: colors.green,
      marginVertical: 8,
    },
    qrWhite: {
      padding: 16, // the "quiet zone": white space scanners need around a QR
      borderRadius: radius.medium,
      backgroundColor: "#FFFFFF",
    },
    qrHint: {
      fontSize: font(14),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 12,
    },
    qrDone: {
      alignSelf: "stretch",
      marginTop: 16,
    },
  });
}
