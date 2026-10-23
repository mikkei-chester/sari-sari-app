import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import { usePinGate } from "@/components/PinGate";
import { getSetting, setSetting } from "@/db";
import { deletePhotoFile, photoUri, pickImageFromGallery } from "@/photos";
import { radius } from "@/theme";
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

  async function load() {
    try {
      const loaded: Record<string, string | null> = {};
      for (const wallet of WALLETS) {
        loaded[wallet.key] = await getSetting(db, wallet.key);
      }
      setFiles(loaded);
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
      await load();
      sarryAlert(`${label} QR saved`, "It shows when a customer pays utang by " + label + ".");
    } catch (error) {
      sarryAlert("Couldn't save the picture", String(error));
    }
  }

  async function remove(key: string) {
    try {
      const old = files[key];
      await setSetting(db, key, null);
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
          </Card>
        );
      })}
      {pinModal}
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
  });
}
