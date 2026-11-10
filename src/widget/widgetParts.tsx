"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import * as Linking from "expo-linking";
import { FlexWidget, HexColor, SvgWidget } from "react-native-android-widget";

import { CARTOON_ICONS, CartoonIconName, ICON_COLORS } from "@/icons/cartoonIcons";
import { lightColors } from "@/theme";

// Small pieces every Sarry widget uses (SarryWidget.tsx, MoreWidgets.tsx).

// The theme's colors (light or dark set)
export type Colors = typeof lightColors;

// The theme's colors are plain text; the library wants the "#..." type.
// `as HexColor` tells TypeScript "trust me, this text starts with #".
export function hex(color: string): HexColor {
  return color as HexColor;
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
