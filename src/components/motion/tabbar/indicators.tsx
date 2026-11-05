import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  EasingFunction,
  EasingFunctionFactory,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { easeOut, easeOutPop, easeOutStrong, MOVE_MS, QUICK_MS } from "@/motion";
import { cardShadow } from "@/theme";
import { useTheme } from "@/useTheme";

// The moving parts of the TabBar's variants: the thing that shows WHICH tab is
// open (a pill, a dot, a line...). Each one is a small component that gets the
// open tab's index and slides itself there. TabBar.tsx picks one by `variant`.
//
// All of them follow Sarry's motion rules: ease-out (fast start, soft stop),
// ~160–260 ms, no springs, only transform and opacity. With the phone's
// "Remove animations" on, Reanimated skips the slide and they jump there.

export type IndicatorProps = {
  index: number; // the open tab (0, 1, 2...)
  itemWidth: number; // each tab's width in px (the bar's width / number of tabs)
  height: number; // the bar's height in px
};

// The middle of tab `index`, in px from the bar's left edge
function centerOf(index: number, itemWidth: number) {
  return index * itemWidth + itemWidth / 2;
}

// A number that SLIDES to `target` each time it changes (withTiming).
// The first time it's simply put there, so nothing slides in from 0.
// `easing`: the curve; easeOutStrong by default (instant start, soft glide).
export function useSlide(
  target: number,
  durationMs: number = MOVE_MS,
  easing: EasingFunction | EasingFunctionFactory = easeOutStrong
): SharedValue<number> {
  const value = useSharedValue(target);
  useEffect(() => {
    value.value = withTiming(target, { duration: durationMs, easing: easing });
  }, [target]);
  return value;
}

// Runs `onChange` when the open tab changes, but NOT on the first draw
// (useRef keeps "is this the first time?" between draws without redrawing).
export function useOnTabChange(index: number, onChange: () => void) {
  const firstTime = useRef(true);
  useEffect(() => {
    if (firstTime.current) {
      firstTime.current = false;
      return;
    }
    onChange();
  }, [index]);
}

// 1. sliding-pill: a soft green pill slides behind the open tab.
export function SlidingPill(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(props.index * props.itemWidth);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View style={[styles.layer, { width: props.itemWidth, height: props.height }, style]}>
      <View style={[styles.pill, { backgroundColor: colors.greenBg }]} />
    </Animated.View>
  );
}

// 2. liquid-bulge: a bump rises out of the bar's top edge above the open tab,
// and that tab's icon lifts into it. The bump is a circle drawn UNDER the bar,
// so only its top half shows: it looks like the bar itself swells up.
const BULGE = 60;
export function LiquidBulge(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(centerOf(props.index, props.itemWidth) - BULGE / 2);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[styles.bulge, { backgroundColor: colors.card }, style]} />;
}

// 3. floating-notch: a round "notch" floats above the bar (like the Scan
// button) and slides to the open tab; the icon lifts into it.
const NOTCH = 50;
export function FloatingNotch(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(centerOf(props.index, props.itemWidth) - NOTCH / 2);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View
      style={[styles.notch, { backgroundColor: colors.greenBg, borderColor: colors.background }, style]}
    />
  );
}

// 4. worm-underline: a short line under the label that STRETCHES toward the
// new tab, then catches up. Its front end moves fast and its back end slow;
// the line is drawn from one end to the other.
//
// How, with transform only: the line is WORM px wide. We move it to the middle
// of the two ends (translateX) and stretch it to their distance (scaleX).
const WORM = 24;
export function WormUnderline(props: IndicatorProps) {
  const { colors } = useTheme();
  const target = centerOf(props.index, props.itemWidth);
  const fast = useSlide(target, QUICK_MS);
  const slow = useSlide(target, 320);
  const style = useAnimatedStyle(() => {
    const left = Math.min(fast.value, slow.value) - WORM / 2;
    const right = Math.max(fast.value, slow.value) + WORM / 2;
    return {
      transform: [{ translateX: (left + right) / 2 - WORM / 2 }, { scaleX: (right - left) / WORM }],
    };
  });
  return <Animated.View style={[styles.worm, { backgroundColor: colors.green }, style]} />;
}

// 5. hopping-dot: a dot under the label hops over to the new tab:
// it slides sideways while going up 8 px and back down (one short arc).
const DOT = 7;
export function HoppingDot(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(centerOf(props.index, props.itemWidth) - DOT / 2, 240);
  const y = useSharedValue(0);
  useOnTabChange(props.index, () => {
    // Up fast-then-slow, down slow-then-fast: how a thrown thing moves
    y.value = withSequence(
      withTiming(-8, { duration: 120, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 120, easing: Easing.in(Easing.quad) })
    );
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: colors.green }, style]} />;
}

// 6. spotlight: a short "lamp" on the bar's top edge with a soft green light
// falling down onto the open tab. The light is a gradient that fades into the
// bar's own color, so it looks see-through.
export function Spotlight(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(props.index * props.itemWidth);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View style={[styles.layer, { width: props.itemWidth, height: props.height }, style]}>
      <LinearGradient colors={[colors.glowTop, colors.card]} style={styles.light} />
      <View style={[styles.lamp, { backgroundColor: colors.green }]} />
    </Animated.View>
  );
}

// 7. glow-trail: a bright bar on the top edge with fainter copies trailing
// behind it, each a little slower, like a light leaving a streak.
const TRAIL = [
  { durationMs: 180, opacity: 1 },
  { durationMs: 250, opacity: 0.45 },
  { durationMs: 320, opacity: 0.25 },
  { durationMs: 390, opacity: 0.12 },
];
export function GlowTrail(props: IndicatorProps) {
  return (
    <>
      {/* Drawn faintest first, so the bright one sits on top */}
      {TRAIL.slice()
        .reverse()
        .map((piece) => (
          <TrailPiece key={piece.durationMs} {...props} durationMs={piece.durationMs} opacity={piece.opacity} />
        ))}
    </>
  );
}

function TrailPiece(props: IndicatorProps & { durationMs: number; opacity: number }) {
  const { colors } = useTheme();
  const x = useSlide(centerOf(props.index, props.itemWidth) - 12, props.durationMs);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[styles.trail, { backgroundColor: colors.green, opacity: props.opacity }, style]} />;
}

// 8. frosted-glide: a light "glass" pill glides over a grey bar. Real blur
// needs another library (expo-blur), so this is the look without it: a
// see-through card-colored pill with a thin edge and a soft shadow.
export function FrostedGlide(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(props.index * props.itemWidth);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View style={[styles.layer, { width: props.itemWidth, height: props.height }, style]}>
      <View style={[styles.pill, styles.frosted, { backgroundColor: colors.card, borderColor: colors.border }]} />
    </Animated.View>
  );
}

// 9. lens-zoom: a thin ring (the "lens") slides to the open tab and the icon
// inside it grows a little (the zoom is in TabBar: `zoom` for this variant).
// When it lands, the ring tightens from 85% to full size.
const LENS = 46;
export function LensZoom(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(centerOf(props.index, props.itemWidth) - LENS / 2);
  const ring = useSharedValue(1);
  useOnTabChange(props.index, () => {
    ring.value = withSequence(
      withTiming(0.85, { duration: 90, easing: easeOut }),
      withTiming(1, { duration: QUICK_MS, easing: easeOut })
    );
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: ring.value }] }));
  return <Animated.View style={[styles.lens, { borderColor: colors.green }, style]} />;
}

// 10. liquid-stretch: a pill that stretches wide while it travels and
// lands with one small overshoot (like a drop of water sliding into place).
export function LiquidStretch(props: IndicatorProps) {
  const { colors } = useTheme();
  const x = useSlide(props.index * props.itemWidth, 300, easeOutPop);
  const stretch = useSharedValue(1);
  useOnTabChange(props.index, () => {
    stretch.value = withSequence(
      withTiming(1.45, { duration: 110, easing: easeOut }),
      withTiming(1, { duration: 200, easing: easeOutPop })
    );
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scaleX: stretch.value }] }));
  return (
    <Animated.View style={[styles.layer, { width: props.itemWidth, height: props.height }, style]}>
      <View style={[styles.drop, { backgroundColor: colors.greenBg }]} />
    </Animated.View>
  );
}

// 11. pop-ripple: no sliding. The soft green circle jumps to the tab you
// tapped and pops in (0.7 → a bit past full → full), while a ring spreads out
// from it and fades, like a drop hitting water. The most "tap-y" one.
const POP = 46;
export function PopRipple(props: IndicatorProps) {
  const { colors } = useTheme();
  const left = centerOf(props.index, props.itemWidth) - POP / 2;
  const grow = useSharedValue(1);
  const ripple = useSharedValue(1); // 0 = small and clear, 1 = spread out and gone
  useOnTabChange(props.index, () => {
    // withSequence: first jump to the start (0 ms), then animate from there
    grow.value = withSequence(withTiming(0.7, { duration: 0 }), withTiming(1, { duration: 280, easing: easeOutPop }));
    ripple.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 420, easing: easeOutStrong }));
  });
  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: grow.value }] }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - ripple.value),
    transform: [{ scale: 0.8 + 0.9 * ripple.value }],
  }));
  return (
    <>
      <Animated.View style={[styles.popRing, { left: left, borderColor: colors.green }, rippleStyle]} />
      <Animated.View style={[styles.popCircle, { left: left, backgroundColor: colors.greenBg }, circleStyle]} />
    </>
  );
}

const styles = StyleSheet.create({
  // A tab-sized box that slides; what's inside is centered in it
  layer: {
    position: "absolute",
    left: 0,
    top: 0,
    alignItems: "center",
  },
  pill: {
    position: "absolute",
    top: 6,
    bottom: 6,
    left: 7,
    right: 7,
    borderRadius: 999,
  },
  frosted: {
    opacity: 0.85,
    borderWidth: StyleSheet.hairlineWidth,
    ...cardShadow,
  },
  drop: {
    position: "absolute",
    top: 8,
    bottom: 8,
    left: "20%",
    right: "20%",
    borderRadius: 999,
  },
  bulge: {
    position: "absolute",
    left: 0,
    top: -18,
    width: BULGE,
    height: BULGE,
    borderRadius: BULGE / 2,
    ...cardShadow,
  },
  notch: {
    position: "absolute",
    left: 0,
    top: -24,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    borderWidth: 4,
  },
  worm: {
    position: "absolute",
    left: 0,
    bottom: 3,
    width: WORM,
    height: 4,
    borderRadius: 2,
  },
  dot: {
    position: "absolute",
    left: 0,
    bottom: 3,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
  light: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 6,
    right: 6,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  lamp: {
    width: 32,
    height: 4,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  trail: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 24,
    height: 4,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  lens: {
    position: "absolute",
    left: 0,
    top: 2,
    width: LENS,
    height: LENS,
    borderRadius: LENS / 2,
    borderWidth: 2.5,
  },
  popCircle: {
    position: "absolute",
    top: 2,
    width: POP,
    height: POP,
    borderRadius: POP / 2,
  },
  popRing: {
    position: "absolute",
    top: 2,
    width: POP,
    height: POP,
    borderRadius: POP / 2,
    borderWidth: 2,
  },
});
