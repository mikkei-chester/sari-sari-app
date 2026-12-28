import Svg, { Path, Rect, Text as SvgText } from "react-native-svg";

import { ICON_COLORS } from "@/icons/cartoonIcons";
import { fonts } from "@/theme";

// A little sari-sari store with its sign (Settings → Sarado muna).
//   open   = the shelves show, a green OPEN sign
//   closed = the shutter is down, a red SARADO sign
// Drawn with the cartoon icons' colors, the same in light and dark: it's a
// picture, not a button. The words beside it say the same thing.
const INK = ICON_COLORS.on;

// The things on the shelves: left, top, width, height, color
const ITEMS: [number, number, number, number, string][] = [
  [24, 46, 10, 16, INK.R],
  [36, 49, 10, 13, INK.Y],
  [104, 46, 10, 16, INK.G],
  [116, 50, 10, 12, INK.B],
  [28, 72, 14, 10, INK.O],
  [108, 71, 14, 11, INK.GS],
];

export default function StorePicture({ closed, sign, width }: { closed: boolean; sign: string; width: number }) {
  return (
    <Svg width={width} height={(width * 104) / 150} viewBox="0 0 150 104">
      {/* The wall and the counter */}
      <Rect x={12} y={30} width={126} height={68} rx={6} fill={INK.S} />
      <Rect x={12} y={84} width={126} height={14} rx={4} fill={INK.GD} />
      {closed ? (
        <>
          {/* The shutter: a grey sheet with lines */}
          <Rect x={18} y={30} width={114} height={54} fill={INK.SD} />
          {[44, 51, 58, 65, 72, 79].map((y) => (
            <Rect key={y} x={18} y={y} width={114} height={1.6} fill={INK.S} />
          ))}
        </>
      ) : (
        <>
          <Rect x={18} y={62} width={114} height={3} fill={INK.YD} />
          {ITEMS.map(([x, y, w, h, color]) => (
            <Rect key={x} x={x} y={y} width={w} height={h} rx={2} fill={color} />
          ))}
        </>
      )}
      {/* The striped awning */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Path key={i} d={`M${6 + i * 23} 10h23v22a11.5 9 0 0 1-23 0z`} fill={i % 2 === 0 ? INK.G : INK.GS} />
      ))}
      <Rect x={4} y={6} width={142} height={8} rx={4} fill={INK.GD} />
      {/* The sign on its string */}
      <Path d="M62 44L75 52L88 44" stroke={INK.OD} strokeWidth={1.5} fill="none" />
      <Rect x={47} y={51} width={56} height={20} rx={4} fill={closed ? INK.R : INK.G} />
      <SvgText x={75} y={65} fontFamily={fonts.title} fontSize={11} fill={INK.W} textAnchor="middle">
        {sign}
      </SvgText>
    </Svg>
  );
}
