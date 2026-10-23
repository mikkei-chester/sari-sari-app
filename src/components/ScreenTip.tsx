import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import Icon from "@/components/Icon";
import { MascotPose } from "@/components/Mascot";
import SarrySays from "@/components/SarrySays";
import { getSetting, setSetting } from "@/db";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Sarry's first-time tip for a screen: shown ONCE (until "Got it"), then never
// again (setting "tip_<id>"). Hidden when Sarry's tips are off.
//   <ScreenTip id="utang" />
export type ScreenTipId = "utang" | "sell" | "lowStock" | "shopping" | "report" | "catalogue";

// What Sarry is doing on each screen's tip
const TIP_POSE: Record<ScreenTipId, MascotPose> = {
  utang: "pointing",
  sell: "searching",
  lowStock: "counting",
  shopping: "counting",
  report: "investigating",
  catalogue: "pointing",
};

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
    <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={styles.wrap}>
      <SarrySays
        pose={TIP_POSE[props.id]}
        size={60}
        color={colors.yellowBg}
        title={t(`screenTip.${props.id}Title`)}
        text={t(`screenTip.${props.id}Text`)}
        right={
          <Pressable onPress={gotIt} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("screenTip.gotIt")}>
            <Icon name="close" size={font(20)} color={colors.textMuted} />
          </Pressable>
        }
      />
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      marginBottom: 2,
    },
  });
}
