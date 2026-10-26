import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import Mascot, { MascotPose } from "@/components/Mascot";
import SpeechBubble, { BubbleKind } from "@/components/SpeechBubble";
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
  narrow?: boolean; // a compact bubble (about 2/3 of the screen): one short line wraps into a neat block
  style?: StyleProp<ViewStyle>;
};

export default function SarrySays(props: SarrySaysProps) {
  const { sarryOn } = useTheme();
  const styles = useStyles(makeStyles);

  if (!sarryOn) {
    return null;
  }

  return (
    <View style={[styles.row, props.style]}>
      <Mascot pose={props.pose} size={props.size ?? 64} />
      <SpeechBubble
        tail="left"
        kind={props.kind}
        color={props.color}
        style={[styles.bubble, props.narrow ? styles.narrow : null]}
      >
        <View style={styles.inside}>
          <View style={styles.words}>
            {props.title !== undefined ? <Text style={styles.title}>{props.title}</Text> : null}
            <Text style={styles.text}>{props.text}</Text>
          </View>
          {props.right}
        </View>
      </SpeechBubble>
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
    bubble: {
      flexShrink: 1,
    },
    // font(...) so the bubble gets wider with Large / Extra large text
    narrow: {
      maxWidth: font(250),
    },
    inside: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    // flexShrink, not flex: 1 (flex: 1 starts from 0 width, which would
    // squeeze the words into a thin column now that the bubble fits them)
    words: {
      flexShrink: 1,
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
