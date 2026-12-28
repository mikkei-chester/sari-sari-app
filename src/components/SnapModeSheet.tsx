import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import Sheet from "@/components/Sheet";
import { CameraView, loadCameraView, onCameraViewChange, saveCameraView } from "@/cameraView";
import { setSetting } from "@/db";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Opened from the message pill under the Scan to sell camera (tap it;
// it has a small tune icon): says in plain words how Snap works right now, with the
// hands-free switch right there (the same setting as Settings → Snap).
type SnapModeSheetProps = {
  visible: boolean;
  handsFree: boolean;
  onHandsFree: (on: boolean) => void;
  onClose: () => void;
};

export default function SnapModeSheet(props: SnapModeSheetProps) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  // How the camera's picture is drawn now (the camera itself can change it too)
  const [view, setView] = useState<CameraView>("performance");
  const otherWay = view === "compatible";
  useEffect(() => {
    loadCameraView(db)
      .then(setView)
      .catch((error) => console.log("Couldn't load the camera choice:", error));
    return onCameraViewChange(setView);
  }, []);

  function changeCameraView(on: boolean) {
    saveCameraView(db, on ? "compatible" : "performance"); // the camera changes at once
  }

  function changeHandsFree(on: boolean) {
    props.onHandsFree(on);
    setSetting(db, "snap_hands_free", on ? "1" : "0").catch((error) => console.log("Couldn't save:", error));
  }

  return (
    <Sheet visible={props.visible} title={t("snap.modeTitle")} onClose={props.onClose}>
      <View style={styles.row}>
        <View style={styles.flex1}>
          <Text style={styles.title}>{t("settings.handsFree")}</Text>
          <Text style={styles.text}>{props.handsFree ? t("snap.modeLooking") : t("snap.modeTap")}</Text>
        </View>
        <Switch
          value={props.handsFree}
          onValueChange={changeHandsFree}
          trackColor={{ false: colors.border, true: colors.green }}
          thumbColor={colors.white}
          accessibilityLabel={t("settings.handsFree")}
        />
      </View>
      {/* No switch here since 1.11: Snap never sells by itself */}
      <View style={styles.rowGap}>
        <Text style={styles.title}>{t("settings.snapAsks")}</Text>
        <Text style={styles.text}>{t("settings.snapAsksHint")}</Text>
      </View>
      {/* Some Android phones show a black picture while scanning works */}
      {Platform.OS === "android" ? (
        <View style={[styles.row, styles.rowGap]}>
          <View style={styles.flex1}>
            <Text style={styles.title}>{t("scanner.blackTitle")}</Text>
            <Text style={styles.text}>{t("scanner.blackHint")}</Text>
          </View>
          <Switch
            value={otherWay}
            onValueChange={changeCameraView}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("scanner.blackTitle")}
          />
        </View>
      ) : null}
      <Pressable
        style={styles.more}
        onPress={() => {
          props.onClose();
          router.push("/settings");
        }}
        hitSlop={8}
        accessibilityRole="link"
      >
        <Text style={styles.moreText}>{t("snap.modeMore")} ›</Text>
      </Pressable>
    </Sheet>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    rowGap: {
      marginTop: 16,
    },
    flex1: {
      flex: 1,
    },
    title: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    text: {
      marginTop: 2,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    more: {
      alignSelf: "flex-start",
      marginTop: 16,
      minHeight: 40,
      justifyContent: "center",
    },
    moreText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.blue,
    },
  });
}
