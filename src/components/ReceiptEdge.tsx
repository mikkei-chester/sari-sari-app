import { useState } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/useTheme";

// A zig-zag paper tear edge for the bottom of a receipt card.
// Measures its own width and draws small triangles in the card's color,
// so the bottom of the receipt looks like real torn paper in light & dark mode.
type ReceiptEdgeProps = {
  height?: number; // how tall each tooth is (default 8)
  toothWidth?: number; // width of one tooth (default 14)
};

export default function ReceiptEdge(props: ReceiptEdgeProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const toothH = props.height ?? 8;
  const toothW = props.toothWidth ?? 14;

  // Build one SVG path: flat across the top, zig-zag along the bottom
  function buildPath(totalWidth: number): string {
    const count = Math.max(1, Math.round(totalWidth / toothW));
    const step = totalWidth / count;
    let d = `M0 0 H${totalWidth.toFixed(1)} V0`;
    for (let i = count; i >= 1; i--) {
      const right = i * step;
      const mid = right - step / 2;
      const left = right - step;
      d += ` L${mid.toFixed(1)} ${toothH} L${left.toFixed(1)} 0`;
    }
    return d + " Z";
  }

  return (
    <View
      style={{ height: toothH, width: "100%" }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (Math.abs(w - width) > 0.5) {
          setWidth(w);
        }
      }}
      accessibilityElementsHidden
    >
      {width > 0 ? (
        <Svg width={width} height={toothH}>
          <Path d={buildPath(width)} fill={colors.card} />
        </Svg>
      ) : null}
    </View>
  );
}
