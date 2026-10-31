import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { SlideInUp, SlideOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "@/components/Icon";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A small message that slides down from the top for 2.5 seconds, e.g.
// "✓ Sold 1 × Coke Mismo · ₱20.00". Idea from rnui.dev's Toast and
// gluestack's Toast (success color, auto-hide); built with Reanimated only.
//
// The screen keeps the text in state and clears it when the toast is done:
//   const [toast, setToast] = useState<string | null>(null);
//   <Toast message={toast} onHide={() => setToast(null)} />
// With a button on the right (the toast then stays a bit longer):
//   <Toast ... action={{ label: "UNDO", onPress: undoIt }} />
type ToastProps = {
  message: string | null; // null = no toast
  onHide: () => void;
  tone?: "success" | "error"; // default success (green)
  action?: { label: string; onPress: () => void };
  // Changes for each new event, so the same words shown again still get their
  // full time (sell the same item twice: the UNDO doesn't vanish early)
  stamp?: number;
};

const SHOW_MS = 2500;
const SHOW_WITH_ACTION_MS = 4500; // time to read it AND reach the button

export default function Toast(props: ToastProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  // onHide can change on every redraw; a ref always has the newest one
  const onHideRef = useRef(props.onHide);
  onHideRef.current = props.onHide;

  // Hide after a while. A NEW message restarts the timer.
  useEffect(() => {
    if (props.message === null) {
      return;
    }
    const showFor = props.action !== undefined ? SHOW_WITH_ACTION_MS : SHOW_MS;
    const timer = setTimeout(() => onHideRef.current(), showFor);
    return () => clearTimeout(timer);
  }, [props.message, props.stamp]);

  if (props.message === null) {
    return null;
  }

  const isError = props.tone === "error";
  return (
    // It slides in once. A new message while it shows only changes the words:
    // selling is tapped many times a day and shouldn't replay the slide.
    <Animated.View
      entering={SlideInUp.duration(220)}
      exiting={SlideOutUp.duration(180)}
      style={[styles.wrap, { top: insets.top + 8 }]}
      // Taps go through to the screen, except on the action button
      pointerEvents={props.action !== undefined ? "box-none" : "none"}
      accessibilityLiveRegion="polite" // Android screen readers read it out
    >
      <View style={[styles.toast, { backgroundColor: isError ? colors.red : colors.green }]}>
        <View style={styles.checkCircle}>
          <Icon name={isError ? "close" : "check"} size={font(18)} color={isError ? colors.red : colors.green} />
        </View>
        <Text style={styles.text} numberOfLines={2}>
          {props.message}
        </Text>
        {props.action !== undefined ? (
          <Pressable
            style={styles.action}
            onPress={props.action.onPress}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.actionText}>{props.action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      position: "absolute",
      left: 16,
      right: 16,
      zIndex: 10,
    },
    toast: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 52,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: radius.large,
      shadowColor: "#000",
      shadowOpacity: 0.15,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 6,
    },
    checkCircle: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.white,
      alignItems: "center",
      justifyContent: "center",
    },
    action: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.22)",
    },
    actionText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    text: {
      flex: 1,
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.white,
    },
  });
}
