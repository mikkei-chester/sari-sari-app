import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text } from "react-native";

import SarryIcon from "@/components/SarryIcon";
import { getSetting, setSetting } from "@/db";
import { sarryAlert } from "@/dialog";
import { canLookUp, lookUpName, ONLINE_NAMES_KEY, OnlineAnswer } from "@/onlineName";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The line under the name box (Add Product, page 2) that finds the scanned
// barcode's name online. It never blocks anything: the owner can type and
// tap Next while it looks. `onFill` = put this name in the box.
type OnlineNameProps = {
  barcode: string;
  name: string; // what's in the name box now
  onFill: (name: string) => void;
};

export default function OnlineName({ barcode, name, onFill }: OnlineNameProps) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // undefined = not read yet, null = never asked, "1" = on, "0" = off
  const [setting, setSettingNow] = useState<string | null | undefined>(undefined);
  // null = still looking
  const [answer, setAnswer] = useState<OnlineAnswer | null>(null);
  // The name box as it is when the answer arrives (the owner may have typed)
  const nameRef = useRef(name);
  nameRef.current = name;

  const possible = canLookUp(barcode);

  useEffect(() => {
    getSetting(db, ONLINE_NAMES_KEY)
      .then(setSettingNow)
      .catch((error) => console.log("Couldn't read the online names switch:", error));
  }, []);

  useEffect(() => {
    if (setting !== "1" || !possible) {
      return;
    }
    let left = false; // the page closed before the answer came
    async function look() {
      const result = await lookUpName(barcode);
      if (left) {
        return;
      }
      setAnswer(result);
      // Only into an empty box: never over what the owner typed
      if (result.state === "found" && nameRef.current.trim() === "") {
        onFill(result.name);
      }
    }
    look();
    return () => {
      left = true;
    };
  }, [setting, barcode]);

  // The first time: say what it does and what it sends, then ask
  function ask() {
    sarryAlert(t("onlineName.askTitle"), t("onlineName.askMessage"), [
      { text: t("onlineName.no"), style: "cancel", onPress: () => choose("0") },
      { text: t("onlineName.yes"), onPress: () => choose("1") },
    ]);
  }

  function choose(value: string) {
    setSettingNow(value);
    setSetting(db, ONLINE_NAMES_KEY, value).catch((error) =>
      console.log("Couldn't save the online names switch:", error)
    );
  }

  if (!possible || setting === undefined || setting === "0") {
    return null;
  }
  if (setting === null) {
    // Not for a name that's already there (a copy, the Essentials list)
    return name.trim() === "" ? (
      <Pressable style={styles.link} onPress={ask} hitSlop={6} accessibilityRole="button">
        <SarryIcon name="scan" size={font(20)} />
        <Text style={styles.linkText}>{t("onlineName.link")}</Text>
      </Pressable>
    ) : null;
  }
  if (answer === null) {
    return <Text style={styles.note}>{t("onlineName.looking")}</Text>;
  }
  if (answer.state === "none") {
    return name.trim() === "" ? <Text style={styles.note}>{t("onlineName.none")}</Text> : null;
  }
  if (answer.state === "failed") {
    return name.trim() === "" ? <Text style={styles.note}>{t("onlineName.failed")}</Text> : null;
  }
  // Found, and in the box: ask to check it. Found, but the box says something
  // else: a button to use it.
  if (name.trim() === answer.name) {
    return <Text style={styles.note}>{t("onlineName.check")}</Text>;
  }
  return (
    <Pressable style={styles.link} onPress={() => onFill(answer.name)} hitSlop={6} accessibilityRole="button">
      <SarryIcon name="scan" size={font(20)} />
      <Text style={styles.linkText}>{t("onlineName.use", { name: answer.name })}</Text>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    note: {
      marginTop: 10,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    link: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 10,
      minHeight: 36, // + hitSlop 6 above and below = 48 to tap
    },
    linkText: {
      flexShrink: 1,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
  });
}
