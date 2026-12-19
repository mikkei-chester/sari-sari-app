import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";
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

// Tiny sky badge next to the greeting: sun in the day, moon at night
const SKY_SUN = require("../../assets/imgs/sarry-cartoon-assets/sky/sun-face.png");
const SKY_MOON = require("../../assets/imgs/sarry-cartoon-assets/sky/moon.png");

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

  // 48, growing to the bubble's height (see useSarrySize): about 64 with a
  // 2-line bubble. (Was 88 + a 3-line bubble: ~115 px of the selling screen.)
  const { size, onBubbleLayout } = useSarrySize(48);
  const pose = shown !== null ? shown.pose : props.pose ?? "hello";
  const kind = shown !== null ? shown.kind : props.kind;
  const line = shown !== null ? shown.line : props.line ?? t(greetingLineKey());
  const greeting = greetingKey();
  const skyIcon = greeting === "sarry.evening" ? SKY_MOON : SKY_SUN;

  return (
    <PressableScale style={styles.row} onPress={react} accessibilityLabel={t("sarry.greetingLabel")}>
      <Animated.View style={hopStyle}>
        <Mascot pose={pose} size={size} />
      </Animated.View>
      {/* The speech bubble, with a little tail pointing at her */}
      <View style={styles.bubbleWrap} onLayout={onBubbleLayout}>
        <SpeechBubble tail="left" kind={kind} slim style={styles.bubble}>
          {/* A small static sun/moon in the top-right corner for time-of-day warmth */}
          <Image source={skyIcon} style={styles.skyBadge} resizeMode="contain" accessibilityElementsHidden />
          {/* Greeting + line in ONE text, so they share lines: "Magandang
              hapon! 3 items are running low." Her usual line stops at 3 lines
              (2 cut the evening line mid-sentence, live QA 2026-12-12);
              a line you tapped for (a tip) shows whole. */}
          <Text style={styles.line} numberOfLines={shown === null ? 3 : undefined}>
            <Text style={styles.title}>{t(greeting)} </Text>
            {line}
          </Text>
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
      marginBottom: 6,
    },
    // The bubble takes all the room next to Sarry, so the words never get cut.
    // minHeight = room for 2 lines (2 × 18) + its padding (12) + the
    // outline's own room (16): a 1-line message doesn't make the screen
    // jump compared with a 2-line one.
    bubbleWrap: {
      flex: 1,
    },
    bubble: {
      minHeight: font(36) + 28,
      justifyContent: "center", // short lines sit in the middle
    },
    // (inside `line`: only the font and color change)
    title: {
      fontSize: font(14),
      fontFamily: fonts.title,
      color: colors.green,
    },
    line: {
      fontSize: font(13),
      lineHeight: font(18),
      fontFamily: fonts.body,
      color: colors.textSoft,
      paddingRight: 20, // leave room for the tiny sun/moon badge
    },
    skyBadge: {
      position: "absolute",
      top: 0,
      right: 0,
      width: 20,
      height: 20,
      opacity: 0.9,
    },
  });
}
