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
// EVERYTHING is drawn inside the bubble's own box (the tail, spikes and
// thought-dots too): a list on Android cuts off whatever pokes outside an
// item (removeClippedSubviews), which used to crop the bubble.
//   <SpeechBubble tail="left" kind="think">...</SpeechBubble>
export type BubbleKind = "talk" | "think" | "excited" | "worried" | "whisper";

type SpeechBubbleProps = {
  tail: "left" | "top";
  kind?: BubbleKind; // default "talk"
  color?: string; // the inside color (default: the card color)
  slim?: boolean; // less room above and below the words (Home's greeting)
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const EDGE = 8; // room inside the box on the plain sides (spikes reach ~6)
const TAIL = 16; // room on the tail's side (the tail reaches ~12)
const LINE = 1.5; // soft, warm outline that matches Sarry's rounded cards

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
// (x0, y0) = the body's top-left corner, w × h = its size
function bodyPath(kind: BubbleKind, x0: number, y0: number, w: number, h: number): string {
  const r = Math.min(18, h / 2);
  if (kind === "talk" || kind === "whisper") {
    return roundedRect(x0, y0, w, h, r);
  }
  if (kind === "think") {
    // A cloud: little arcs from point to point, each bulging outward
    const points = aroundRect(x0 + 3, y0 + 3, w - 6, h - 6, r, 16);
    let d = `M${points[0].x} ${points[0].y}`;
    for (let i = 1; i <= points.length; i++) {
      const p = points[i % points.length];
      d += ` A9 9 0 0 1 ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    return d + " Z";
  }
  // excited: every other point pushed out = spikes; worried: a gentle wave
  const step = kind === "excited" ? 9 : 4;
  const points = aroundRect(x0 + 2, y0 + 2, w - 4, h - 4, r, step);
  let d = "";
  points.forEach((p, i) => {
    const push = kind === "excited" ? (i % 2 === 0 ? 7 : 0) : Math.sin(i * 1.3) * 1.6;
    d += `${i === 0 ? "M" : "L"}${(p.x + p.nx * push).toFixed(1)} ${(p.y + p.ny * push).toFixed(1)} `;
  });
  return d + "Z";
}

// The tail: an OPEN path (two sides only). Its fill hides the body's outline
// where they meet, so bubble and tail look like one shape.
function tailPath(tail: "left" | "top", x0: number, y0: number, w: number): string {
  if (tail === "left") {
    return `M${x0 + 3} ${y0 + 30} L${x0 - 11} ${y0 + 12} L${x0 + 3} ${y0 + 18}`;
  }
  const mid = x0 + w / 2;
  return `M${mid - 8} ${y0 + 3} L${mid} ${y0 - 11} L${mid + 8} ${y0 + 3}`;
}

// Pick a warm outline color that matches the bubble's feeling
// (soft border for normal talk, golden for excited, amber for worried)
function outlineColor(kind: BubbleKind, colors: ReturnType<typeof useTheme>["colors"]): string {
  if (kind === "excited") {
    return colors.yellow;
  }
  if (kind === "worried") {
    return colors.orange;
  }
  return colors.border;
}

export default function SpeechBubble(props: SpeechBubbleProps) {
  const { colors, mode } = useTheme();
  const kind = props.kind ?? "talk";
  const fill = props.color ?? colors.card;
  const outline = outlineColor(kind, colors);
  const shadowOpacity = mode === "dark" ? 0.18 : 0.06;
  // The whole box's size, known after it's drawn once
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Where the body sits inside the box: TAIL room on the tail's side
  const x0 = props.tail === "left" ? TAIL : EDGE;
  const y0 = props.tail === "top" ? TAIL : EDGE;
  const bodyW = size.w - x0 - EDGE;
  const bodyH = size.h - y0 - EDGE;

  const dash = kind === "whisper" ? "6 5" : undefined;
  const mid = x0 + bodyW / 2;

  return (
    <View
      style={[{ paddingLeft: x0, paddingTop: y0, paddingRight: EDGE, paddingBottom: EDGE }, props.style]}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        const h = e.nativeEvent.layout.height;
        // Only when the size really changed (no endless redraw loop)
        if (Math.abs(w - size.w) > 0.5 || Math.abs(h - size.h) > 0.5) {
          setSize({ w: w, h: h });
        }
      }}
    >
      {/* The drawing lives in its own layer that covers the box (absoluteFill)
          and never counts toward the box's size: before, on the phone, it
          made the bubble grow taller on every redraw and pushed the words out */}
      {bodyW > 0 && bodyH > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={size.w} height={size.h}>
            {/* A soft shadow shaped just like the bubble, so it lifts off the cream page */}
            <Path d={bodyPath(kind, x0, y0 + 2, bodyW, bodyH)} fill={colors.black} fillOpacity={shadowOpacity} />
            <Path d={bodyPath(kind, x0, y0, bodyW, bodyH)} fill={fill} stroke={outline} strokeWidth={LINE} strokeLinejoin="round" strokeDasharray={dash} />
            {kind === "think" ? (
              // Thought-dots instead of a tail
              props.tail === "left" ? (
                <>
                  <Circle cx={x0 - 6} cy={y0 + 26} r={4} fill={fill} stroke={outline} strokeWidth={LINE} />
                  <Circle cx={x0 - 12} cy={y0 + 16} r={2.5} fill={fill} stroke={outline} strokeWidth={LINE} />
                </>
              ) : (
                <>
                  <Circle cx={mid} cy={y0 - 6} r={4} fill={fill} stroke={outline} strokeWidth={LINE} />
                  <Circle cx={mid + 7} cy={y0 - 12} r={2.5} fill={fill} stroke={outline} strokeWidth={LINE} />
                </>
              )
            ) : (
              <Path
                d={tailPath(props.tail, x0, y0, bodyW)}
                fill={fill}
                stroke={outline}
                strokeWidth={LINE}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={dash}
              />
            )}
          </Svg>
        </View>
      ) : null}
      {/* The words, with room inside the outline */}
      <View style={[styles.inside, props.slim ? styles.insideSlim : null]}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  inside: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  insideSlim: {
    paddingVertical: 6,
  },
});
