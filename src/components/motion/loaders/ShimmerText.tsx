import { useState } from "react";
import { StyleProp, StyleSheet, Text, TextStyle, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { easeInOut } from "@/motion";
import { useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// One line of grey text with a darker shine sweeping across it ("Looking
// for the product...").
//   <ShimmerText text={t("snap.looking")} style={{ fontSize: font(14) }} />
//
// How, with transform only: the text is drawn twice. Grey underneath; on top,
// the same text in the normal color inside a narrow "window" that clips it.
// The window slides right while the text inside slides left by the same
// amount, so the words stay still and only the window moves.
type ShimmerTextProps = {
  text: string;
  style?: StyleProp<TextStyle>; // size, font (one line only)
};

const WINDOW = 46; // the shine's width in px

export default function ShimmerText(props: ShimmerTextProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const progress = useLoop(1400, { easing: easeInOut });

  const windowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -WINDOW + progress.value * (width + WINDOW) }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: WINDOW - progress.value * (width + WINDOW) }],
  }));

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessibilityRole="progressbar">
      <Text style={[props.style, { color: colors.textMuted }]} numberOfLines={1}>
        {props.text}
      </Text>
      {width > 0 ? (
        <Animated.View style={[styles.window, windowStyle]} importantForAccessibility="no-hide-descendants">
          <Animated.View style={[{ width: width }, textStyle]}>
            <Text style={[props.style, { color: colors.text }]} numberOfLines={1}>
              {props.text}
            </Text>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  window: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: WINDOW,
    overflow: "hidden",
  },
});
