import { scanFromURLAsync } from "expo-camera";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import Button from "@/components/Button";
import QuickModal from "@/components/QuickModal";
import Card from "@/components/Card";
import Input from "@/components/Input";
import KeyboardSafe from "@/components/KeyboardSafe";
import { usePinGate } from "@/components/PinGate";
import { getSetting, setSetting } from "@/db";
import { deletePhotoFile, photoUri, pickImageFromGallery } from "@/photos";
import { readQrPh, withAmount } from "@/qrph";
import { fonts, formatPeso, parsePeso, radius } from "@/theme";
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
  const { t } = useTranslation();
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
        sarryAlert(t("payQr.savedTitle", { label: label }), t("payQr.savedRead"));
      } else {
        sarryAlert(t("payQr.savedTitle", { label: label }), t("payQr.savedNotRead"));
      }
    } catch (error) {
      sarryAlert(t("payQr.couldntSavePicture"), String(error));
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
        sarryAlert(t("payQr.couldntRead"), t("payQr.trySharper", { label: label }));
      }
    } catch (error) {
      sarryAlert(t("payQr.couldntRead"), String(error));
    }
  }

  // The test: show my QR with the typed amount inside
  function showTest(key: string, label: string) {
    const saved = texts[key];
    if (!saved) {
      return;
    }
    const amount = parsePeso(testAmounts[key] ?? "");
    if (isNaN(amount) || amount <= 0) {
      sarryAlert(t("payQr.typeAmount"), t("payQr.typeAmountExample"));
      return;
    }
    const text = withAmount(saved, amount);
    if (text === null) {
      sarryAlert(t("payQr.couldntMake"), t("payQr.tryNewScreenshot"));
      return;
    }
    setShown({ label, amount, text });
  }

  // Ask first: the picture is deleted for good (then the PIN, if one is set)
  function confirmRemove(key: string, label: string) {
    sarryAlert(t("payQr.removeTitle", { label: label }), t("payQr.removeMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: () => askPin(() => remove(key)) },
    ]);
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
      sarryAlert(t("common.couldntRemove"), String(error));
    }
  }

  return (
    // KeyboardSafe: the "test amount" box sits low on the screen, so without
    // it the keyboard covered the box while typing
    <KeyboardSafe>
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.intro}>{t("qrScreen.intro")}</Text>

      {WALLETS.map((wallet) => {
        const file = files[wallet.key] ?? null;
        const text = texts[wallet.key] ?? null;
        return (
          <Card key={wallet.key}>
            <Text style={[styles.title, { color: colors[wallet.color] }]}>{wallet.label}</Text>
            {file !== null ? (
              <Image source={{ uri: photoUri(file) }} style={styles.qr} resizeMode="contain" />
            ) : (
              <Text style={styles.none}>{t("qrScreen.none")}</Text>
            )}
            <View style={styles.buttons}>
              <Button
                title={file !== null ? t("qrScreen.replace") : t("qrScreen.choose")}
                mIcon="image"
                color="blue"
                outline
                style={styles.flex1}
                onPress={() => askPin(() => choose(wallet.key, wallet.label))}
              />
              {file !== null ? (
                <Button
                  title=""
                  mIcon="delete"
                  color="red"
                  outline
                  accessibilityLabel={t("common.delete")}
                  onPress={() => confirmRemove(wallet.key, wallet.label)}
                />
              ) : null}
            </View>

            {/* Amount QR: a button to read the code from the picture, or the test */}
            {file !== null && text === null ? (
              <View style={styles.amountBox}>
                <Text style={styles.none}>{t("qrScreen.notRead")}</Text>
                <Button
                  title={t("qrScreen.read")}
                  mIcon="qr-code-scanner"
                  color="blue"
                  outline
                  onPress={() => readExisting(wallet.key, wallet.label)}
                />
              </View>
            ) : null}
            {file !== null && text !== null ? (
              <View style={styles.amountBox}>
                <Text style={styles.amountTitle}>{t("qrScreen.testTitle")}</Text>
                <Text style={styles.none}>{t("qrScreen.testText", { wallet: wallet.label })}</Text>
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
                    title={t("qrScreen.show")}
                    cartoon="qr"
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
      <QuickModal visible={shown !== null} animationType="fade" onClose={() => setShown(null)}>
        {(close) => shown !== null ? (
          <View style={styles.qrScreen}>
            <Text style={styles.qrTitle}>{t("qrScreen.scanToPay", { wallet: shown.label })}</Text>
            <Text style={styles.qrAmount}>{formatPeso(shown.amount)}</Text>
            <View style={styles.qrWhite}>
              <QRCode value={shown.text} size={260} backgroundColor="#FFFFFF" color="#000000" />
            </View>
            <Text style={styles.qrHint}>{t("qrScreen.inCode")}</Text>
            <Button title={t("qrScreen.done")} color="green" size="big" style={styles.qrDone} onPress={close} />
          </View>
        ) : null}
      </QuickModal>
    </ScrollView>
    </KeyboardSafe>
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
      fontFamily: fonts.title,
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
      fontFamily: fonts.label,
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
      fontFamily: fonts.title,
      color: colors.text,
    },
    qrAmount: {
      fontSize: font(34),
      fontFamily: fonts.money,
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
