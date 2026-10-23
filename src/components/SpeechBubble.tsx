import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { useTheme } from "@/useTheme";

// A comic-style speech bubble Sarry talks in: white, a dark outline, very
// round, with a little outlined tail pointing at her.
//   tail "left" = Sarry is on the left: the tail sits at the bottom-left and
//                 points down-left at her (tips, the Home greeting)
//   tail "top"  = Sarry is above: the tail points up at her (empty screens)
//   <SpeechBubble tail="left">...</SpeechBubble>
type SpeechBubbleProps = {
  tail: "left" | "top";
  color?: string; // the inside color (default: white / the card color)
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const LINE = 1.5; // the outline's thickness
const TAIL = 12; // the tail's size

export default function SpeechBubble(props: SpeechBubbleProps) {
  const { colors } = useTheme();
  const fill = props.color ?? colors.card;
  const outline = colors.text;

  // The tail = two triangles made from borders: a dark one, and a slightly
  // smaller one in the fill color on top of it. What's left of the dark one
  // looks like the tail's outline. The fill one also covers the bubble's
  // own outline where the tail joins, so they look like one shape.
  let outer: ViewStyle;
  let inner: ViewStyle;
  if (props.tail === "left") {
    // A right-angle triangle hanging under the bubble's bottom-left corner
    outer = {
      left: 18,
      bottom: -TAIL,
      borderTopWidth: TAIL,
      borderRightWidth: TAIL,
      borderTopColor: outline,
      borderRightColor: "transparent",
    };
    inner = {
      left: 18 + LINE,
      bottom: -TAIL + LINE * 2 + 0.5,
      borderTopWidth: TAIL - LINE * 2,
      borderRightWidth: TAIL - LINE * 2,
      borderTopColor: fill,
      borderRightColor: "transparent",
    };
  } else {
    // A triangle on top, in the middle, pointing up
    outer = {
      top: -TAIL,
      left: "50%",
      marginLeft: -TAIL,
      borderLeftWidth: TAIL,
      borderRightWidth: TAIL,
      borderBottomWidth: TAIL,
      borderLeftColor: "transparent",
      borderRightColor: "transparent",
      borderBottomColor: outline,
    };
    inner = {
      top: -TAIL + LINE * 2 + 0.5,
      left: "50%",
      marginLeft: -(TAIL - LINE * 2),
      borderLeftWidth: TAIL - LINE * 2,
      borderRightWidth: TAIL - LINE * 2,
      borderBottomWidth: TAIL - LINE * 2,
      borderLeftColor: "transparent",
      borderRightColor: "transparent",
      borderBottomColor: fill,
    };
  }

  return (
    <View
      style={[
        styles.bubble,
        { backgroundColor: fill, borderColor: outline, marginBottom: props.tail === "left" ? TAIL : 0 },
        props.tail === "top" ? { marginTop: TAIL } : null,
        props.style,
      ]}
    >
      <View style={[styles.tail, outer]} />
      <View style={[styles.tail, inner]} />
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24, // very round, like a cloud
    borderWidth: LINE,
  },
  tail: {
    position: "absolute",
    width: 0,
    height: 0,
  },
});
