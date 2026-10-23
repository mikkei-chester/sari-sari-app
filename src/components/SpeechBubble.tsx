import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { radius } from "@/theme";
import { useTheme } from "@/useTheme";

// A chat-style speech bubble Sarry talks in (like Mikkei's reference): a thin
// grey outline, gently rounded corners, and a small tail pointing at her.
//   tail "left" = Sarry is on the left: the tail is near the TOP of the left
//                 side, so it points at her face (Home greeting, tips, hints)
//   tail "top"  = Sarry is above: the tail points up at her (empty screens)
//   <SpeechBubble tail="left">...</SpeechBubble>
type SpeechBubbleProps = {
  tail: "left" | "top";
  color?: string; // the inside color (default: the card color)
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const LINE = 1.25; // the outline's thickness: thin, like a line icon
const TAIL = 10; // the tail's size

export default function SpeechBubble(props: SpeechBubbleProps) {
  const { colors } = useTheme();
  const fill = props.color ?? colors.card;
  const outline = colors.textMuted;

  // The tail = a small square turned 45°, with only TWO sides drawn. Turned,
  // those two sides make a "<" (or "^") sticking out of the bubble; the
  // square's inside is the fill color, so it hides the bubble's own outline
  // where the tail joins. One shape, no gap.
  const tailStyle: ViewStyle =
    props.tail === "left"
      ? { left: -TAIL / 2 - LINE, top: 14, borderLeftWidth: LINE, borderBottomWidth: LINE }
      : { top: -TAIL / 2 - LINE, left: "50%", marginLeft: -TAIL / 2, borderLeftWidth: LINE, borderTopWidth: LINE };

  return (
    <View
      style={[
        styles.bubble,
        { backgroundColor: fill, borderColor: outline },
        props.tail === "left" ? styles.roomLeft : styles.roomTop,
        props.style,
      ]}
    >
      <View style={[styles.tail, { backgroundColor: fill, borderColor: outline }, tailStyle]} />
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.large, // gently rounded, not a pill
    borderWidth: LINE,
  },
  // Room for the tail, so it never touches Sarry
  roomLeft: {
    marginLeft: TAIL / 2 + 2,
  },
  roomTop: {
    marginTop: TAIL / 2 + 2,
  },
  tail: {
    position: "absolute",
    width: TAIL,
    height: TAIL,
    transform: [{ rotate: "45deg" }],
  },
});
