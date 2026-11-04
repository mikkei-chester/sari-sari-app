import { useEffect, useRef } from "react";
import { StyleProp, TextStyle } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

// Text that ROLLS in (the new words come down into place, 0.16 s) when it
// CHANGES: "8 left" → "7 left" on a product card right after a sale, so you
// see the sale happen on that item. The first time it shows (Home loading
// all its cards) nothing moves.
export default function RollText(props: { text: string; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  // The text from the last draw (null = the first draw)
  const before = useRef<string | null>(null);
  const changed = before.current !== null && before.current !== props.text;

  useEffect(() => {
    before.current = props.text;
  }, [props.text]);

  return (
    // key = the text: new words = a new Text, so its entering animation plays
    <Animated.Text
      key={props.text}
      entering={changed ? FadeInDown.duration(160) : undefined}
      style={props.style}
      numberOfLines={props.numberOfLines}
    >
      {props.text}
    </Animated.Text>
  );
}
