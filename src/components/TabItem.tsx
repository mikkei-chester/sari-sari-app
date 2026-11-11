import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { easeOutPop, easeOutStrong } from "@/motion";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One tab of Sarry's bottom bar (SarryTabBar.tsx draws the bar around it):
// the cartoon icon + the label. When the tab opens, its icon dips to 85% and
// pops back past full size once (easeOutPop: one small overshoot, no wobble).
// This is the shrink-and-enlarge Mikkei wants to keep.

export type TabEntry = { key: string; label: string; icon: CartoonIconName };

export type TabItemProps = {
  item: TabEntry;
  open: boolean; // this tab is the open one (it gets the pop)
  lit: boolean; // drawn in color (icon on, green label) instead of grey
  lift: number; // px the icon moves up when the tab opens (negative = up)
  zoom: number; // the icon's size when open (1 = no change)
  onPress?: () => void;
  copy?: boolean; // the lit copy inside the pill: only a picture, not tappable
};

//   move: 0 → 1 when the tab opens (the icon's lift and zoom follow it)
//   pop:  the tap reward, 1 → 0.85 → past 1 → 1
export default function TabItem(props: TabItemProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const move = useSharedValue(props.open ? 1 : 0);
  const pop = useSharedValue(1);

  useEffect(() => {
    move.value = withTiming(props.open ? 1 : 0, { duration: 300, easing: easeOutPop });
    if (props.open) {
      pop.value = withSequence(
        withTiming(0.85, { duration: 70, easing: easeOutStrong }),
        withTiming(1, { duration: 260, easing: easeOutPop })
      );
    }
  }, [props.open]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: props.lift * move.value },
      { scale: (1 + (props.zoom - 1) * move.value) * pop.value },
    ],
  }));

  const content = (
    <>
      <Animated.View style={iconStyle}>
        <SarryIcon name={props.item.icon} size={26} off={!props.lit} />
      </Animated.View>
      <Text style={[styles.label, { color: props.lit ? colors.green : colors.textMuted }]} numberOfLines={1}>
        {props.item.label}
      </Text>
    </>
  );

  if (props.copy) {
    return <View style={styles.item}>{content}</View>;
  }
  return (
    <PressableScale
      soft
      style={styles.item}
      onPress={props.onPress}
      accessibilityRole="tab"
      accessibilityLabel={props.item.label}
      selected={props.open}
    >
      {content}
    </PressableScale>
  );
}

function makeStyles({ font }: Theme) {
  return StyleSheet.create({
    item: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },
    label: {
      fontSize: font(11),
      fontFamily: fonts.label,
    },
  });
}
