import { useRef } from "react";
import { StyleProp, StyleSheet, Text, TextStyle, View } from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";

import CheckDraw from "@/components/CheckDraw";
import Icon from "@/components/Icon";
import { easeOutStrong, popIn } from "@/motion";
import { useTheme } from "@/useTheme";

// A checklist's tick and its crossed-out name (the shopping list).
// Only a tick you JUST made animates; rows that were already ticked when the
// list opened simply show it (otherwise opening the list would set off
// every tick at once).
//   <TickCircle checked={item.checked} size={font(26)} />
//   <StrikeText text={item.name} struck={item.checked} style={styles.name} />

// true once `value` has changed since this row was first drawn. A ref keeps
// it between draws without causing a new draw.
function useChangedSinceFirstDraw(value: boolean) {
  const before = useRef(value);
  const changed = useRef(false);
  if (before.current !== value) {
    changed.current = true;
    before.current = value;
  }
  return changed.current;
}

// ○ → a green disc pops in and its white check draws itself
export function TickCircle(props: { checked: boolean; size: number }) {
  const { colors } = useTheme();
  const fresh = useChangedSinceFirstDraw(props.checked);

  if (!props.checked) {
    return <Icon name="radio-button-unchecked" size={props.size} color={colors.border} />;
  }
  // The disc is a bit smaller than the icon box (like the ○ icon's own circle)
  const disc = Math.round(props.size * 0.84);
  return (
    <View style={[styles.box, { width: props.size, height: props.size }]}>
      <Animated.View
        entering={fresh ? popIn : undefined}
        style={[styles.box, { width: disc, height: disc, borderRadius: disc / 2, backgroundColor: colors.green }]}
      >
        <CheckDraw size={disc * 0.8} color={colors.white} ring={false} still={!fresh} />
      </Animated.View>
    </View>
  );
}

// A line draws across the name from left to right (0.22 s)
const drawLine = new Keyframe({
  0: { transform: [{ scaleX: 0 }] },
  100: { transform: [{ scaleX: 1 }], easing: easeOutStrong },
}).duration(220);

type StrikeTextProps = {
  text: string;
  struck: boolean;
  style?: StyleProp<TextStyle>;
  // How many lines the name may use while it is NOT struck (default 1).
  // A struck name is always one line: the line is drawn through the middle.
  lines?: number;
};

export function StrikeText(props: StrikeTextProps) {
  const { colors } = useTheme();
  const fresh = useChangedSinceFirstDraw(props.struck);
  return (
    // As wide as the words (not the whole row), so the line ends where they end
    <View style={styles.strikeWrap}>
      <Text style={props.style} numberOfLines={props.struck ? 1 : props.lines ?? 1}>
        {props.text}
      </Text>
      {props.struck ? (
        <Animated.View
          entering={fresh ? drawLine : undefined}
          style={[styles.line, { backgroundColor: colors.textMuted }]}
          pointerEvents="none"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
  },
  strikeWrap: {
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  line: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "50%",
    height: 2,
    marginTop: -1,
    borderRadius: 1,
    transformOrigin: "left", // grows from the left edge
  },
});
