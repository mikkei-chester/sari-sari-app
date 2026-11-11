"use no memo";
// "use no memo" must stay the FIRST line: it turns the React Compiler off
// for this file. The widget library calls the widget as a plain function
// (not inside React), and compiled code crashes there: a blank widget.

import { FlexWidget, SvgWidget, TextWidget, WidgetRepresentation } from "react-native-android-widget";

import i18n from "@/i18n";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { darkColors, lightColors } from "@/theme";
import { WidgetData } from "@/widget/widgetData";
import { cartoonSvg, Colors, hex, IconDisc, LINKS, lowStockColor, TitleRow, widgetMoney } from "@/widget/widgetParts";

// Sarry's home screen widgets about today:
//   Sarry today        today's sales, items sold, low stock, (top sellers when
//                      it's tall enough) and two buttons: Scan to sell, Utang.
//                      Tapping anywhere else opens Sarry.
//   Sarry today small  2x2: just the money and items sold. Tap = open Sarry.
// The other widgets are in MoreWidgets.tsx; shared pieces in widgetParts.tsx.
//
// A widget isn't a normal screen: Android draws it inside the home screen
// app, so only this library's own pieces work here (FlexWidget = a View,
// TextWidget = a Text, SvgWidget / ImageWidget = pictures), colors must be
// "#..." text, and no Sarry components. Only load this file where the
// widget's native part exists (src/widget/widget.ts and index.ts check that first).

const t = i18n.t.bind(i18n);

const CARD_PADDING = 12;
const BUTTON_HEIGHT = 48; // our smallest tap size

// The filled main button: a cartoon icon on a white disc, then its words
function FilledButton(props: { icon: CartoonIconName; label: string; link: string; colors: Colors }) {
  const colors = props.colors;
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: props.link }}
      style={{
        flex: 1,
        height: BUTTON_HEIGHT,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        flexGap: 8,
        backgroundColor: hex(colors.green),
        borderRadius: 12,
      }}
    >
      {/* The icon always sits on a white disc, so it uses the light colors */}
      <IconDisc icon={props.icon} size={28} background="#ffffff" dark={false} />
      <TextWidget text={props.label} style={{ fontSize: 14, color: hex(colors.white), fontWeight: "700" }} />
    </FlexWidget>
  );
}

// The outline second button, like the app's outline Button: card-colored
// inside, a colored border, the cartoon alone (no disc). Lighter than the
// green one, so Scan to sell is clearly THE main action.
function OutlineButton(props: {
  icon: CartoonIconName;
  label: string;
  link: string;
  color: string; // the border (purple for Utang)
  textColor: string;
  colors: Colors;
  dark: boolean;
}) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: props.link }}
      style={{
        flex: 1,
        height: BUTTON_HEIGHT,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        flexGap: 8,
        backgroundColor: hex(props.colors.card),
        borderWidth: 1.5,
        borderColor: hex(props.color),
        borderRadius: 12,
      }}
    >
      <SvgWidget svg={cartoonSvg(props.icon, props.dark)} style={{ width: 22, height: 22 }} />
      <TextWidget text={props.label} style={{ fontSize: 14, color: hex(props.textColor), fontWeight: "700" }} />
    </FlexWidget>
  );
}

// "No sales yet" reads better than "0 sold" in the morning
function soldText(items: number): string {
  if (items > 0) {
    return t("widget.sold", { count: items });
  }
  return t("widget.noSales");
}

// The "Open Sarry" card: no data (the app was never opened, or the database couldn't be read)
function OpenSarryCard(props: { colors: Colors }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: hex(props.colors.card),
        borderRadius: 22,
      }}
    >
      <TextWidget text={t("widget.open")} style={{ fontSize: 16, color: hex(props.colors.green), fontWeight: "600" }} />
    </FlexWidget>
  );
}

// ─── Sarry today ───────────────────────────────────────────────────────

// Heights in dp, to know when the top sellers fit. Everything on the card
// EXCEPT the sellers: padding, title row, money row, stock line, the gaps
// and the button row.
const TODAY_FIXED = CARD_PADDING * 2 + 24 + 4 + 38 + 4 + 22 + 10 + BUTTON_HEIGHT; // 186
const SELLERS_TITLE = 18 + 8; // "Top today" plus the gap above it
const SELLER_ROW = 20; // one name + count row

// Today's top 3, shown only when the widget is tall enough
function TopSellers(props: { sellers: { name: string; count: number }[]; colors: Colors }) {
  const colors = props.colors;
  return (
    <FlexWidget style={{ flexDirection: "column", width: "match_parent", flexGap: 2 }}>
      <TextWidget text={t("widget.top")} style={{ fontSize: 12, color: hex(colors.textSoft), fontWeight: "600" }} />
      {props.sellers.map((seller, index) => (
        <FlexWidget
          key={index}
          style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: SELLER_ROW - 2 }}
        >
          {/* A box that takes the leftover space holds the name (text can't
              stretch by itself here), so the count stays at the right edge */}
          <FlexWidget style={{ flex: 1 }}>
            <TextWidget text={seller.name} style={{ fontSize: 13, color: hex(colors.text) }} maxLines={1} truncate="END" />
          </FlexWidget>
          <TextWidget
            text={t("widget.topTimes", { count: seller.count })}
            style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600", marginLeft: 8 }}
            maxLines={1}
          />
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}

function TodayWidget(props: { data: WidgetData | null; colors: Colors; dark: boolean; height: number }) {
  const colors = props.colors;
  const data = props.data;

  if (data === null) {
    return <OpenSarryCard colors={colors} />;
  }

  // How many top sellers fit in the leftover height (0 = don't show the block)
  let sellerRows = Math.floor((props.height - TODAY_FIXED - SELLERS_TITLE) / SELLER_ROW);
  if (sellerRows < 0) {
    sellerRows = 0;
  }
  const sellers = data.topSellers.slice(0, sellerRows);

  // Utang's words: purple in light (6.5 : 1), but purple is too dim on the
  // dark card for small words (4.1 : 1), so dark mode uses the normal text
  // color. The purple border and the notebook icon still say "utang".
  const utangText = props.dark ? colors.text : colors.purple;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: "column",
        // The numbers at the top, the buttons at the bottom. When the widget
        // is taller than everything needs, the top sellers fill the middle.
        justifyContent: "space-between",
        padding: CARD_PADDING,
        backgroundColor: hex(colors.card),
        borderRadius: 22,
      }}
    >
      {/* The numbers, kept together at the top */}
      <FlexWidget style={{ flexDirection: "column", width: "match_parent", flexGap: 4 }}>
        <TitleRow title={t("widget.title")} right={t("widget.updated", { time: data.updatedAt })} colors={colors} />

        {/* Today's sales (the big number) and how many were sold */}
        <FlexWidget style={{ flexDirection: "row", alignItems: "flex-end", width: "match_parent" }}>
          <TextWidget
            text={widgetMoney(data.sales, data.hideMoney)}
            style={{ fontSize: 32, color: hex(colors.text), fontWeight: "700" }}
            maxLines={1}
          />
          <TextWidget
            text={"  " + soldText(data.items)}
            style={{ fontSize: 13, color: hex(colors.textSoft), marginBottom: 5 }}
            maxLines={1}
          />
        </FlexWidget>

        {/* Low stock: an amber pill with the count (color AND words), or a quiet "Stock is fine" */}
        {data.lowCount > 0 ? (
          <FlexWidget style={{ flexDirection: "row", width: "match_parent" }}>
            <FlexWidget
              style={{
                height: 22,
                paddingHorizontal: 8,
                justifyContent: "center",
                backgroundColor: hex(colors.yellowBg),
                borderRadius: 11,
              }}
            >
              <TextWidget
                text={t("widget.low", { count: data.lowCount })}
                style={{ fontSize: 12, color: hex(lowStockColor(colors, props.dark)), fontWeight: "700" }}
                maxLines={1}
              />
            </FlexWidget>
          </FlexWidget>
        ) : (
          <TextWidget text={t("widget.lowNone")} style={{ fontSize: 12, color: hex(colors.textSoft) }} />
        )}
      </FlexWidget>

      {/* Only when the widget is tall enough AND something was sold today */}
      {sellers.length > 0 ? <TopSellers sellers={sellers} colors={colors} /> : null}

      {/* The two buttons at the bottom: each opens its screen */}
      <FlexWidget style={{ flexDirection: "row", width: "match_parent", flexGap: 8 }}>
        <FilledButton icon="scan" label={t("widget.scan")} link={LINKS.sell} colors={colors} />
        <OutlineButton
          icon="utang"
          label={t("widget.utang")}
          link={LINKS.customers}
          color={colors.purple}
          textColor={utangText}
          colors={colors}
          dark={props.dark}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

// ─── Sarry today small (2x2) ───────────────────────────────────────────

function TodaySmallWidget(props: { data: WidgetData | null; colors: Colors }) {
  const colors = props.colors;
  const data = props.data;

  if (data === null) {
    return <OpenSarryCard colors={colors} />;
  }

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: CARD_PADDING,
        backgroundColor: hex(colors.card),
        borderRadius: 22,
      }}
    >
      <TitleRow title={t("widget.titleSmall")} colors={colors} />

      {/* The money, then "5 sold" under it (a 2x2 is too narrow for one row) */}
      <FlexWidget style={{ flexDirection: "column", width: "match_parent", flexGap: 2 }}>
        <TextWidget
          text={widgetMoney(data.sales, data.hideMoney)}
          style={{ fontSize: 28, color: hex(colors.text), fontWeight: "700" }}
          maxLines={1}
        />
        <TextWidget text={soldText(data.items)} style={{ fontSize: 13, color: hex(colors.textSoft) }} maxLines={1} />
      </FlexWidget>
    </FlexWidget>
  );
}

// ─── Light and dark versions: Android picks the one that matches the phone ──

// height = the widget's height on the home screen (dp), from Android
export function renderSarryWidget(data: WidgetData | null, height: number): WidgetRepresentation {
  return {
    light: <TodayWidget data={data} colors={lightColors} dark={false} height={height} />,
    dark: <TodayWidget data={data} colors={darkColors} dark={true} height={height} />,
  };
}

export function renderSarryWidgetSmall(data: WidgetData | null): WidgetRepresentation {
  return {
    light: <TodaySmallWidget data={data} colors={lightColors} />,
    dark: <TodaySmallWidget data={data} colors={darkColors} />,
  };
}
