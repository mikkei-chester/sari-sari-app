import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

// A check mark that DRAWS itself (about 0.3 s): the "it worked" moment on
// Save ("✓ Saved"). With the phone's "Remove animations" on, it's simply there.
//
// How: the check is one line (a Path). strokeDasharray = one dash as long as
// the whole line; strokeDashoffset pushes that dash out of sight. Sliding the
// offset from the full length to 0 "draws" the line from start to end.
const AnimatedPath = Animated.createAnimatedComponent(Path);

// The check's line length in the 24 × 24 box: about 4.9 + 9.6 ≈ 15
const CHECK_LENGTH = 15;

// ring: false = only the check, no circle around it (for a ✓ on a filled
// green badge, like the sold item's corner on the camera)
// still: true = simply there, no drawing (e.g. a row that was already ticked
// when the list opened)
// delayMs: wait this long before drawing (e.g. until a sheet has slid up)
type CheckDrawProps = { size: number; color: string; ring?: boolean; still?: boolean; delayMs?: number };

export default function CheckDraw(props: CheckDrawProps) {
  const reduceMotion = useReducedMotion() || props.still === true;
  const offset = useSharedValue(reduceMotion ? 0 : CHECK_LENGTH);

  useEffect(() => {
    const draw = withTiming(0, { duration: reduceMotion ? 0 : 300, easing: Easing.out(Easing.cubic) });
    offset.value = reduceMotion ? draw : withDelay(props.delayMs ?? 0, draw);
  }, []);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));

  return (
    <Svg width={props.size} height={props.size} viewBox="0 0 24 24">
      {props.ring === false ? null : (
        <Circle cx={12} cy={12} r={10.5} stroke={props.color} strokeWidth={1.8} fill="none" />
      )}
      <AnimatedPath
        d="M7 12.5 L10.5 16 L17 9"
        stroke={props.color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={CHECK_LENGTH}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}
