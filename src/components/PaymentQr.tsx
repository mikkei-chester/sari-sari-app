import { useSQLiteContext } from "expo-sqlite";
import { ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { getSetting } from "@/db";
import { photoUri } from "@/photos";
import { withAmount } from "@/qrph";
import { radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

type PaymentQrProps = {
  wallet: "gcash" | "maya";
  amount: number; // pesos, put inside the QR
  size: number; // width and height in pixels
  // Shown when no QR is saved at all (More → GCash / Maya QR)
  emptyText: string;
  hint?: string; // a line under the QR ("Scan to pay ₱10"), only when there IS a QR
  children?: ReactNode; // more to show under emptyText (a button), only when there is no QR
};

// My GCash / Maya QR for the customer to scan, WITH the amount inside, so
// their wallet fills it in by itself (see src/qrph.ts).
// If Sarry couldn't read the code in my QR picture, it shows the picture
// (the customer types the amount, like before).
// Used by the receipt (Scan to sell, Counter Mode) and Bayad (utang).
export default function PaymentQr(props: PaymentQrProps) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // loaded = false while reading the settings (show nothing yet)
  const [loaded, setLoaded] = useState(false);
  const [picture, setPicture] = useState<string | null>(null); // file name
  const [qrText, setQrText] = useState<string | null>(null); // with the amount

  // Load again when the wallet or the amount changes
  useEffect(() => {
    async function load() {
      try {
        const key = props.wallet === "maya" ? "qr_maya" : "qr_gcash";
        setPicture(await getSetting(db, key));
        const saved = await getSetting(db, key + "_text");
        // withAmount gives null if the saved text isn't a real payment QR
        setQrText(saved !== null && props.amount > 0 ? withAmount(saved, props.amount) : null);
      } catch (error) {
        console.log("Couldn't load the QR:", error);
      }
      setLoaded(true);
    }
    load();
  }, [props.wallet, props.amount]);

  if (!loaded) {
    return null;
  }

  // Best: a QR with the amount inside. A white box even in dark mode:
  // scanners need dark squares on a light background.
  if (qrText !== null) {
    return (
      <View style={styles.wrap}>
        <View style={styles.white}>
          <QRCode value={qrText} size={props.size} backgroundColor="#FFFFFF" color="#000000" />
        </View>
        <Text style={styles.inside}>{t("payQr.amountInside")}</Text>
        {props.hint !== undefined ? <Text style={styles.inside}>{props.hint}</Text> : null}
      </View>
    );
  }

  // The plain picture: the customer types the amount
  if (picture !== null) {
    return (
      <View style={styles.wrap}>
        <Image
          source={{ uri: photoUri(picture) }}
          style={[styles.picture, { width: props.size, height: props.size }]}
          resizeMode="contain"
        />
        {props.hint !== undefined ? <Text style={styles.inside}>{props.hint}</Text> : null}
      </View>
    );
  }

  // No QR at all: say so, with nothing about scanning
  return (
    <View style={styles.wrap}>
      <Text style={styles.inside}>{props.emptyText}</Text>
      {props.children}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      alignItems: "center",
    },
    white: {
      padding: 12, // the "quiet zone": white space scanners need around a QR
      borderRadius: radius.medium,
      backgroundColor: "#FFFFFF",
    },
    inside: {
      fontSize: font(12),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 6,
    },
    picture: {
      borderRadius: radius.medium,
      backgroundColor: colors.white, // QR codes need white to scan
    },
  });
}
