import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import CheckDraw from "@/components/CheckDraw";
import { easeInOut } from "@/motion";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

import { useLoop } from "./hooks";

// A short list of steps for something that takes a while (a backup, a
// restore): done ones get a ✓ that draws itself, the one working now has a
// softly pulsing dot, the rest wait in grey.
//   <StepStatus steps={["Copying products", "Copying photos", "Saving the file"]} current={1} />
// current = the step working now (0 = the first); steps.length = all done.
type StepStatusProps = {
  steps: string[];
  current: number;
};

export default function StepStatus(props: StepStatusProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.list} accessibilityRole="progressbar">
      {props.steps.map((step, i) => {
        const done = i < props.current;
        const working = i === props.current;
        return (
          <View key={step} style={styles.row}>
            <View style={styles.mark}>
              {/* The ✓ appears (and draws) the moment a step becomes done */}
              {done ? <CheckDraw size={20} color={colors.green} /> : null}
              {working ? <Pulse /> : null}
              {!done && !working ? <View style={styles.waiting} /> : null}
            </View>
            <Text style={[styles.text, { color: done || working ? colors.text : colors.textMuted }]}>{step}</Text>
          </View>
        );
      })}
    </View>
  );
}

// A green ring with a dot that grows and shrinks a little (breathing)
function Pulse() {
  const styles = useStyles(makeStyles);
  const progress = useLoop(600, { easing: easeInOut, reverse: true });
  const dotStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.6 + 0.4 * progress.value }] }));
  return (
    <View style={styles.ring}>
      <Animated.View style={[styles.dot, dotStyle]} />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    list: {
      gap: 10,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    mark: {
      width: 20,
      height: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    waiting: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: colors.disabled,
    },
    ring: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 2,
      borderColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.green,
    },
    text: {
      fontSize: font(14),
      fontFamily: fonts.body,
    },
  });
}
