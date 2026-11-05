import { ComponentType, useEffect, useState } from "react";
import { LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { keyTap } from "@/feedback";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { easeOutPop, easeOutStrong } from "@/motion";
import { cardShadow, fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

import {
  FloatingNotch,
  FrostedGlide,
  GlowTrail,
  HoppingDot,
  IndicatorProps,
  LensZoom,
  LiquidBulge,
  LiquidStretch,
  PopRipple,
  SlidingPill,
  Spotlight,
  useSlide,
  WormUnderline,
} from "./indicators";

// A bottom tab bar with 12 ways to show which tab is open (`variant`).
// For now it lives only in the Motion lab (/motion-lab) so Mikkei can try them
// on the phone; the real bar in (tabs)/_layout.tsx doesn't use it yet.
//
//   const [tab, setTab] = useState(0);
//   <TabBar
//     variant="color-sweep"
//     items={[{ key: "home", label: "Home", icon: "home" }, ...]}
//     index={tab}
//     onChange={setTab}
//   />
//
// Every variant also gives the same small reward on each tap (from Emil
// Kowalski's rules: answer the tap at once, keep it short):
//   - a light "tick" you feel (keyTap haptic)
//   - the new tab's icon dips to 85% and pops back past full size once
//     (easeOutPop: one small overshoot, no wobble), ~300 ms

// A "union type": variant must be exactly one of these words (TypeScript
// warns about a typo like "slidng-pill").
export type TabBarVariant =
  | "color-sweep"
  | "pop-ripple"
  | "sliding-pill"
  | "liquid-bulge"
  | "floating-notch"
  | "worm-underline"
  | "hopping-dot"
  | "spotlight"
  | "glow-trail"
  | "frosted-glide"
  | "lens-zoom"
  | "liquid-stretch";

export const TAB_BAR_VARIANTS: TabBarVariant[] = [
  "color-sweep",
  "pop-ripple",
  "liquid-stretch",
  "sliding-pill",
  "liquid-bulge",
  "floating-notch",
  "worm-underline",
  "hopping-dot",
  "spotlight",
  "glow-trail",
  "frosted-glide",
  "lens-zoom",
];

export type TabBarItem = { key: string; label: string; icon: CartoonIconName };

type TabBarProps = {
  variant: TabBarVariant;
  items: TabBarItem[];
  index: number; // the open tab
  onChange: (index: number) => void;
};

// What each variant needs:
//   under: drawn UNDER the bar (only the part sticking out shows)
//   over:  drawn on the bar, behind the icons
//   sweep: the color-sweep look (drawn by TabBar itself, see SweepWindow)
//   lift:  px the open tab's icon moves up (negative = up)
//   zoom:  how much the open tab's icon grows (1 = not at all)
//   grey:  the bar is grey instead of white (so the frosted pill shows)
// ComponentType<IndicatorProps> = "any component that takes IndicatorProps".
type VariantLook = {
  under?: ComponentType<IndicatorProps>;
  over?: ComponentType<IndicatorProps>;
  sweep?: boolean;
  lift: number;
  zoom: number;
  grey?: boolean;
};

// Record<A, B> = an object with a B for EVERY A: forget a variant and
// TypeScript says so.
const LOOKS: Record<TabBarVariant, VariantLook> = {
  "color-sweep": { sweep: true, lift: 0, zoom: 1 },
  "pop-ripple": { over: PopRipple, lift: 0, zoom: 1.1 },
  "sliding-pill": { over: SlidingPill, lift: 0, zoom: 1 },
  "liquid-bulge": { under: LiquidBulge, lift: -9, zoom: 1 },
  "floating-notch": { over: FloatingNotch, lift: -18, zoom: 1 },
  "worm-underline": { over: WormUnderline, lift: -2, zoom: 1 },
  "hopping-dot": { over: HoppingDot, lift: -2, zoom: 1 },
  spotlight: { over: Spotlight, lift: 0, zoom: 1.08 },
  "glow-trail": { over: GlowTrail, lift: 0, zoom: 1.08 },
  "frosted-glide": { over: FrostedGlide, lift: 0, zoom: 1, grey: true },
  "lens-zoom": { over: LensZoom, lift: 0, zoom: 1.15 },
  "liquid-stretch": { over: LiquidStretch, lift: 0, zoom: 1 },
};

export default function TabBar(props: TabBarProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const look = LOOKS[props.variant];
  // Same height as the real bar: taller with bigger text
  const height = 44 + font(20);

  // The bar's width, measured once it's drawn; each tab gets an equal share
  const [width, setWidth] = useState(0);
  const itemWidth = width / props.items.length;
  function measure(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width);
  }

  function choose(i: number) {
    // The tick only when it really changes (tapping the open tab again: nothing)
    if (i !== props.index) {
      keyTap();
    }
    props.onChange(i);
  }

  // Capitalized names, because JSX treats <under /> as an unknown tag
  const Under = look.under;
  const Over = look.over;

  return (
    <View style={{ height: height }} onLayout={measure}>
      {Under && width > 0 ? <Under index={props.index} itemWidth={itemWidth} height={height} /> : null}
      <View style={[styles.bar, { backgroundColor: look.grey ? colors.greyBg : colors.card }]} />
      {Over && width > 0 ? <Over index={props.index} itemWidth={itemWidth} height={height} /> : null}
      <View style={styles.row}>
        {props.items.map((item, i) => (
          <TabItem
            key={item.key}
            item={item}
            open={i === props.index}
            // In color-sweep every tab underneath stays grey: the window lights them
            lit={look.sweep ? false : i === props.index}
            lift={look.lift}
            zoom={look.zoom}
            onPress={() => choose(i)}
          />
        ))}
      </View>
      {look.sweep && width > 0 ? (
        <SweepWindow
          items={props.items}
          index={props.index}
          itemWidth={itemWidth}
          width={width}
          height={height}
        />
      ) : null}
    </View>
  );
}

// color-sweep (Emil's tab trick): the whole row is drawn TWICE. Underneath,
// every tab is grey. On top, a pill-shaped "window" holds a second row where
// every tab is lit (colored icon, green label). The window slides to the open
// tab while the row inside slides the other way by the same amount, so the
// lit row stays in place and only the window moves. Result: tabs light up
// exactly where the pill passes, even halfway, which a color change can't do.
type SweepWindowProps = {
  items: TabBarItem[];
  index: number;
  itemWidth: number;
  width: number;
  height: number;
};

function SweepWindow(props: SweepWindowProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const x = useSlide(props.index * props.itemWidth, 320, easeOutStrong);
  const windowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value }] }));
  return (
    // pointerEvents="none": taps go through the window to the real tabs below
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={[styles.sweepWindow, { width: props.itemWidth, backgroundColor: colors.greenBg }, windowStyle]}
    >
      <Animated.View style={[styles.sweepRow, { width: props.width, height: props.height }, rowStyle]}>
        {props.items.map((item, i) => (
          <TabItem key={item.key} item={item} open={i === props.index} lit lift={0} zoom={1} copy />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

export type TabItemProps = {
  item: TabBarItem;
  open: boolean; // this tab is the open one (it gets the pop)
  lit: boolean; // drawn in color (icon on, green label) instead of grey
  lift: number;
  zoom: number;
  onPress?: () => void;
  copy?: boolean; // the color-sweep's lit copy: only a picture, not tappable
};

// One tab: Sarry's cartoon icon + label.
//   move: 0 → 1 when the tab opens (the icon's lift and zoom follow it)
//   pop:  the tap reward, 1 → 0.85 → past 1 → 1
export function TabItem(props: TabItemProps) {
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
    bar: {
      ...StyleSheet.absoluteFill,
      ...cardShadow,
    },
    row: {
      ...StyleSheet.absoluteFill,
      flexDirection: "row",
    },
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
    // The window is as tall as the bar minus 6 px top and bottom; the lit row
    // inside is moved up 6 px so it lines up exactly with the grey row below
    sweepWindow: {
      position: "absolute",
      left: 0,
      top: 6,
      bottom: 6,
      borderRadius: 999,
      overflow: "hidden",
    },
    sweepRow: {
      position: "absolute",
      left: 0,
      top: -6,
      flexDirection: "row",
    },
  });
}
