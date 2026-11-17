"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import * as Linking from "expo-linking";
import { FlexWidget, HexColor, ImageWidget, SvgWidget, TextWidget, TextWidgetProps } from "react-native-android-widget";

import { CARTOON_ICONS, CartoonIconName, ICON_COLORS } from "@/icons/cartoonIcons";
import { formatPeso, lightColors } from "@/theme";

// Small pieces every Sarry widget uses (SarryWidget.tsx, MoreWidgets.tsx).

// Text on a widget in Sarry's fonts (like the app: Inter for text, Plus
// Jakarta Sans for labels, buttons and money). A custom font has one FILE per
// weight, so the weight picks the file. The files are copied into the build
// by the widget plugin's "fonts" list in app.json (only after a new build;
// an older build doesn't have them and quietly shows the phone's font).
//   400 → Inter_400Regular   600 → PlusJakartaSans_600SemiBold   700 → PlusJakartaSans_700Bold
// TextWidgetProps = everything TextWidget accepts, so WText takes the same props.
export function WText(props: TextWidgetProps) {
  const weight = props.style?.fontWeight ?? "400";
  let family = "Inter_400Regular";
  if (weight === "600" || weight === "500") {
    family = "PlusJakartaSans_600SemiBold";
  } else if (weight === "700" || weight === "bold") {
    family = "PlusJakartaSans_700Bold";
  }
  return <TextWidget {...props} style={{ ...props.style, fontFamily: family }} />;
}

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
  streak: Linking.createURL("streak"), // the streak page
  closeDay: Linking.createURL("today", { queryParams: { close: "1" } }), // opens the Close form at once
};
export function customerLink(id: number): string {
  return Linking.createURL(`customer/${id}`);
}
export function productLink(id: number): string {
  return Linking.createURL(`product/${id}`);
}

// The same sizes on every widget, so they look like one set on the home screen
export const CARD_RADIUS = 24;
export const CARD_PADDING = 14;
export const BUTTON_RADIUS = 14;
export const HEADER_HEIGHT = 24; // the header row (its icon is 24 dp)

// The card every widget sits on (not Quick scan: that one IS the button)
export function cardStyle(colors: Colors) {
  return {
    height: "match_parent" as const,
    width: "match_parent" as const,
    padding: CARD_PADDING,
    backgroundColor: hex(colors.card),
    borderRadius: CARD_RADIUS,
  };
}

// Colored words that must stay readable: in light mode the color itself
// (green and purple are 5 : 1 or more on white), in dark mode the normal
// text color, because green / purple on the dark card are under 4.5 : 1.
// The icon next to the words still carries the color.
export function accentText(color: string, colors: Colors, dark: boolean): string {
  return dark ? colors.text : color;
}

// Sarry's face (next to the Today widgets' title)
export const SARRY_FACE = require("../../assets/mascot/sarry-head.png");

// The ONE header every widget uses: a 24 dp picture (Sarry's face, or a
// cartoon icon on its soft tint), a small label, and (if given) a small
// text pushed to the right, e.g. "Updated 6:05 PM".
// icon "face" = Sarry's face; any other name = that cartoon icon.
export function WidgetHeader(props: {
  icon: CartoonIconName | "face";
  tint?: string; // the disc behind a cartoon icon (e.g. colors.yellowBg)
  label: string;
  right?: string;
  colors: Colors;
  dark: boolean;
}) {
  const colors = props.colors;
  return (
    <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: HEADER_HEIGHT }}>
      {props.icon === "face" ? (
        <ImageWidget image={SARRY_FACE} imageWidth={HEADER_HEIGHT} imageHeight={HEADER_HEIGHT} />
      ) : (
        <IconDisc icon={props.icon} size={HEADER_HEIGHT} background={props.tint ?? colors.greyBg} dark={props.dark} />
      )}
      {/* The label box takes the leftover space, which also pushes the right text to the edge */}
      <FlexWidget style={{ flex: 1, marginLeft: 8 }}>
        <WText
          text={props.label}
          style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }}
          maxLines={1}
          truncate="END"
        />
      </FlexWidget>
      {props.right !== undefined ? (
        <WText text={props.right} style={{ fontSize: 11, color: hex(colors.textSoft), marginLeft: 8 }} maxLines={1} />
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

// ─── Sales shades (the week strip and the streak calendar) ──────────────

// A day's sales as a shade of green: 1 = a small day, 2 = a middle day,
// 3 = one of the month's / week's biggest. Each shade comes with a text color
// that reads on it (4.5 : 1 or more), so a day number on a dark green stays
// readable. Light mode gets darker with more sales; dark mode brighter.
export type Shade = { fill: string; text: string };
export function salesShade(level: 1 | 2 | 3, dark: boolean): Shade {
  if (dark) {
    if (level === 1) {
      return { fill: "#1d3a2b", text: "#c3ccc7" };
    }
    if (level === 2) {
      return { fill: "#2d7a52", text: "#ffffff" };
    }
    return { fill: "#4cc285", text: "#0b1a12" };
  }
  if (level === 1) {
    return { fill: "#d5eedf", text: "#145a37" };
  }
  if (level === 2) {
    return { fill: "#8fd0ab", text: "#0f3d24" };
  }
  return { fill: "#1b7f4b", text: "#ffffff" };
}

// Which shade a day gets, compared with the biggest day around it
export function shadeLevel(pesos: number, biggest: number): 1 | 2 | 3 {
  if (biggest <= 0 || pesos < biggest / 3) {
    return 1;
  }
  if (pesos < (biggest * 2) / 3) {
    return 2;
  }
  return 3;
}

// The week strip: the last 7 days as bars (taller = more sales) with the
// day's letter under each, today at the right end in full green.
// Fills the Today widgets' middle with something worth reading.
export const WEEK_STRIP_HEIGHT = 38; // bars 20 + gap 4 + letters 14
const BAR_MAX = 20;

export function WeekStrip(props: {
  week: { day: string; pesos: number }[];
  letters: string[]; // "S,M,T,W,T,F,S" split, Sunday first (like the streak page)
  colors: Colors;
  dark: boolean;
}) {
  const colors = props.colors;
  let biggest = 0;
  for (const day of props.week) {
    biggest = Math.max(biggest, day.pesos);
  }
  return (
    <FlexWidget style={{ flexDirection: "row", width: "match_parent", height: WEEK_STRIP_HEIGHT }}>
      {props.week.map((day, index) => {
        const isToday = index === props.week.length - 1;
        // No sales = a 3 dp stub, so the day still shows as "nothing"
        let barHeight = 3;
        if (day.pesos > 0 && biggest > 0) {
          barHeight = Math.max(5, Math.round((day.pesos / biggest) * BAR_MAX));
        }
        let barColor = day.pesos > 0 ? salesShade(2, props.dark).fill : colors.greyBg;
        if (isToday && day.pesos > 0) {
          barColor = colors.green;
        }
        // "2026-11-13" → its weekday (0 = Sunday), read at local noon so the
        // time zone can never push it to the day before
        const weekday = new Date(day.day + "T12:00:00").getDay();
        return (
          <FlexWidget key={index} style={{ flex: 1, flexDirection: "column", alignItems: "center" }}>
            {/* The bar sits at the bottom of a 20 dp box, so short bars line up */}
            <FlexWidget style={{ height: BAR_MAX, width: 12, justifyContent: "flex-end" }}>
              <FlexWidget style={{ height: barHeight, width: 12, backgroundColor: hex(barColor), borderRadius: 3 }} />
            </FlexWidget>
            <WText
              text={props.letters[weekday] ?? ""}
              style={{
                fontSize: 11,
                marginTop: 4,
                color: hex(isToday ? colors.text : colors.textSoft),
                fontWeight: isToday ? "700" : "400",
              }}
            />
          </FlexWidget>
        );
      })}
    </FlexWidget>
  );
}
