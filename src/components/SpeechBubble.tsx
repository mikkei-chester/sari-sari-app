import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { radius } from "@/theme";
import { useTheme } from "@/useTheme";

// A rounded "cloud" Sarry talks in, with a little tail pointing at her.
//   tail "left" = Sarry is on the left (tips, the Home greeting)
//   tail "top"  = Sarry is above (empty screens)
//   <SpeechBubble tail="left" color={colors.yellowBg}>...</SpeechBubble>
type SpeechBubbleProps = {
  tail: "left" | "top";
  color?: string; // the bubble's color (default: the card color)
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const TAIL = 8; // how far the tail sticks out

export default function SpeechBubble(props: SpeechBubbleProps) {
  const { colors } = useTheme();
  const color = props.color ?? colors.card;

  // The tail is a triangle made from borders: a box with no size, where only
  // ONE border has a color, looks like a triangle
  const tailStyle: ViewStyle =
    props.tail === "left"
      ? {
          left: -TAIL,
          top: "50%",
          marginTop: -TAIL,
          borderTopWidth: TAIL,
          borderBottomWidth: TAIL,
          borderRightWidth: TAIL + 1,
          borderTopColor: "transparent",
          borderBottomColor: "transparent",
          borderRightColor: color,
        }
      : {
          top: -TAIL,
          left: "50%",
          marginLeft: -TAIL,
          borderLeftWidth: TAIL,
          borderRightWidth: TAIL,
          borderBottomWidth: TAIL + 1,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: color,
        };

  return (
    <View style={[styles.bubble, { backgroundColor: color }, props.style]}>
      <View style={[styles.tail, tailStyle]} />
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.large + 4, // extra round, like a cloud
  },
  tail: {
    position: "absolute",
    width: 0,
    height: 0,
  },
});
