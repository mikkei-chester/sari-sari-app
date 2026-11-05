import { useEffect, useRef } from "react";
import { StyleProp, TextStyle } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

// Text that ROLLS in (0.16 s) when it CHANGES: "8 left" → "7 left" on a
// product card right after a sale, so you see the sale happen on that item.
// The first time it shows (Home loading all its cards) nothing moves.
//
// value (optional): the number behind the text. Then it rolls the way the
// number moves, like an odometer: going DOWN the new text comes down from
// above (a sale: 8 → 7), going UP it comes up from below (an undo or a
// restock: 7 → 8). Without it, it always comes down.
type RollTextProps = {
  text: string;
  value?: number;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

export default function RollText(props: RollTextProps) {
  // The text and number from the last draw (null = the first draw)
  const before = useRef<string | null>(null);
  const beforeValue = useRef<number | undefined>(props.value);
  const changed = before.current !== null && before.current !== props.text;
  const wentUp = props.value !== undefined && beforeValue.current !== undefined && props.value > beforeValue.current;

  useEffect(() => {
    before.current = props.text;
    beforeValue.current = props.value;
  }, [props.text, props.value]);

  let entering = undefined;
  if (changed) {
    entering = wentUp ? FadeInUp.duration(160) : FadeInDown.duration(160);
  }

  return (
    // key = the text: new words = a new Text, so its entering animation plays
    <Animated.Text key={props.text} entering={entering} style={props.style} numberOfLines={props.numberOfLines}>
      {props.text}
    </Animated.Text>
  );
}
