import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";

import Mascot from "@/components/Mascot";
import PressableScale from "@/components/PressableScale";
import SpeechBubble from "@/components/SpeechBubble";
import { keyTap } from "@/feedback";
import { greetingKey, greetingLineKey, randomTipKey, SarryTipKey } from "@/sarry";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Sarry greets you at the top of Home: her face + a speech bubble with
// "Magandang hapon!" and a line by time of day. Tap it: she gives a tip
// (tap again for another). Hidden when Settings → Sarry's tips is off.
export default function SarryGreeting() {
  const { colors, sarryOn } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // The tip on show (null = the normal greeting line)
  const [tip, setTip] = useState<SarryTipKey | null>(null);
  const lastTip = useRef<SarryTipKey | null>(null);

  if (!sarryOn) {
    return null;
  }

  function nextTip() {
    keyTap();
    const next = randomTipKey(lastTip.current);
    lastTip.current = next;
    setTip(next);
  }

  return (
    <PressableScale style={styles.row} onPress={nextTip} accessibilityLabel={t("sarry.greetingLabel")}>
      <Mascot pose="head" size={52} />
      {/* The speech bubble, with a little tail pointing at her */}
      <SpeechBubble tail="left" color={colors.greenBg} style={styles.bubble}>
        <Text style={styles.title} numberOfLines={1}>
          {t(greetingKey())}
        </Text>
        <Text style={styles.line} numberOfLines={2}>
          {tip !== null ? `💡 ${t(tip)}` : t(greetingLineKey())}
        </Text>
      </SpeechBubble>
    </PressableScale>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 12,
    },
    bubble: {
      flex: 1,
    },
    title: {
      fontSize: font(15),
      fontFamily: fonts.title,
      color: colors.green,
    },
    line: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 1,
    },
  });
}
