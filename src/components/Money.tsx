import { useEffect, useRef, useState } from "react";
import { StyleProp, Text, TextStyle } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { fonts, formatPeso } from "@/theme";
import { useTheme } from "@/useTheme";

// A peso amount in bold (Design Brief: money is bold and easy to see).
// With `countUp`, the number rolls up to its value when it shows or changes
// (₱0 → ₱1,250.00 in half a second), so a new sale "feels" counted.
//   <Money value={1250} size={32} countUp />
type MoneyProps = {
  value: number;
  size?: number; // font size before the text-size setting (default 17)
  color?: string; // default: the normal text color
  countUp?: boolean;
  // With countUp: start counting from this amount instead of ₱0 (e.g. a
  // balance counting DOWN from what they owed to what's left)
  from?: number;
  delayMs?: number; // with countUp: wait this long first (e.g. until a sheet has slid up)
  // With countUp: a name for this amount (e.g. "customer-12"). The next time
  // a screen with the same name opens, it counts from the amount shown last
  // time instead of from ₱0, and stays still if nothing changed.
  rememberAs?: string;
  hidden?: boolean; // show "₱ ••••" instead (the 👁 hide-money setting)
  smallCents?: boolean; // ".50" smaller and lighter, like "₱1,250.50" in the Stitch design
  fit?: boolean; // one line only: a long amount gets smaller instead of breaking in two
  style?: StyleProp<TextStyle>;
};

const DURATION_MS = 300;

// The last amount each named Money showed (only while the app is open).
// Map = name → amount; `.get(name)` is undefined for a name never shown.
const lastAmounts = new Map<string, number>();

export default function Money(props: MoneyProps) {
  const { colors, font } = useTheme();
  // The phone's "Remove animations" / reduce motion setting (true = on).
  // Our count-up is a hand-made animation, so Reanimated can't skip it for
  // us: with the setting on, the amount simply shows at once.
  const reduceMotion = useReducedMotion();
  const countUp = props.countUp === true && !reduceMotion;

  // The number on screen right now (it moves toward props.value)
  // Where to count from: `from` if given, else the amount this name showed
  // last time, else ₱0 (?? = "if this is null/undefined, use the next one")
  const remembered = props.rememberAs !== undefined ? lastAmounts.get(props.rememberAs) : undefined;
  const start = props.from ?? remembered ?? 0;
  const [shown, setShown] = useState(countUp ? start : props.value);
  // useRef keeps the last shown number between redraws without causing one
  const shownRef = useRef(countUp ? start : props.value);

  useEffect(() => {
    // Keep the amount we're heading to, for the next time this name shows
    if (props.rememberAs !== undefined) {
      lastAmounts.set(props.rememberAs, props.value);
    }
    if (!countUp) {
      shownRef.current = props.value;
      setShown(props.value);
      return;
    }

    const from = shownRef.current;
    const to = props.value;
    const startTime = Date.now() + (props.delayMs ?? 0);
    let frame = 0;

    // requestAnimationFrame(step) = "run step() right before the next screen
    // refresh" (about 60 times a second). Each step moves the number a bit.
    function step() {
      // 0 → 1 (stays 0 during the delay: Date.now() is still before startTime)
      const progress = Math.max(0, Math.min(1, (Date.now() - startTime) / DURATION_MS));
      const eased = 1 - (1 - progress) * (1 - progress); // fast first, gentle at the end
      const now = from + (to - from) * eased;
      shownRef.current = now;
      setShown(now);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    }
    frame = requestAnimationFrame(step);

    // Cleanup: if the value changes again mid-way, stop this animation
    return () => cancelAnimationFrame(frame);
  }, [props.value, countUp]);

  return (
    <Text
      style={[
        { fontSize: font(props.size ?? 17), fontFamily: fonts.money, color: props.color ?? colors.text },
        // Equal-width digits: the count-up doesn't wiggle, and amounts line up
        { fontVariant: ["tabular-nums"] },
        props.style,
      ]}
      numberOfLines={props.fit ? 1 : undefined}
      adjustsFontSizeToFit={props.fit}
      // A screen reader reads the real amount, not the rolling one
      accessibilityLabel={props.hidden ? "Amount hidden" : formatPeso(props.value)}
    >
      {props.hidden ? "₱ ••••" : null}
      {!props.hidden && !props.smallCents ? formatPeso(shown) : null}
      {!props.hidden && props.smallCents ? (
        <>
          {/* "₱1,250.50" → "₱1,250" + a smaller ".50" (a Text inside a Text) */}
          {formatPeso(shown).slice(0, -3)}
          <Text style={{ fontSize: font((props.size ?? 17) * 0.62), opacity: 0.75 }}>
            {formatPeso(shown).slice(-3)}
          </Text>
        </>
      ) : null}
    </Text>
  );
}
