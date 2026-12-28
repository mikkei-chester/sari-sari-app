"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import { FlexWidget, ImageWidget, ImageWidgetSource, SvgWidget, WidgetRepresentation } from "react-native-android-widget";

import i18n from "@/i18n";
import { promiseDateLabel } from "@/promise";
import { darkColors, lightColors } from "@/theme";
import { LowItem, WidgetData } from "@/widget/widgetData";
import {
  accentText,
  AwningCard,
  CARD_PADDING,
  CARD_RADIUS,
  cardStyle,
  cartoonSvg,
  Colors,
  customerLink,
  hex,
  HEADER_HEIGHT,
  IconDisc,
  LINKS,
  lowStockColor,
  Moment,
  productLink,
  SaradoCard,
  widgetMoment,
  widgetMoney,
  WText,
  WidgetHeader,
} from "@/widget/widgetParts";

// The smaller home screen widgets (the main one is SarryWidget.tsx):
//   Quick scan     one big green button: Scan to sell
//   Low stock      what's running out; tap = the Low stock screen (Restock there)
//   Utang          what everyone owes + who owes the most
//   Expiring soon  the soonest item to expire (tap = its screen) + how many more
//   Close the day  "₱186 so far" before 5 PM, "Time to count the drawer" from
//                  5 PM, "Day closed ✓" after
// Each has a light and a dark version; Android picks the one that matches the phone.
// `height` is the widget's height on the home screen (dp), so the Low stock
// list shows only as many rows as fit.

const t = i18n.t.bind(i18n);

// ─── Quick scan ────────────────────────────────────────────────────────

function QuickScan(props: { colors: Colors }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: LINKS.sell }}
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        flexGap: 10,
        backgroundColor: hex(props.colors.green),
        borderRadius: CARD_RADIUS,
      }}
    >
      {/* On a white disc, so always the light icon colors */}
      <IconDisc icon="scan" size={36} background="#ffffff" dark={false} />
      <WText
        text={t("widget.scan")}
        style={{ fontSize: 15, color: hex(props.colors.white), fontWeight: "700" }}
        maxLines={1}
      />
    </FlexWidget>
  );
}

// ─── Low stock ─────────────────────────────────────────────────────────

// Heights in dp, to know how many tile rows fit: padding, the header, the
// gap under it, the gap above the footer, and the footer ("See all").
// (Before, an empty spacer box added one more 8 dp gap that this didn't
// count, so "See all ›" was pushed off the bottom, 2026-12-13.)
const LOW_FIXED = CARD_PADDING * 2 + HEADER_HEIGHT + 8 + 8 + 18; // 86
const TILE_GAP = 8;
const TILE_TEXT = 34; // the name + "2 left" under the picture

// One item as a tile, like a shelf: the photo (or its category's cartoon on
// a soft tile), the name, and "2 left" / "Sold out" under it
function LowTile(props: { item: LowItem; size: number; colors: Colors; dark: boolean }) {
  const colors = props.colors;
  const item = props.item;
  const out = item.stock <= 0;
  return (
    <FlexWidget style={{ width: props.size, flexDirection: "column" }}>
      {item.photo !== null ? (
        // A "file://" path: the library reads it straight from the app's
        // photo folder (its TypeScript type only lists http / data, hence "as")
        <ImageWidget
          image={item.photo as ImageWidgetSource}
          imageWidth={props.size}
          imageHeight={props.size}
          radius={12}
        />
      ) : (
        <FlexWidget
          style={{
            width: props.size,
            height: props.size,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: hex(colors.greyBg),
            borderRadius: 12,
          }}
        >
          <SvgWidget
            svg={cartoonSvg(item.icon, props.dark)}
            style={{ width: Math.round(props.size * 0.6), height: Math.round(props.size * 0.6) }}
          />
        </FlexWidget>
      )}
      <WText text={item.name} style={{ fontSize: 11, color: hex(colors.text), marginTop: 4 }} maxLines={1} truncate="END" />
      <WText
        text={out ? t("widget.lowSoldOut") : t("widget.lowLeft", { count: item.stock })}
        style={{ fontSize: 12, color: hex(out ? colors.red : lowStockColor(colors, props.dark)), fontWeight: "700" }}
        maxLines={1}
      />
    </FlexWidget>
  );
}

function LowStock(props: { data: WidgetData; colors: Colors; dark: boolean; height: number; width: number }) {
  const colors = props.colors;
  const data = props.data;

  // Nothing low: a calm card
  if (data.lowCount === 0) {
    return (
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: LINKS.lowStock }}
        style={{ ...cardStyle(colors), flexDirection: "row", alignItems: "center", flexGap: 10 }}
      >
        <IconDisc icon="low-stock" size={36} background={colors.greenBg} dark={props.dark} />
        <WText text={t("widget.lowNone")} style={{ fontSize: 14, color: hex(colors.textSoft), fontWeight: "600" }} />
      </FlexWidget>
    );
  }

  // Tiles of 56-72 dp: as many per row as fit the width, as many rows as fit the height
  const inner = props.width - CARD_PADDING * 2;
  let perRow = Math.floor((inner + TILE_GAP) / (56 + TILE_GAP));
  if (perRow < 1) {
    perRow = 1;
  }
  let tile = Math.min(72, Math.floor((inner - TILE_GAP * (perRow - 1)) / perRow));
  let rowsFit = Math.floor((props.height - LOW_FIXED + TILE_GAP) / (tile + TILE_TEXT + TILE_GAP));
  if (rowsFit < 1) {
    rowsFit = 1;
  }
  // A short widget: even one row of full-size tiles doesn't fit, so the
  // tiles get smaller (never below 40 dp) instead of pushing the footer out
  const roomForOneRow = props.height - LOW_FIXED - TILE_TEXT;
  if (tile > roomForOneRow) {
    tile = Math.max(40, roomForOneRow);
  }
  const shown = Math.min(data.lowItems.length, perRow * rowsFit);
  const more = data.lowCount - shown;

  // The shown items cut into rows of perRow
  const rows: LowItem[][] = [];
  for (let i = 0; i < shown; i += perRow) {
    rows.push(data.lowItems.slice(i, Math.min(i + perRow, shown)));
  }

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: LINKS.lowStock }}
      style={{ ...cardStyle(colors), flexDirection: "column", justifyContent: "space-between" }}
    >
      {/* Top: the header and the tiles. space-between on the card puts the
          footer at the bottom edge (no extra spacer box, no extra gap). */}
      <FlexWidget style={{ flexDirection: "column", flexGap: 8, width: "match_parent" }}>
        <WidgetHeader
          icon="low-stock"
          tint={colors.yellowBg}
          label={t("widget.lowTitle", { count: data.lowCount })}
          colors={colors}
          dark={props.dark}
        />

        {rows.map((row, rowIndex) => (
          <FlexWidget key={rowIndex} style={{ flexDirection: "row", flexGap: TILE_GAP }}>
            {row.map((item, index) => (
              <LowTile key={index} item={item} size={tile} colors={colors} dark={props.dark} />
            ))}
          </FlexWidget>
        ))}
      </FlexWidget>

      {/* The footer: "+3 more" on the left (if any), "See all ›" on the right */}
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: 18, marginTop: 8 }}>
        <FlexWidget style={{ flex: 1 }}>
          {more > 0 ? (
            <WText text={t("widget.lowMore", { count: more })} style={{ fontSize: 12, color: hex(colors.textSoft) }} />
          ) : null}
        </FlexWidget>
        <WText
          text={t("widget.seeAll")}
          style={{ fontSize: 12, color: hex(accentText(colors.green, colors, props.dark)), fontWeight: "700" }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

// ─── The one-line widgets (Utang, Close the day, Expiring soon) ────────

// What their content needs: the padding and one 40 dp row (the disc, two
// lines of words, the Close pill). Taller than that, the sari-sari awning
// fills the top instead of empty space (AwningCard in widgetParts.tsx).
const LINE_CONTENT = CARD_PADDING * 2 + 40; // 68
const LINE_BODY = { flexDirection: "row", alignItems: "center", flexGap: 10 };

// The size and moment every one-line widget gets
type LineProps = { data: WidgetData; colors: Colors; dark: boolean; height: number; width: number; moment: Moment };

// ─── Utang ─────────────────────────────────────────────────────────────

function Utang(props: LineProps) {
  const colors = props.colors;
  const data = props.data;
  // Purple is too dim on dark cards for small text: dark mode uses normal text
  const amountColor = accentText(colors.purple, colors, props.dark);

  // Nobody owes: a calm card
  if (data.utangCount === 0) {
    return (
      <AwningCard
        moment={props.moment}
        width={props.width}
        height={props.height}
        contentHeight={LINE_CONTENT}
        colors={colors}
        dark={props.dark}
        link={LINKS.customers}
        bodyStyle={LINE_BODY}
      >
        <IconDisc icon="utang" size={36} background={colors.purpleBg} dark={props.dark} />
        <WText text={t("widget.utangNone")} style={{ fontSize: 14, color: hex(colors.textSoft), fontWeight: "600" }} />
      </AwningCard>
    );
  }

  const totalText = widgetMoney(data.utangTotal, data.hideMoney);

  return (
    <AwningCard
      moment={props.moment}
      width={props.width}
      height={props.height}
      contentHeight={LINE_CONTENT}
      colors={colors}
      dark={props.dark}
      link={LINKS.customers}
      bodyStyle={LINE_BODY}
    >
      <IconDisc icon="utang" size={36} background={colors.purpleBg} dark={props.dark} />

      {/* "Utang owed · 3 customers" and the total */}
      <FlexWidget style={{ flexDirection: "column", flex: 1 }}>
        <WText
          text={t("widget.utangTitle") + " · " + t("widget.utangPeople", { count: data.utangCount })}
          style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }}
          maxLines={1}
        />
        <WText text={totalText} style={{ fontSize: 22, color: hex(amountColor), fontWeight: "700" }} maxLines={1} />
      </FlexWidget>

      {/* Who owes the most: tap = their page. Hidden with Hide money (a name
          next to an amount is private too). */}
      {data.topDebtor !== null && !data.hideMoney ? (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: customerLink(data.topDebtor.id) }}
          style={{ flexDirection: "column", alignItems: "flex-end" }}
        >
          <WText
            text={t("widget.utangMost", { name: data.topDebtor.name })}
            style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }}
            maxLines={1}
            truncate="END"
          />
          <WText
            text={widgetMoney(data.topDebtor.balance, false)}
            style={{ fontSize: 15, color: hex(colors.text), fontWeight: "700" }}
            maxLines={1}
          />
        </FlexWidget>
      ) : null}
    </AwningCard>
  );
}

// ─── Close the day ─────────────────────────────────────────────────────

function CloseDay(props: LineProps) {
  const colors = props.colors;
  const data = props.data;

  // The store is marked closed: the wooden SARADO sign, like the Today widgets
  if (props.moment === "closed") {
    return <SaradoCard size="line" colors={colors} />;
  }

  // Which of the 4 moments it is. Like Utang: a small label on top, the
  // thing that matters under it in bold.
  // Before 5 PM: what you'd close with so far, so the widget is useful all day
  let label = t("widget.closeLater");
  let value = t("widget.noSales");
  if (data.sales > 0) {
    value = t("widget.closeSoFar", { amount: widgetMoney(data.sales, data.hideMoney) });
  }
  let valueColor = colors.text;
  let link = LINKS.closeDay;
  let timeToClose = false;
  if (data.storeClosed) {
    label = t("widget.storeClosed");
    value = t("widget.storeClosedSub");
    valueColor = colors.textSoft;
    link = LINKS.today;
  } else if (data.closedToday) {
    label = t("widget.closeLabel");
    value = t("widget.closedDone");
    valueColor = accentText(colors.green, colors, props.dark);
    link = LINKS.today;
  } else if (data.afterCloseHour) {
    label = t("widget.closeLabel");
    value = t("widget.closeNow");
    timeToClose = true;
  }

  // Time to close: the evening tint and the orange awning say it now (the
  // yellow outline it had would be cut off by the awning)
  return (
    <AwningCard
      moment={props.moment}
      width={props.width}
      height={props.height}
      contentHeight={LINE_CONTENT}
      colors={colors}
      dark={props.dark}
      link={link}
      bodyStyle={LINE_BODY}
    >
      <IconDisc icon="close-day" size={36} background={colors.yellowBg} dark={props.dark} />
      <FlexWidget style={{ flexDirection: "column", flex: 1 }}>
        <WText text={label} style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }} maxLines={1} />
        <WText text={value} style={{ fontSize: 17, color: hex(valueColor), fontWeight: "700" }} maxLines={1} />
      </FlexWidget>
      {/* The green Close pill, only when it's time (like Home) */}
      {timeToClose ? (
        <FlexWidget
          style={{
            height: 40,
            paddingHorizontal: 18,
            justifyContent: "center",
            backgroundColor: hex(colors.green),
            borderRadius: 20,
          }}
        >
          <WText text={t("widget.closeButton")} style={{ fontSize: 14, color: hex(colors.white), fontWeight: "700" }} />
        </FlexWidget>
      ) : null}
    </AwningCard>
  );
}

// ─── Expiring soon ─────────────────────────────────────────────────────

// "Expired", "Today", or the date ("Fri, Nov 20")
function expiryWhen(date: string, today: string): string {
  if (date < today) {
    return t("widget.expExpired"); // "2026-11-10" < "2026-11-13" works as text
  }
  if (date === today) {
    return t("widget.expToday");
  }
  return promiseDateLabel(date);
}

function Expiring(props: LineProps) {
  const colors = props.colors;
  const data = props.data;

  // Nothing to worry about this week: a calm card
  if (data.expiringCount === 0) {
    return (
      <AwningCard
        moment={props.moment}
        width={props.width}
        height={props.height}
        contentHeight={LINE_CONTENT}
        colors={colors}
        dark={props.dark}
        bodyStyle={LINE_BODY}
      >
        <IconDisc icon="expired" size={36} background={colors.greenBg} dark={props.dark} />
        <WText text={t("widget.expNone")} style={{ fontSize: 14, color: hex(colors.textSoft), fontWeight: "600" }} maxLines={1} />
      </AwningCard>
    );
  }

  const first = data.expiring[0];
  const expired = first.date < data.today;
  // Expired = red (words AND color), soon = amber like low stock
  const whenColor = expired ? colors.red : lowStockColor(colors, props.dark);
  const more = data.expiringCount - 1;

  return (
    <AwningCard
      moment={props.moment}
      width={props.width}
      height={props.height}
      contentHeight={LINE_CONTENT}
      colors={colors}
      dark={props.dark}
      link={productLink(first.id)}
      bodyStyle={LINE_BODY}
    >
      <IconDisc icon="expired" size={36} background={expired ? colors.redBg : colors.yellowBg} dark={props.dark} />

      {/* "Expiring soon · 3" and the soonest one: "3 Yakult" */}
      <FlexWidget style={{ flexDirection: "column", flex: 1 }}>
        <WText
          text={t("widget.expTitle", { count: data.expiringCount })}
          style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }}
          maxLines={1}
        />
        <WText
          text={t("widget.expItem", { count: first.left, name: first.name })}
          style={{ fontSize: 17, color: hex(colors.text), fontWeight: "700" }}
          maxLines={1}
          truncate="END"
        />
      </FlexWidget>

      {/* When, and how many more after it */}
      <FlexWidget style={{ flexDirection: "column", alignItems: "flex-end" }}>
        <WText text={expiryWhen(first.date, data.today)} style={{ fontSize: 14, color: hex(whenColor), fontWeight: "700" }} maxLines={1} />
        {more > 0 ? (
          <WText text={t("widget.lowMore", { count: more })} style={{ fontSize: 12, color: hex(colors.textSoft) }} maxLines={1} />
        ) : null}
      </FlexWidget>
    </AwningCard>
  );
}

// ─── Draw one of them ──────────────────────────────────────────────────

export type MoreWidgetKind = "quickScan" | "lowStock" | "utang" | "closeDay" | "expiring";

function OneWidget(props: {
  kind: MoreWidgetKind;
  data: WidgetData;
  colors: Colors;
  dark: boolean;
  height: number;
  width: number;
}) {
  if (props.kind === "quickScan") {
    return <QuickScan colors={props.colors} />;
  }
  if (props.kind === "lowStock") {
    return <LowStock data={props.data} colors={props.colors} dark={props.dark} height={props.height} width={props.width} />;
  }
  // The one-line widgets: the same size and store moment for each
  const line: LineProps = {
    data: props.data,
    colors: props.colors,
    dark: props.dark,
    height: props.height,
    width: props.width,
    moment: widgetMoment(props.data),
  };
  if (props.kind === "utang") {
    return <Utang {...line} />;
  }
  if (props.kind === "expiring") {
    return <Expiring {...line} />;
  }
  return <CloseDay {...line} />;
}

// height / width = the widget's size on the home screen (dp)
export function renderMoreWidget(kind: MoreWidgetKind, data: WidgetData, height: number, width: number): WidgetRepresentation {
  return {
    light: <OneWidget kind={kind} data={data} colors={lightColors} dark={false} height={height} width={width} />,
    dark: <OneWidget kind={kind} data={data} colors={darkColors} dark={true} height={height} width={width} />,
  };
}
