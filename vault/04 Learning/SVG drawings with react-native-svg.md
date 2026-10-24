---
confidence: 1
---
# SVG drawings with react-native-svg

## In my own words
SVG is a drawing written as text: "a line from here to there, a circle here, fill it green". It stays sharp at ANY size, because the phone draws it fresh each time (a PNG is a fixed grid of dots). `react-native-svg` lets the app draw SVG.

## Smallest example
```tsx
import Svg, { Circle, Path } from "react-native-svg";
<Svg width={48} height={48} viewBox="0 0 24 24">
  <Circle cx={12} cy={12} r={6} fill="#F4C542" stroke="#1E3A2B" strokeWidth={1.6} />
  <Path d="M4 20 H20" stroke="#1E3A2B" strokeWidth={1.6} />
</Svg>
```
- `viewBox="0 0 24 24"` = I draw on a 24 × 24 grid; width/height scale it to any size.
- Path `d`: M = move to, L = line to, H/V = horizontal/vertical line, A = arc, Q = curve, Z = close.
- `SvgXml` draws an SVG from a text string (how `SarryIcon` works).

## Where I used it
- `src/components/SarryIcon.tsx` + `src/icons/cartoonIcons.ts`: Sarry's cartoon icons (`{G}` tokens swapped for colors, greys when "off").
- `src/components/SpeechBubble.tsx`: bubbles with feelings, drawn AROUND the words after measuring them (`onLayout`).

## Gotchas
- An OPEN path still gets filled (as if closed), but only its drawn sides get a stroke: the bubble tail uses this to hide the bubble's outline where they meet.
- Check new icons with `node --experimental-strip-types design/scripts/render-cartoon-icons.mjs` before using them.
