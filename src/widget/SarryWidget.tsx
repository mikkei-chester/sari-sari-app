"use no memo";
// "use no memo" must stay the FIRST line: it turns the React Compiler off
// for this file. The widget library calls the widget as a plain function
// (not inside React), and compiled code crashes there: a blank widget.

import * as Linking from "expo-linking";
import {
  FlexWidget,
  HexColor,
  ImageWidget,
  SvgWidget,
  TextWidget,
  WidgetRepresentation,
} from "react-native-android-widget";

import i18n from "@/i18n";
import { CARTOON_ICONS, CartoonIconName, ICON_COLORS } from "@/icons/cartoonIcons";
import { darkColors, formatPeso, lightColors } from "@/theme";
import { WidgetData } from "@/widget/widgetData";

// Sarry's home screen widget: today's sales, items sold, low stock, and two
// buttons (Scan to sell, Utang). Tapping anywhere else opens Sarry.
//
// A widget isn't a normal screen: Android draws it inside the home screen
// app, so only this library's own pieces work here (FlexWidget = a View,
// TextWidget = a Text, SvgWidget / ImageWidget = pictures), colors must be
// "#..." text, and no Sarry components. Only load this file where the
// widget's native part exists (src/widget/widget.ts and index.ts check that first).

// The theme's colors are plain text; the library wants the "#..." type.
// `as HexColor` tells TypeScript "trust me, this text starts with #".
type Colors = typeof lightColors;
function hex(color: string): HexColor {
  return color as HexColor;
}

// Links that open one screen of THIS app. createURL uses this build's own
// link name: "sarisariapp://sell" in Sarry, "sarisariapp-dev://sell" in
// Sarry Dev (app.config.js), so a button never opens the other app.
const SELL_LINK = Linking.createURL("sell");
const UTANG_LINK = Linking.createURL("customers");

// Sarry's face next to the title
const SARRY_FACE = require("../../assets/mascot/sarry-head.png");

// A cartoon icon as SVG text, the same drawing SarryIcon uses in the app.
// It always sits on a white disc, so it always uses the light ("on") colors.
function cartoonSvg(name: CartoonIconName): string {
  let body: string = CARTOON_ICONS[name];
  const iconColors = ICON_COLORS.on;
  // Swap each {X} token for its color, e.g. {G} → Sarry green
  for (const key of Object.keys(iconColors) as (keyof typeof iconColors)[]) {
    body = body.split(`{${key}}`).join(iconColors[key]);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`;
}

// One button: a cartoon icon on a white disc, then its words
function WidgetButton(props: {
  icon: CartoonIconName;
  label: string;
  link: string;
  background: string;
  textColor: string;
}) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: props.link }}
      style={{
        flex: 1,
        height: 48, // our smallest tap size
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        flexGap: 8,
        backgroundColor: hex(props.background),
        borderRadius: 12,
      }}
    >
      <FlexWidget
        style={{
          width: 28,
          height: 28,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: hex("#ffffff"),
          borderRadius: 14,
        }}
      >
        <SvgWidget svg={cartoonSvg(props.icon)} style={{ width: 20, height: 20 }} />
      </FlexWidget>
      <TextWidget text={props.label} style={{ fontSize: 14, color: hex(props.textColor), fontWeight: "700" }} />
    </FlexWidget>
  );
}

function Widget(props: { data: WidgetData | null; colors: Colors; dark: boolean }) {
  const colors = props.colors;
  const data = props.data;
  const t = i18n.t.bind(i18n);

  // No data (the app was never opened, or the database couldn't be read)
  if (data === null) {
    return (
      <FlexWidget
        clickAction="OPEN_APP"
        style={{
          height: "match_parent",
          width: "match_parent",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: hex(colors.card),
          borderRadius: 22,
        }}
      >
        <TextWidget text={t("widget.open")} style={{ fontSize: 16, color: hex(colors.green), fontWeight: "600" }} />
      </FlexWidget>
    );
  }

  const salesText = data.hideMoney ? "₱•••" : formatPeso(data.sales);
  // "No sales yet" reads better than "0 sold" in the morning
  let soldText = t("widget.noSales");
  if (data.items > 0) {
    soldText = t("widget.sold", { count: data.items });
  }
  const lowText = data.lowCount > 0 ? t("widget.low", { count: data.lowCount }) : t("widget.lowNone");

  // Utang's words: purple on the light tint, but the purple is too dim on
  // the dark tint (about 3.9 : 1), so dark mode uses the normal text color
  // there. The notebook icon keeps the purple.
  const utangText = props.dark ? colors.text : colors.purple;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 14,
        backgroundColor: hex(colors.card),
        borderRadius: 22,
      }}
    >
      {/* The numbers, kept together at the top */}
      <FlexWidget style={{ flexDirection: "column", width: "match_parent", flexGap: 4 }}>
        {/* Sarry's face + "Sarry · Today" ... "Updated 6:05 PM" */}
        <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent" }}>
          <ImageWidget image={SARRY_FACE} imageWidth={20} imageHeight={20} />
          <TextWidget
            text={t("widget.title")}
            style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600", marginLeft: 6 }}
          />
          {/* An empty box that takes the leftover space pushes the time to the right */}
          <FlexWidget style={{ flex: 1 }} />
          <TextWidget
            text={t("widget.updated", { time: data.updatedAt })}
            style={{ fontSize: 11, color: hex(colors.textSoft) }}
            maxLines={1}
          />
        </FlexWidget>

        {/* Today's sales (the big number) and how many were sold */}
        <FlexWidget style={{ flexDirection: "row", alignItems: "flex-end", width: "match_parent" }}>
          <TextWidget
            text={salesText}
            style={{ fontSize: 32, color: hex(colors.text), fontWeight: "700" }}
            maxLines={1}
          />
          <TextWidget
            text={"  " + soldText}
            style={{ fontSize: 13, color: hex(colors.textSoft), marginBottom: 5 }}
            maxLines={1}
          />
        </FlexWidget>

        {/* Low stock: red with a count, or a calm "Stock is fine" */}
        <TextWidget
          text={lowText}
          style={{ fontSize: 13, color: hex(data.lowCount > 0 ? colors.red : colors.textSoft), fontWeight: "600" }}
        />
      </FlexWidget>

      {/* The two buttons at the bottom: each opens its screen */}
      <FlexWidget style={{ flexDirection: "row", width: "match_parent", flexGap: 8 }}>
        <WidgetButton
          icon="scan"
          label={t("widget.scan")}
          link={SELL_LINK}
          background={colors.green}
          textColor={colors.white}
        />
        <WidgetButton
          icon="utang"
          label={t("widget.utang")}
          link={UTANG_LINK}
          background={colors.purpleBg}
          textColor={utangText}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

// Light and dark versions: Android picks the one that matches the phone
export function renderSarryWidget(data: WidgetData | null): WidgetRepresentation {
  return {
    light: <Widget data={data} colors={lightColors} dark={false} />,
    dark: <Widget data={data} colors={darkColors} dark={true} />,
  };
}
