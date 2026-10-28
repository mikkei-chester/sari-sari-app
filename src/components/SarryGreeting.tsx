import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import Mascot, { MascotPose } from "@/components/Mascot";
import PressableScale from "@/components/PressableScale";
import SpeechBubble, { BubbleKind } from "@/components/SpeechBubble";
import { useSarrySize } from "@/components/useSarrySize";
import { keyTap } from "@/feedback";
import { greetingKey, greetingLineKey, randomTipKey, SarryTipKey } from "@/sarry";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One thing Sarry can do + say when you tap her
export type SarryReaction = { pose: MascotPose; line: string; kind?: BubbleKind };

// Sarry greets you at the top of Home: Sarry + a speech bubble with
// "Magandang hapon!" and a line. Home picks what she's DOING and saying from
// the store's state (pose + line), e.g. counting when stock is low.
// Tap her: she hops and does something else that fits right now (Home passes
// those as `reactions`), or gives a tip. Hidden when Sarry's tips are off.
type SarryGreetingProps = {
  pose?: MascotPose;
  line?: string;
  kind?: BubbleKind; // the bubble's feeling (default: talk)
  reactions?: SarryReaction[];
};

export default function SarryGreeting(props: SarryGreetingProps) {
  const { sarryOn } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // What she's doing after a tap (null = the normal greeting)
  const [shown, setShown] = useState<SarryReaction | null>(null);
  const lastLine = useRef<string | null>(null);
  const lastTip = useRef<SarryTipKey | null>(null);
  // A quick little hop on every tap: up 8 px and down, about a quarter second
  const hop = useSharedValue(0);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));

  if (!sarryOn) {
    return null;
  }

  function react() {
    keyTap();
    hop.value = withSequence(
      withTiming(-8, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 150, easing: Easing.in(Easing.quad) })
    );
    // A tip is always one of the choices, next to Home's reactions
    const tip = randomTipKey(lastTip.current);
    const tipLine = t(tip);
    const choices: SarryReaction[] = [...(props.reactions ?? []), { pose: "pointing", line: tipLine }];
    // Never the same line twice in a row
    const fresh = choices.filter((choice) => choice.line !== lastLine.current);
    const next = fresh[Math.floor(Math.random() * fresh.length)] ?? choices[0];
    if (next.line === tipLine) {
      lastTip.current = tip;
    }
    lastLine.current = next.line;
    setShown(next);
  }

  // 88 to notice her; she grows with a tall bubble (see useSarrySize)
  const { size, onBubbleLayout } = useSarrySize(88);
  const pose = shown !== null ? shown.pose : props.pose ?? "hello";
  const kind = shown !== null ? shown.kind : props.kind;
  const line = shown !== null ? shown.line : props.line ?? t(greetingLineKey());

  return (
    <PressableScale style={styles.row} onPress={react} accessibilityLabel={t("sarry.greetingLabel")}>
      <Animated.View style={hopStyle}>
        <Mascot pose={pose} size={size} />
      </Animated.View>
      {/* The speech bubble, with a little tail pointing at her */}
      <View style={styles.bubbleWrap} onLayout={onBubbleLayout}>
        <SpeechBubble tail="left" kind={kind} style={styles.bubble}>
          <Text style={styles.title}>{t(greetingKey())}</Text>
          <Text style={styles.line}>{line}</Text>
        </SpeechBubble>
      </View>
    </PressableScale>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    // Sarry and her bubble line up at the TOP, so the tail points at her face
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 2, // the bubble keeps its own room for the tail
      marginBottom: 12,
    },
    // The bubble takes all the room next to Sarry, so the words never get cut.
    // minHeight = room for the greeting + 2 lines (+ 16 for the outline's
    // own room): tapping her for a shorter or longer line doesn't make the
    // whole screen jump up and down.
    bubbleWrap: {
      flex: 1,
    },
    bubble: {
      minHeight: font(88) + 16,
      justifyContent: "center", // short lines sit in the middle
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
