import { useState } from "react";
import { LayoutChangeEvent } from "react-native";

// Sarry grows with her speech bubble: a long message makes the bubble tall,
// and a small Sarry next to a big bubble looked lost. She grows to about the
// bubble's height, from `base` up to 1.6 × base.
//
// She only ever GROWS (never shrinks back while the screen is open): growing
// makes the bubble narrower and taller, and shrinking again would make the
// layout jump back and forth.
//
// Use: const { size, onBubbleLayout } = useSarrySize(64);
//      <Mascot size={size} /> ... <View onLayout={onBubbleLayout}>bubble</View>
export function useSarrySize(base: number) {
  const [size, setSize] = useState(base);

  function onBubbleLayout(event: LayoutChangeEvent) {
    const height = event.nativeEvent.layout.height;
    const wanted = Math.round(Math.min(base * 1.6, Math.max(base, height)));
    // The "updater" form: React gives us the current size, so we compare
    // with the newest value even if several layouts come quickly
    setSize((current) => (wanted > current ? wanted : current));
  }

  return { size: size, onBubbleLayout: onBubbleLayout };
}
