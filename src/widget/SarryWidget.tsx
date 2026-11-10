"use no memo";
// "use no memo" must stay the FIRST line: it turns the React Compiler off
// for this file. The widget library calls the widget as a plain function
// (not inside React), and compiled code crashes there: a blank widget.

import * as Linking from "expo-linking";
import { FlexWidget, HexColor, TextWidget, WidgetRepresentation } from "react-native-android-widget";

import i18n from "@/i18n";
import { darkColors, formatPeso, lightColors } from "@/theme";
import { WidgetData } from "@/widget/widgetData";

// Sarry's home screen widget: today's sales, items sold, low stock, and two
// buttons (Scan to sell, Utang). Tapping anywhere else opens Sarry.
//
// A widget isn't a normal screen: Android draws it inside the home screen
// app, so only this library's own pieces work here (FlexWidget = a View,
// TextWidget = a Text), colors must be "#rrggbb", and no Sarry components.
// Only load this file where the widget's native part exists
// (src/widget/widget.ts and index.ts check that first).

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

function Widget(props: { data: WidgetData | null; colors: Colors }) {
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
  const lowText = data.lowCount > 0 ? t("widget.low", { count: data.lowCount }) : t("widget.lowNone");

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
      {/* "Sarry · Today" */}
      <TextWidget text={t("widget.title")} style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }} />

      {/* Today's sales (the big number) and how many were sold */}
      <FlexWidget style={{ flexDirection: "row", alignItems: "flex-end", width: "match_parent" }}>
        <TextWidget
          text={salesText}
          style={{ fontSize: 26, color: hex(colors.text), fontWeight: "700" }}
          maxLines={1}
        />
        <TextWidget
          text={"  " + t("widget.sold", { count: data.items })}
          style={{ fontSize: 13, color: hex(colors.textSoft) }}
          maxLines={1}
        />
      </FlexWidget>

      {/* Low stock: red with a count, or a calm "Stock is fine" */}
      <TextWidget
        text={lowText}
        style={{ fontSize: 13, color: hex(data.lowCount > 0 ? colors.red : colors.textSoft), fontWeight: "600" }}
      />

      {/* The two buttons: each opens its screen */}
      <FlexWidget style={{ flexDirection: "row", width: "match_parent", flexGap: 8 }}>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: SELL_LINK }}
          style={{
            flex: 1,
            height: 40,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: hex(colors.green),
            borderRadius: 12,
          }}
        >
          <TextWidget text={t("widget.scan")} style={{ fontSize: 14, color: hex(colors.white), fontWeight: "700" }} />
        </FlexWidget>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: UTANG_LINK }}
          style={{
            flex: 1,
            height: 40,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: hex(colors.purpleBg),
            borderRadius: 12,
          }}
        >
          <TextWidget text={t("widget.utang")} style={{ fontSize: 14, color: hex(colors.purple), fontWeight: "700" }} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}

// Light and dark versions: Android picks the one that matches the phone
export function renderSarryWidget(data: WidgetData | null): WidgetRepresentation {
  return {
    light: <Widget data={data} colors={lightColors} />,
    dark: <Widget data={data} colors={darkColors} />,
  };
}
