import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import Mascot, { MascotPose } from "@/components/Mascot";
import SpeechBubble, { BubbleKind } from "@/components/SpeechBubble";
import { useSarrySize } from "@/components/useSarrySize";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Sarry next to a speech bubble: what she's doing (the pose) + what she says.
//   <SarrySays pose="investigating" title="I checked your sales" text="Fridays sell the most." />
// Hidden when Settings → Sarry's tips and reactions is off.
type SarrySaysProps = {
  pose: MascotPose;
  kind?: BubbleKind; // the bubble's feeling (default: talk)
  title?: string;
  text: string;
  color?: string; // the bubble's inside color (default: white)
  size?: number; // Sarry's size (default 64)
  right?: React.ReactNode; // e.g. an × button inside the bubble
  style?: StyleProp<ViewStyle>;
};

export default function SarrySays(props: SarrySaysProps) {
  const { sarryOn } = useTheme();
  const styles = useStyles(makeStyles);
  // She grows with a tall bubble (see useSarrySize)
  const { size, onBubbleLayout } = useSarrySize(props.size ?? 64);

  if (!sarryOn) {
    return null;
  }

  return (
    <View style={[styles.row, props.style]}>
      <Mascot pose={props.pose} size={size} />
      <View style={styles.bubble} onLayout={onBubbleLayout}>
      <SpeechBubble tail="left" kind={props.kind} color={props.color}>
        <View style={styles.inside}>
          <View style={styles.words}>
            {props.title !== undefined ? <Text style={styles.title}>{props.title}</Text> : null}
            <Text style={styles.text}>{props.text}</Text>
          </View>
          {props.right}
        </View>
      </SpeechBubble>
      </View>
    </View>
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
    // The bubble is as wide as its words (a short line = a small bubble, not
    // one stretched across the screen); flexShrink lets long lines wrap
    // The bubble takes the rest of the row next to Sarry
    // minWidth 0: never wider than the room that's left, even if the words
    // are measured as one long line first (it spilled past the screen's
    // right edge in the "Puhunan went up" sheet, 2026-12-13)
    bubble: {
      flex: 1,
      minWidth: 0,
    },
    inside: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    // The words fill the bubble, so an × button sits at the right edge
    words: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontSize: font(14),
      fontFamily: fonts.title,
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
