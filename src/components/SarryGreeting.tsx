import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";

import Mascot, { MascotPose } from "@/components/Mascot";
import PressableScale from "@/components/PressableScale";
import SpeechBubble, { BubbleKind } from "@/components/SpeechBubble";
import { keyTap } from "@/feedback";
import { greetingKey, greetingLineKey, randomTipKey, SarryTipKey } from "@/sarry";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Sarry greets you at the top of Home: Sarry + a speech bubble with
// "Magandang hapon!" and a line. Home picks what she's DOING and saying from
// the store's state (pose + line), e.g. counting when stock is low. Without
// them: waving, with a line by time of day. Tap it: she gives a tip
// (tap again for another). Hidden when Settings → Sarry's tips is off.
type SarryGreetingProps = {
  pose?: MascotPose;
  line?: string;
  kind?: BubbleKind; // the bubble's feeling (default: talk)
};

export default function SarryGreeting(props: SarryGreetingProps) {
  const { sarryOn } = useTheme();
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
      <Mascot pose={props.pose ?? "hello"} size={72} />
      {/* The speech bubble, with a little tail pointing at her */}
      <SpeechBubble tail="left" kind={props.kind} style={styles.bubble}>
        <Text style={styles.title}>
          {t(greetingKey())}
        </Text>
        <Text style={styles.line}>
          {tip !== null ? `💡 ${t(tip)}` : props.line ?? t(greetingLineKey())}
        </Text>
      </SpeechBubble>
    </PressableScale>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    // Sarry and her bubble line up at the TOP, so the tail points at her face
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6,
      marginBottom: 12,
    },
    // The bubble takes all the room next to Sarry, so the words never get cut
    bubble: {
      flex: 1,
      marginTop: 4,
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
