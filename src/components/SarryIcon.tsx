import { useMemo } from "react";
import { SvgXml } from "react-native-svg";

import { CARTOON_ICONS, CartoonIconName, ICON_COLORS } from "@/icons/cartoonIcons";

// One of Sarry's cartoon icons (src/icons/cartoonIcons.ts).
//   <SarryIcon name="restock" size={28} />
//   <SarryIcon name="home" off />   ← greyed out (a tab that isn't chosen)
// SvgXml (react-native-svg) draws an SVG from text.
type SarryIconProps = {
  name: CartoonIconName;
  size?: number;
  off?: boolean;
};

export default function SarryIcon(props: SarryIconProps) {
  const mode = props.off ? "off" : "on";
  // useMemo: build the SVG text only when the icon or on/off changes,
  // not on every redraw
  const xml = useMemo(() => {
    let body: string = CARTOON_ICONS[props.name];
    const colors = ICON_COLORS[mode];
    // Swap each {X} token for its color, e.g. {G} → Sarry green
    for (const key of Object.keys(colors) as (keyof typeof colors)[]) {
      body = body.split(`{${key}}`).join(colors[key]);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`;
  }, [props.name, mode]);

  const size = props.size ?? 24;
  return <SvgXml xml={xml} width={size} height={size} />;
}
