import { ReactNode, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { useTheme } from "@/useTheme";

// Sarry's speech bubble, comic style: its SHAPE says how she feels.
//   talk    = a normal rounded bubble with a tail
//   think   = a cloud with two little thought-dots (she's working it out)
//   excited = a spiky burst (goal reached!)
//   worried = a wobbly outline (overdue utang)
//   whisper = a dashed outline (a quiet hint)
// tail "left" = Sarry is on the left (the tail points at her face);
// tail "top"  = Sarry is above.
// The bubble measures itself (onLayout) and draws its outline around the
// words with react-native-svg, so it fits any text length and text size.
//   <SpeechBubble tail="left" kind="think">...</SpeechBubble>
export type BubbleKind = "talk" | "think" | "excited" | "worried" | "whisper";

type SpeechBubbleProps = {
  tail: "left" | "top";
  kind?: BubbleKind; // default "talk"
  color?: string; // the inside color (default: the card color)
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const M = 16; // room around the bubble for the tail and the spikes
const LINE = 1.8; // the outline: a little bold, like Sarry's drawing

// Walks around a rounded rectangle and gives back points on it, each with the
// direction pointing OUT of the shape (nx, ny). The wobbly, spiky and cloud
// shapes push these points outward by different amounts.
function aroundRect(x0: number, y0: number, w: number, h: number, r: number, step: number) {
  const points: { x: number; y: number; nx: number; ny: number }[] = [];
  const x1 = x0 + w;
  const y1 = y0 + h;
  function line(ax: number, ay: number, bx: number, by: number, nx: number, ny: number) {
    const length = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(length / step));
    for (let i = 0; i < n; i++) {
      points.push({ x: ax + ((bx - ax) * i) / n, y: ay + ((by - ay) * i) / n, nx: nx, ny: ny });
    }
  }
  function corner(cx: number, cy: number, from: number) {
    const n = Math.max(1, Math.round((Math.PI * r) / 2 / step));
    for (let i = 0; i < n; i++) {
      const a = from + (Math.PI / 2) * (i / n);
      points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) });
    }
  }
  line(x0 + r, y0, x1 - r, y0, 0, -1); // top
  corner(x1 - r, y0 + r, -Math.PI / 2); // top-right
  line(x1, y0 + r, x1, y1 - r, 1, 0); // right
  corner(x1 - r, y1 - r, 0); // bottom-right
  line(x1 - r, y1, x0 + r, y1, 0, 1); // bottom
  corner(x0 + r, y1 - r, Math.PI / 2); // bottom-left
  line(x0, y1 - r, x0, y0 + r, -1, 0); // left
  corner(x0 + r, y0 + r, Math.PI); // top-left
  return points;
}

function roundedRect(x0: number, y0: number, w: number, h: number, r: number): string {
  const x1 = x0 + w;
  const y1 = y0 + h;
  return (
    `M${x0 + r} ${y0} H${x1 - r} Q${x1} ${y0} ${x1} ${y0 + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1} ` +
    `H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} Z`
  );
}

// The outline of the bubble's body, for each feeling
function bodyPath(kind: BubbleKind, w: number, h: number): string {
  const r = Math.min(18, h / 2);
  if (kind === "talk" || kind === "whisper") {
    return roundedRect(M, M, w, h, r);
  }
  if (kind === "think") {
    // A cloud: little arcs from point to point, each bulging outward
    const points = aroundRect(M + 3, M + 3, w - 6, h - 6, r, 16);
    let d = `M${points[0].x} ${points[0].y}`;
    for (let i = 1; i <= points.length; i++) {
      const p = points[i % points.length];
      d += ` A9 9 0 0 1 ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    return d + " Z";
  }
  // excited: every other point pushed out = spikes; worried: a gentle wave
  const step = kind === "excited" ? 9 : 4;
  const points = aroundRect(M + 2, M + 2, w - 4, h - 4, r, step);
  let d = "";
  points.forEach((p, i) => {
    const push = kind === "excited" ? (i % 2 === 0 ? 7 : 0) : Math.sin(i * 1.3) * 1.6;
    d += `${i === 0 ? "M" : "L"}${(p.x + p.nx * push).toFixed(1)} ${(p.y + p.ny * push).toFixed(1)} `;
  });
  return d + "Z";
}

// The tail: an OPEN path (two sides only). Its fill hides the body's outline
// where they meet, so bubble and tail look like one shape.
function tailPath(tail: "left" | "top", w: number): string {
  if (tail === "left") {
    return `M${M + 3} ${M + 30} L${M - 11} ${M + 12} L${M + 3} ${M + 18}`;
  }
  const mid = M + w / 2;
  return `M${mid - 8} ${M + 3} L${mid} ${M - 11} L${mid + 8} ${M + 3}`;
}

export default function SpeechBubble(props: SpeechBubbleProps) {
  const { colors } = useTheme();
  const kind = props.kind ?? "talk";
  const fill = props.color ?? colors.card;
  const outline = colors.text;
  // The bubble's own size, known after it's drawn once
  const [size, setSize] = useState({ w: 0, h: 0 });

  const dash = kind === "whisper" ? "6 5" : undefined;
  const mid = M + size.w / 2;

  return (
    <View
      style={[styles.bubble, props.tail === "left" ? styles.roomLeft : styles.roomTop, props.style]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 ? (
        <Svg
          pointerEvents="none"
          width={size.w + M * 2}
          height={size.h + M * 2}
          style={styles.drawing}
        >
          <Path d={bodyPath(kind, size.w, size.h)} fill={fill} stroke={outline} strokeWidth={LINE} strokeLinejoin="round" strokeDasharray={dash} />
          {kind === "think" ? (
            // Thought-dots instead of a tail
            props.tail === "left" ? (
              <>
                <Circle cx={M - 8} cy={M + 26} r={4} fill={fill} stroke={outline} strokeWidth={LINE} />
                <Circle cx={M - 16} cy={M + 16} r={2.5} fill={fill} stroke={outline} strokeWidth={LINE} />
              </>
            ) : (
              <>
                <Circle cx={mid} cy={M - 6} r={4} fill={fill} stroke={outline} strokeWidth={LINE} />
                <Circle cx={mid + 7} cy={M - 13} r={2.5} fill={fill} stroke={outline} strokeWidth={LINE} />
              </>
            )
          ) : (
            <Path
              d={tailPath(props.tail, size.w)}
              fill={fill}
              stroke={outline}
              strokeWidth={LINE}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={dash}
            />
          )}
        </Svg>
      ) : null}
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  // The drawing sits under the words and reaches M past every edge
  drawing: {
    position: "absolute",
    left: -M,
    top: -M,
  },
  // Room for the tail, so it never touches Sarry
  roomLeft: {
    marginLeft: 12,
  },
  roomTop: {
    marginTop: 12,
  },
});
