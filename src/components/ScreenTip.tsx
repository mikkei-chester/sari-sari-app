import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import Icon from "@/components/Icon";
import Mascot from "@/components/Mascot";
import { getSetting, setSetting } from "@/db";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Sarry's first-time tip for a screen: shown ONCE (until "Got it"), then never
// again (setting "tip_<id>"). Hidden when Sarry's tips are off.
//   <ScreenTip id="utang" />
export type ScreenTipId = "utang" | "sell" | "lowStock" | "shopping" | "report" | "catalogue";

export default function ScreenTip(props: { id: ScreenTipId }) {
  const db = useSQLiteContext();
  const { colors, font, sarryOn } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // null = still checking (show nothing), true = show, false = seen already
  const [show, setShow] = useState<boolean | null>(null);
  const key = `tip_${props.id}`;

  useEffect(() => {
    getSetting(db, key)
      .then((seen) => setShow(seen !== "1"))
      .catch(() => setShow(false));
  }, [key]);

  function gotIt() {
    setShow(false);
    setSetting(db, key, "1").catch((error) => console.log("Couldn't save the tip:", error));
  }

  if (!sarryOn || show !== true) {
    return null;
  }

  return (
    <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={styles.card}>
      <Mascot pose="thinking" size={46} />
      <View style={styles.flex1}>
        <Text style={styles.title}>{t(`screenTip.${props.id}Title`)}</Text>
        <Text style={styles.text}>{t(`screenTip.${props.id}Text`)}</Text>
      </View>
      <Pressable onPress={gotIt} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("screenTip.gotIt")}>
        <Icon name="close" size={font(20)} color={colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      marginBottom: 10,
      borderRadius: radius.large,
      backgroundColor: colors.yellowBg,
    },
    title: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    text: {
      fontSize: font(13),
      lineHeight: font(18),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 1,
    },
  });
}
