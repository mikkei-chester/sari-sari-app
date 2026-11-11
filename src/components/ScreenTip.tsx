import { SQLiteDatabase, useSQLiteContext } from "expo-sqlite";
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

// Which tips were already seen (filled from the settings as screens ask),
// and who wants to know when one is dismissed. Plain variables outside the
// components, shared by the tip and its screen (like dialog.ts).
const seenTips: Partial<Record<ScreenTipId, boolean>> = {};
const tipListeners = new Set<() => void>();

// Is this screen's first-time tip on show right now?
//   null = still checking, true = showing, false = seen (or Sarry is off)
// Screens use it for "one Sarry at a time": their own Sarry line waits
// until the tip is dismissed.
export function useTipShowing(id: ScreenTipId): boolean | null {
  const db = useSQLiteContext();
  const { sarryOn } = useTheme();
  const [seen, setSeen] = useState<boolean | undefined>(seenTips[id]);

  useEffect(() => {
    // Hear about "Got it" from the tip, wherever it is on the screen
    const listener = () => setSeen(seenTips[id]);
    tipListeners.add(listener);
    if (seenTips[id] === undefined) {
      getSetting(db, `tip_${id}`)
        .then((saved) => {
          seenTips[id] = saved === "1";
          setSeen(seenTips[id]);
        })
        .catch(() => setSeen(true));
    }
    return () => {
      tipListeners.delete(listener);
    };
  }, [id]);

  if (!sarryOn) {
    return false;
  }
  return seen === undefined ? null : !seen;
}

// Show a screen's tip again (Learn Sarry → Show me): forget that it was seen,
// so it appears the next time that screen opens
export async function showTipAgain(db: SQLiteDatabase, id: ScreenTipId) {
  seenTips[id] = false;
  tipListeners.forEach((listener) => listener());
  await setSetting(db, `tip_${id}`, "0");
}

export default function ScreenTip(props: { id: ScreenTipId }) {
  const db = useSQLiteContext();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const show = useTipShowing(props.id);

  function gotIt() {
    seenTips[props.id] = true;
    tipListeners.forEach((listener) => listener()); // the screen's own Sarry can come back
    setSetting(db, `tip_${props.id}`, "1").catch((error) => console.log("Couldn't save the tip:", error));
  }

  if (show !== true) {
    return null;
  }

  return (
    <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={styles.wrap}>
      <SarrySays
        pose={TIP_POSE[props.id]}
        size={60}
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
