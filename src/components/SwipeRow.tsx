import { ReactNode, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import ReanimatedSwipeable, { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import Icon, { MIconName } from "@/components/Icon";
import { keyTap } from "@/feedback";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A list row you can swipe sideways to reveal an action button, like banking
// apps: swipe RIGHT → the `left` action appears, swipe LEFT → the `right`
// one. Tap the revealed button to do it (two steps, so nothing happens by
// accident). Every action here ALSO exists as a normal button somewhere.
//   <SwipeRow left={{ icon: "payments", label: "Bayad", tone: "green", onPress: pay }}>
//     ...the row...
//   </SwipeRow>
export type SwipeAction = {
  icon: MIconName;
  label: string;
  tone: "green" | "red" | "purple" | "blue";
  onPress: () => void;
};

type SwipeRowProps = {
  left?: SwipeAction;
  right?: SwipeAction;
  children: ReactNode;
};

export default function SwipeRow(props: SwipeRowProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  // To close the row again after the action (the row's own methods)
  const ref = useRef<SwipeableMethods>(null);

  function button(action: SwipeAction) {
    const color = colors[action.tone];
    return (
      <Pressable
        style={({ pressed }) => [styles.action, { backgroundColor: color }, pressed ? styles.pressed : null]}
        onPress={() => {
          keyTap();
          ref.current?.close();
          action.onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={action.label}
      >
        <Icon name={action.icon} size={font(22)} color={colors.white} />
        <Text style={styles.label} numberOfLines={1}>
          {action.label}
        </Text>
      </Pressable>
    );
  }

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={2}
      leftThreshold={40}
      rightThreshold={40}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={props.left !== undefined ? () => <View style={styles.side}>{button(props.left!)}</View> : undefined}
      renderRightActions={props.right !== undefined ? () => <View style={styles.side}>{button(props.right!)}</View> : undefined}
    >
      {props.children}
    </ReanimatedSwipeable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    side: {
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    action: {
      width: 84,
      flex: 1,
      maxHeight: 88,
      marginVertical: 4,
      borderRadius: radius.medium,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },
    pressed: {
      opacity: 0.8,
    },
    label: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.white,
    },
  });
}
