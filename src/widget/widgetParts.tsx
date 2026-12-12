"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import * as Linking from "expo-linking";
import type { ReactNode } from "react";
import {
  FlexWidget,
  HexColor,
  ImageWidget,
  OverlapWidget,
  SvgWidget,
  TextWidget,
  TextWidgetProps,
} from "react-native-android-widget";

import i18n from "@/i18n";
import { CARTOON_ICONS, CartoonIconName, ICON_COLORS } from "@/icons/cartoonIcons";
import { formatPeso, lightColors } from "@/theme";
import type { WidgetData } from "@/widget/widgetData";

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
  rightPiece?: ReactNode; // a small piece at the right end instead (the small Today widget's goal ring)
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
      {props.rightPiece !== undefined ? <FlexWidget style={{ marginLeft: 8 }}>{props.rightPiece}</FlexWidget> : null}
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
export const WEEK_STRIP_THIN = 14; // the thin strip: bars only, no letters
const BAR_MAX = 20;

// Android tells the widget its TALLEST possible size, but many home screens
// draw it shorter. Each "does it fit?" check leaves this much room spare, so
// a part shows only when it really fits (the 2026-11-18 bug: the week's
// letters squeezed onto the buttons, the bars squashed to dashes).
export const FIT_SPARE = 16;

export function WeekStrip(props: {
  week: { day: string; pesos: number }[];
  letters: string[]; // "S,M,T,W,T,F,S" split, Sunday first (like the streak page)
  colors: Colors;
  dark: boolean;
  thin?: boolean; // true = bars only, for a widget with little height
  onGreen?: boolean; // true = on the green goal card: light bars, white letters
}) {
  const colors = props.colors;
  const barMax = props.thin ? WEEK_STRIP_THIN : BAR_MAX;
  let biggest = 0;
  for (const day of props.week) {
    biggest = Math.max(biggest, day.pesos);
  }
  return (
    <FlexWidget
      style={{ flexDirection: "row", width: "match_parent", height: props.thin ? WEEK_STRIP_THIN : WEEK_STRIP_HEIGHT }}
    >
      {props.week.map((day, index) => {
        const isToday = index === props.week.length - 1;
        // No sales = a 4 dp stub, so the day still shows as "nothing".
        // On the dark card greyBg almost vanished (faint floating dashes,
        // 2026-12-13), so dark mode uses the muted text color.
        let barHeight = 4;
        if (day.pesos > 0 && biggest > 0) {
          barHeight = Math.max(6, Math.round((day.pesos / biggest) * barMax));
        }
        const stubColor = props.dark ? colors.textMuted : colors.greyBg;
        let barColor = day.pesos > 0 ? salesShade(2, props.dark).fill : stubColor;
        if (isToday && day.pesos > 0) {
          barColor = colors.green;
        }
        if (props.onGreen) {
          // Green bars would vanish on the green card: today white, other
          // sold days light green, no-sale stubs a deeper green
          if (day.pesos <= 0) {
            barColor = "#3d8f63";
          } else if (isToday) {
            barColor = "#ffffff";
          } else {
            barColor = "#8fd0ab";
          }
        }
        // "2026-11-13" → its weekday (0 = Sunday), read at local noon so the
        // time zone can never push it to the day before
        const weekday = new Date(day.day + "T12:00:00").getDay();
        return (
          <FlexWidget key={index} style={{ flex: 1, flexDirection: "column", alignItems: "center" }}>
            {/* The bar sits at the bottom of its box, so short bars line up */}
            <FlexWidget style={{ height: barMax, width: 12, justifyContent: "flex-end" }}>
              <FlexWidget style={{ height: barHeight, width: 12, backgroundColor: hex(barColor), borderRadius: 3 }} />
            </FlexWidget>
            {props.thin ? null : (
              <WText
                text={props.letters[weekday] ?? ""}
                style={{
                  fontSize: 11,
                  marginTop: 4,
                  color: hex(isToday ? colors.text : colors.textSoft),
                  fontWeight: isToday ? "700" : "400",
                }}
              />
            )}
          </FlexWidget>
        );
      })}
    </FlexWidget>
  );
}

// ─── The store's day: tints, Sarry's poses, the awning, the SARADO sign ──
// (vault: "Widgets - the store's day plus the awning", 2026-11-19)
// A widget can't move (Android draws a still picture), so the widgets come
// alive by CHANGING with the store's day instead.

// The store's moment. The first that matches wins (the same order as
// momentLine in SarryWidget.tsx):
//   closed   the store is marked closed (Home's "Closed" card) → SARADO sign
//   night    the day is closed (the drawer was counted)
//   goal     today's sales goal is reached
//   evening  5 PM or later
//   morning  nothing sold yet today
//   selling  a normal selling day
export type Moment = "closed" | "night" | "goal" | "evening" | "morning" | "selling";

export function widgetMoment(data: WidgetData): Moment {
  if (data.storeClosed) {
    return "closed";
  }
  if (data.closedToday) {
    return "night";
  }
  if (data.goal > 0 && data.sales >= data.goal) {
    return "goal";
  }
  if (data.afterCloseHour) {
    return "evening";
  }
  if (data.items === 0) {
    return "morning";
  }
  return "selling";
}

// Sarry's pose for each moment (the same pictures the app uses).
// Record<Moment, number> = "an object with one entry per Moment, each a
// number" (require() of a picture gives a number).
export const MOMENT_POSE: Record<Moment, number> = {
  morning: require("../../assets/mascot/sarry-hello.png"),
  selling: require("../../assets/mascot/sarry-busy.png"),
  goal: require("../../assets/mascot/sarry-celebrate.png"),
  evening: require("../../assets/mascot/sarry-pointing.png"),
  night: require("../../assets/mascot/sarry-sleeping.png"),
  closed: require("../../assets/mascot/sarry-sleeping.png"),
};

// The card's background for a moment: a soft tint in the top-left corner
// that fades into the card color. Every tint keeps the normal text colors
// readable (textSoft stays 4.5 : 1 or more). goalCard = the big Today
// widget's full green card (white words on it); without it, a reached goal
// gets a soft gold tint (the widgets with the gold awning).
export type Tint = { from: string; to: string };
export function momentTint(moment: Moment, colors: Colors, dark: boolean, goalCard: boolean): Tint {
  if (moment === "goal" && goalCard) {
    // Darker than the app's money card on purpose: small white words need 4.5 : 1
    return { from: "#1b7f4b", to: "#0f5c35" };
  }
  if (dark) {
    if (moment === "morning") {
      return { from: "#25513b", to: colors.card };
    }
    if (moment === "selling") {
      return { from: "#22412f", to: colors.card };
    }
    if (moment === "goal") {
      return { from: "#3d3320", to: colors.card };
    }
    if (moment === "evening") {
      return { from: "#4a3420", to: colors.card };
    }
    return { from: "#1f2633", to: colors.card }; // night / closed
  }
  if (moment === "morning") {
    return { from: "#c6e7d3", to: colors.card };
  }
  if (moment === "selling") {
    return { from: "#e8f5ee", to: colors.card };
  }
  if (moment === "goal") {
    return { from: "#fdf0cf", to: colors.card };
  }
  if (moment === "evening") {
    return { from: "#fde3c4", to: "#fffaf2" };
  }
  return { from: "#dfe3ea", to: "#f7f6f2" }; // night / closed
}

// The card every widget sits on, with a moment's tint instead of one flat color
export function tintedCardStyle(tint: Tint) {
  return {
    height: "match_parent" as const,
    width: "match_parent" as const,
    padding: CARD_PADDING,
    borderRadius: CARD_RADIUS,
    backgroundGradient: { from: hex(tint.from), to: hex(tint.to), orientation: "TL_BR" as const },
  };
}

// The words' colors on the big Today widget's green goal card.
// { ...colors, text: ... } = a copy of colors with these two changed.
export function onGreenColors(colors: Colors): Colors {
  return { ...colors, text: "#ffffff", textSoft: "#e8f5ee" };
}

// ─── The awning ───

// The striped sari-sari awning across a widget's top: a 13 dp band of
// stripes, then 7 dp of scallops hanging down
export const AWNING_HEIGHT = 20;
const AWNING_BAND = 13;

// The colored stripe for each moment (the other stripe is cream)
function awningColor(moment: Moment, dark: boolean): string {
  if (moment === "goal") {
    return dark ? "#f8c863" : "#f6b93b"; // gold
  }
  if (moment === "evening") {
    return dark ? "#f39243" : "#e8710a"; // sunset orange
  }
  if (moment === "night" || moment === "closed") {
    return dark ? "#77543a" : "#9b6a3c"; // wood
  }
  return dark ? "#2fa067" : "#1b7f4b"; // Sarry green
}

// The awning as SVG text, exactly `width` dp wide. The card's round corners
// don't trim what's drawn inside it, so the awning rounds its own top
// corners the same way (a clipPath = "only draw inside this shape").
export function awningSvg(moment: Moment, width: number, dark: boolean): string {
  const w = Math.max(40, Math.round(width));
  const h = AWNING_HEIGHT;
  const r = CARD_RADIUS;
  const color = awningColor(moment, dark);
  const cream = dark ? "#d9d2c0" : "#fffdf7";
  // About 24 dp per stripe, a whole number of them
  const count = Math.max(4, Math.round(w / 24));
  const stripe = w / count;
  let shapes = "";
  for (let i = 0; i < count; i++) {
    const x = (i * stripe).toFixed(2);
    const fill = i % 2 === 0 ? color : cream;
    // The stripe, then its scallop: from the stripe's bottom-right corner,
    // an arc back to its bottom-left corner that bulges down
    shapes += `<rect x="${x}" y="0" width="${(stripe + 0.5).toFixed(2)}" height="${AWNING_BAND}" fill="${fill}"/>`;
    shapes += `<path d="M${x} ${AWNING_BAND - 0.5} h${stripe.toFixed(2)} a${(stripe / 2).toFixed(2)} 7 0 0 1 -${stripe.toFixed(2)} 0 z" fill="${fill}"/>`;
  }
  // The card's shape with its rounded top corners
  const clip = `M0 ${r} A${r} ${r} 0 0 1 ${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h} H0 Z`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<defs><clipPath id="card"><path d="${clip}"/></clipPath></defs>` +
    `<g clip-path="url(#card)">${shapes}</g></svg>`
  );
}

// A card with the awning on top (when it fits) over a moment's tint.
// contentHeight = the height the content below needs (dp), to know if the
// awning fits. link = a screen to open (undefined = just open Sarry).
export function AwningCard(props: {
  moment: Moment;
  width: number;
  height: number;
  contentHeight: number;
  colors: Colors;
  dark: boolean;
  link?: string;
  bodyStyle: object; // how the content is laid out (row, column...)
  children: ReactNode;
}) {
  const tint = momentTint(props.moment, props.colors, props.dark, false);
  // With the awning, the content's top padding shrinks from 14 to 6, so the
  // awning really costs 20 - 8 = 12 dp (plus the usual spare)
  const fits = props.height >= props.contentHeight - CARD_PADDING + 6 + AWNING_HEIGHT + FIT_SPARE;
  const width = Math.max(40, Math.round(props.width));
  // The same tap on both versions below
  const clickAction = props.link !== undefined ? "OPEN_URI" : "OPEN_APP";
  const clickActionData = props.link !== undefined ? { uri: props.link } : undefined;

  if (!fits) {
    // Too short for the awning: the content alone, still on the tint
    return (
      <FlexWidget
        clickAction={clickAction}
        clickActionData={clickActionData}
        style={{ ...tintedCardStyle(tint), ...props.bodyStyle }}
      >
        {props.children}
      </FlexWidget>
    );
  }
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={clickActionData}
      style={{ ...tintedCardStyle(tint), padding: 0, flexDirection: "column" }}
    >
      <SvgWidget svg={awningSvg(props.moment, width, props.dark)} style={{ width: width, height: AWNING_HEIGHT }} />
      <FlexWidget
        style={{
          flex: 1,
          width: "match_parent",
          paddingHorizontal: CARD_PADDING,
          paddingTop: 6,
          paddingBottom: CARD_PADDING,
          ...props.bodyStyle,
        }}
      >
        {props.children}
      </FlexWidget>
    </FlexWidget>
  );
}

// ─── The SARADO sign (the store is marked closed) ───

// What the selling widgets show when the store is closed: a wooden card,
// Sarry asleep, a cardboard SARADO plate (like the app's Day closed sign),
// and how to open again. Tap = open Sarry.
//   size "big" = 4x2, "small" = 2x2, "line" = a one-line widget
// footer = something to show under the sign (the big Today widget's buttons)
export function SaradoCard(props: { size: "big" | "small" | "line"; colors: Colors; footer?: ReactNode }) {
  const colors = props.colors;
  const line = props.size === "line";
  let pose = 48;
  if (props.size === "big") {
    pose = 64;
  } else if (line) {
    pose = 40;
  }
  const plate = (
    <FlexWidget
      style={{
        paddingHorizontal: line ? 12 : 16,
        paddingVertical: 4,
        backgroundColor: hex(colors.cardboard),
        borderRadius: 8,
      }}
    >
      <WText
        text={i18n.t("widget.sarado")}
        style={{ fontSize: props.size === "big" ? 20 : 16, color: hex(colors.marker), fontWeight: "700" }}
        maxLines={1}
      />
    </FlexWidget>
  );
  // White on the wood: 4.6 : 1 at its lightest (the bottom)
  const sub = (
    <WText
      text={i18n.t("widget.storeClosedSub")}
      style={{ fontSize: 12, color: hex(colors.white) }}
      maxLines={line ? 1 : 2}
      truncate="END"
    />
  );
  const wood = { from: hex(colors.woodDark), to: hex(colors.wood), orientation: "TOP_BOTTOM" as const };

  // With buttons under it (the big Today widget, Mikkei 2026-11-19: "put
  // the scan and utang buttons on the sarado sign"): Sarry, the plate and
  // the words in one short row, the buttons at the bottom
  if (props.footer !== undefined) {
    return (
      <FlexWidget
        clickAction="OPEN_APP"
        style={{
          height: "match_parent",
          width: "match_parent",
          padding: CARD_PADDING,
          borderRadius: CARD_RADIUS,
          backgroundGradient: wood,
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <FlexWidget style={{ flex: 1, flexDirection: "row", alignItems: "center", width: "match_parent", flexGap: 12 }}>
          <ImageWidget image={MOMENT_POSE.closed} imageWidth={56} imageHeight={56} />
          <FlexWidget style={{ flex: 1, flexDirection: "column", flexGap: 4 }}>
            {plate}
            {sub}
          </FlexWidget>
        </FlexWidget>
        {props.footer}
      </FlexWidget>
    );
  }

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        padding: CARD_PADDING,
        borderRadius: CARD_RADIUS,
        backgroundGradient: wood,
        flexDirection: line ? "row" : "column",
        justifyContent: "center",
        alignItems: "center",
        flexGap: line ? 12 : 6,
      }}
    >
      <ImageWidget image={MOMENT_POSE.closed} imageWidth={pose} imageHeight={pose} />
      {line ? (
        <FlexWidget style={{ flex: 1, flexDirection: "column", flexGap: 4 }}>
          {plate}
          {sub}
        </FlexWidget>
      ) : (
        plate
      )}
      {line ? null : sub}
    </FlexWidget>
  );
}

// ─── The goal ring (2026-11-19, Mikkei picked "the current look + the ring") ──

// How far today's sales are toward the daily goal, 0 to 1 (1 = reached).
// 0 when no goal is set (the widgets then show no ring at all).
export function goalShare(data: WidgetData): number {
  if (data.goal <= 0) {
    return 0;
  }
  return Math.min(1, data.sales / data.goal);
}

// The ring's color follows the store's moment: green while selling, gold
// at the goal, orange after 5 PM, slate once the day is closed
export function ringColor(moment: Moment, dark: boolean): string {
  if (moment === "goal") {
    return "#f6b93b";
  }
  if (moment === "evening") {
    return dark ? "#f39243" : "#e8710a";
  }
  if (moment === "night" || moment === "closed") {
    return dark ? "#8d9bc4" : "#5b6b9a";
  }
  return dark ? "#2fa067" : "#1b7f4b";
}

// The ring as SVG text: a faint full circle (the track), then the filled
// part from the top, clockwise. stroke-dasharray = "draw this much of the
// line, then a gap": the drawn part is share × the circle's length.
export function ringSvg(share: number, size: number, stroke: number, color: string, track: string, trackOpacity: number): string {
  const r = (size - stroke) / 2;
  const center = size / 2;
  const length = 2 * Math.PI * r;
  const drawn = Math.max(0, Math.min(1, share)) * length;
  let filled = "";
  if (drawn > 0) {
    filled =
      `<circle cx="${center}" cy="${center}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" ` +
      `stroke-linecap="round" stroke-dasharray="${drawn.toFixed(2)} ${length.toFixed(2)}" transform="rotate(-90 ${center} ${center})"/>`;
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<circle cx="${center}" cy="${center}" r="${r}" fill="none" stroke="${track}" stroke-opacity="${trackOpacity}" stroke-width="${stroke}"/>` +
    filled +
    `</svg>`
  );
}

// The ring with a picture in its middle (Sarry's pose on the big Today
// widget). OverlapWidget = pieces stacked on top of each other: the ring
// first, then a box of the same size that centers the picture.
// onGreen = on the green goal card (a white track, so it shows on green).
export function GoalRing(props: {
  share: number;
  size: number;
  stroke: number;
  color: string;
  dark: boolean;
  onGreen: boolean;
  image?: number; // require() of a picture; none = an empty ring
  imageSize?: number;
}) {
  let track = props.dark ? "#ffffff" : "#1b7f4b";
  let opacity = 0.14; // a faint track in both themes
  if (props.onGreen) {
    track = "#ffffff";
    opacity = 0.28;
  }
  const svg = ringSvg(props.share, props.size, props.stroke, props.color, track, opacity);
  return (
    <OverlapWidget style={{ width: props.size, height: props.size }}>
      <SvgWidget svg={svg} style={{ width: props.size, height: props.size }} />
      {props.image !== undefined ? (
        <FlexWidget style={{ width: props.size, height: props.size, justifyContent: "center", alignItems: "center" }}>
          <ImageWidget image={props.image} imageWidth={props.imageSize ?? 40} imageHeight={props.imageSize ?? 40} />
        </FlexWidget>
      ) : null}
    </OverlapWidget>
  );
}
