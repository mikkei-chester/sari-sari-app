"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import * as Linking from "expo-linking";
import { FlexWidget, HexColor, ImageWidget, SvgWidget, TextWidget } from "react-native-android-widget";

import { CARTOON_ICONS, CartoonIconName, ICON_COLORS } from "@/icons/cartoonIcons";
import { formatPeso, lightColors } from "@/theme";

// Small pieces every Sarry widget uses (SarryWidget.tsx, MoreWidgets.tsx).

// The theme's colors (light or dark set)
export type Colors = typeof lightColors;

// The theme's colors are plain text; the library wants the "#..." type.
// `as HexColor` tells TypeScript "trust me, this text starts with #".
export function hex(color: string): HexColor {
  return color as HexColor;
}

// Money on a widget: whole pesos drop the ".00" (₱400, but ₱400.50 stays),
// because the widget is small and read at a glance. The app's own
// formatPeso is untouched. hide = Home's Hide money is on.
export function widgetMoney(value: number, hide: boolean): string {
  if (hide) {
    return "₱•••";
  }
  const text = formatPeso(value); // "₱400.00"
  if (text.endsWith(".00")) {
    return text.slice(0, -3); // cut the last 3 letters: "₱400"
  }
  return text;
}

// The "low stock" color: amber, so it stands out from the quiet grey text
// without shouting red. The theme has no amber for TEXT (its orange is about
// 3 : 1 on white, too faint to read), so the widget keeps one of its own for
// light mode (5.9 : 1 on white); dark mode uses the theme's yellow (9 : 1).
export function lowStockColor(colors: Colors, dark: boolean): string {
  return dark ? colors.yellow : "#9a5200";
}

// A link that opens one screen of THIS app. createURL uses this build's own
// link name: "sarisariapp://sell" in Sarry, "sarisariapp-dev://sell" in
// Sarry Dev (app.config.js), so a button never opens the other app.
export const LINKS = {
  sell: Linking.createURL("sell"),
  customers: Linking.createURL("customers"),
  lowStock: Linking.createURL("low-stock"),
  today: Linking.createURL("today"),
  closeDay: Linking.createURL("today", { queryParams: { close: "1" } }), // opens the Close form at once
};
export function customerLink(id: number): string {
  return Linking.createURL(`customer/${id}`);
}

// Sarry's face (next to a widget's title)
export const SARRY_FACE = require("../../assets/mascot/sarry-head.png");
const FACE_SIZE = 24; // 20 was too small to read on the phone

// The title row of the Today widgets: Sarry's face, the title, and (if
// given) a small text pushed to the right, e.g. "Updated 6:05 PM".
export function TitleRow(props: { title: string; right?: string; colors: Colors }) {
  const colors = props.colors;
  return (
    <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent" }}>
      <ImageWidget image={SARRY_FACE} imageWidth={FACE_SIZE} imageHeight={FACE_SIZE} />
      <TextWidget text={props.title} style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600", marginLeft: 8 }} />
      {/* An empty box that takes the leftover space pushes the right text to the edge */}
      <FlexWidget style={{ flex: 1 }} />
      {props.right !== undefined ? (
        <TextWidget text={props.right} style={{ fontSize: 11, color: hex(colors.textSoft) }} maxLines={1} />
      ) : null}
    </FlexWidget>
  );
}

// A cartoon icon as SVG text, the same drawing SarryIcon uses in the app.
// dark = the dark-mode colors (for an icon on a dark tile, not a white disc).
export function cartoonSvg(name: CartoonIconName, dark: boolean): string {
  let body: string = CARTOON_ICONS[name];
  const iconColors = dark ? ICON_COLORS.onDark : ICON_COLORS.on;
  // Swap each {X} token for its color, e.g. {G} → Sarry green
  for (const key of Object.keys(iconColors) as (keyof typeof iconColors)[]) {
    body = body.split(`{${key}}`).join(iconColors[key]);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`;
}

// A cartoon icon on a round disc (white on filled buttons, a soft tint on cards)
export function IconDisc(props: { icon: CartoonIconName; size: number; background: string; dark: boolean }) {
  const iconSize = Math.round(props.size * 0.7);
  return (
    <FlexWidget
      style={{
        width: props.size,
        height: props.size,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: hex(props.background),
        borderRadius: props.size / 2,
      }}
    >
      <SvgWidget svg={cartoonSvg(props.icon, props.dark)} style={{ width: iconSize, height: iconSize }} />
    </FlexWidget>
  );
}
