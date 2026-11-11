import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import Sheet from "@/components/Sheet";
import { setSetting } from "@/db";
import { MIN_NOTHING_PHOTOS } from "@/snap";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Opened from the message pill under the Scan to sell camera (tap it;
// it has a small tune icon): says in plain words how Snap works right now, with the two
// switches right there (the same settings as Settings → Scanning).
type SnapModeSheetProps = {
  visible: boolean;
  handsFree: boolean;
  sellsItself: boolean; // the switch "Sell items Snap knows without asking"
  hasNothingPhotos: boolean; // enough "Not an item" photos (MIN_NOTHING_PHOTOS)? Without them, Snap asks first anyway
  onHandsFree: (on: boolean) => void;
  onSellsItself: (on: boolean) => void;
  onClose: () => void;
};

export default function SnapModeSheet(props: SnapModeSheetProps) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  function changeHandsFree(on: boolean) {
    props.onHandsFree(on);
    setSetting(db, "snap_hands_free", on ? "1" : "0").catch((error) => console.log("Couldn't save:", error));
  }

  function changeSellsItself(on: boolean) {
    props.onSellsItself(on);
    setSetting(db, "snap_sells_itself", on ? "1" : "0").catch((error) => console.log("Couldn't save:", error));
  }

  // What really happens: "sells by itself" also needs enough Not an item photos
  let sellText = t("snap.modeAsks");
  if (props.sellsItself && props.hasNothingPhotos) {
    sellText = t("snap.modeSells");
  } else if (props.sellsItself) {
    sellText = t("snap.modeAsksNoNothing", { min: MIN_NOTHING_PHOTOS });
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
      <View style={[styles.row, styles.rowGap]}>
        <View style={styles.flex1}>
          <Text style={styles.title}>{t("settings.snapAuto")}</Text>
          <Text style={[styles.text, props.sellsItself && !props.hasNothingPhotos ? { color: colors.orange } : null]}>
            {sellText}
          </Text>
        </View>
        <Switch
          value={props.sellsItself}
          onValueChange={changeSellsItself}
          trackColor={{ false: colors.border, true: colors.green }}
          thumbColor={colors.white}
          accessibilityLabel={t("settings.snapAuto")}
        />
      </View>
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
