"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import { FlexWidget, TextWidget, WidgetRepresentation } from "react-native-android-widget";

import i18n from "@/i18n";
import { darkColors, lightColors } from "@/theme";
import { WidgetData } from "@/widget/widgetData";
import { Colors, customerLink, hex, IconDisc, LINKS, lowStockColor, widgetMoney } from "@/widget/widgetParts";

// The smaller home screen widgets (the main one is SarryWidget.tsx):
//   Quick scan     one big green button: Scan to sell
//   Low stock      what's running out; tap = the Low stock screen (Restock there)
//   Utang          what everyone owes + who owes the most
//   Close the day  "Time to close the day" from 5 PM, "Day closed ✓" after
// Each has a light and a dark version; Android picks the one that matches the phone.
// `height` is the widget's height on the home screen (dp), so the Low stock
// list shows only as many rows as fit.

const t = i18n.t.bind(i18n);

// The card every widget sits on (not Quick scan: that one IS the button)
function cardStyle(colors: Colors) {
  return {
    height: "match_parent" as const,
    width: "match_parent" as const,
    padding: 12,
    backgroundColor: hex(colors.card),
    borderRadius: 22,
  };
}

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
        borderRadius: 22,
      }}
    >
      {/* On a white disc, so always the light icon colors */}
      <IconDisc icon="scan" size={36} background="#ffffff" dark={false} />
      <TextWidget
        text={t("widget.scan")}
        style={{ fontSize: 15, color: hex(props.colors.white), fontWeight: "700" }}
        maxLines={1}
      />
    </FlexWidget>
  );
}

// ─── Low stock ─────────────────────────────────────────────────────────

const LOW_HEADER = 54; // padding + the title row, in dp
const LOW_ROW = 24; // one item row

function LowStock(props: { data: WidgetData; colors: Colors; dark: boolean; height: number }) {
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
        <TextWidget text={t("widget.lowNone")} style={{ fontSize: 14, color: hex(colors.textSoft), fontWeight: "600" }} />
      </FlexWidget>
    );
  }

  // How many rows fit in this widget's height (at least 1)
  let maxRows = Math.floor((props.height - LOW_HEADER) / LOW_ROW);
  if (maxRows < 1) {
    maxRows = 1;
  }
  let shown = Math.min(data.lowItems.length, maxRows);
  // More items than rows: give the last row to "+3 more"
  if (data.lowCount > shown && shown > 1) {
    shown = shown - 1;
  }
  const more = data.lowCount - shown;

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: LINKS.lowStock }}
      style={{ ...cardStyle(colors), flexDirection: "column", flexGap: 4 }}
    >
      {/* The low stock box + "Low stock · 3" in amber (the same low-stock
          color as the Today widget) */}
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", flexGap: 8, width: "match_parent" }}>
        <IconDisc icon="low-stock" size={26} background={colors.yellowBg} dark={props.dark} />
        <TextWidget
          text={t("widget.lowTitle", { count: data.lowCount })}
          style={{ fontSize: 13, color: hex(lowStockColor(colors, props.dark)), fontWeight: "700" }}
        />
      </FlexWidget>

      {/* One row per item: the name, then "2 left" in amber or "Sold out" in
          red (words AND color: low = amber, nothing left = red) */}
      {data.lowItems.slice(0, shown).map((item, index) => (
        <FlexWidget
          key={index}
          style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: LOW_ROW - 4 }}
        >
          {/* A box that takes the leftover space holds the name (text can't
              stretch by itself here), so "2 left" stays at the right edge */}
          <FlexWidget style={{ flex: 1 }}>
            <TextWidget text={item.name} style={{ fontSize: 13, color: hex(colors.text) }} maxLines={1} truncate="END" />
          </FlexWidget>
          <TextWidget
            text={item.stock <= 0 ? t("widget.lowSoldOut") : t("widget.lowLeft", { count: item.stock })}
            style={{
              fontSize: 13,
              color: hex(item.stock <= 0 ? colors.red : lowStockColor(colors, props.dark)),
              fontWeight: "600",
              marginLeft: 8,
            }}
            maxLines={1}
          />
        </FlexWidget>
      ))}

      {more > 0 ? (
        <TextWidget text={t("widget.lowMore", { count: more })} style={{ fontSize: 12, color: hex(colors.textSoft) }} />
      ) : null}
    </FlexWidget>
  );
}

// ─── Utang ─────────────────────────────────────────────────────────────

function Utang(props: { data: WidgetData; colors: Colors; dark: boolean }) {
  const colors = props.colors;
  const data = props.data;
  // Purple is too dim on dark cards for small text: dark mode uses normal text
  const amountColor = props.dark ? colors.text : colors.purple;

  // Nobody owes: a calm card
  if (data.utangCount === 0) {
    return (
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: LINKS.customers }}
        style={{ ...cardStyle(colors), flexDirection: "row", alignItems: "center", flexGap: 10 }}
      >
        <IconDisc icon="utang" size={36} background={colors.purpleBg} dark={props.dark} />
        <TextWidget text={t("widget.utangNone")} style={{ fontSize: 14, color: hex(colors.textSoft), fontWeight: "600" }} />
      </FlexWidget>
    );
  }

  const totalText = widgetMoney(data.utangTotal, data.hideMoney);

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: LINKS.customers }}
      style={{ ...cardStyle(colors), flexDirection: "row", alignItems: "center", flexGap: 10 }}
    >
      <IconDisc icon="utang" size={36} background={colors.purpleBg} dark={props.dark} />

      {/* "Utang owed · 3 customers" and the total */}
      <FlexWidget style={{ flexDirection: "column", flex: 1 }}>
        <TextWidget
          text={t("widget.utangTitle") + " · " + t("widget.utangPeople", { count: data.utangCount })}
          style={{ fontSize: 12, color: hex(colors.textSoft) }}
          maxLines={1}
        />
        <TextWidget text={totalText} style={{ fontSize: 22, color: hex(colors.text), fontWeight: "700" }} maxLines={1} />
      </FlexWidget>

      {/* Who owes the most: tap = their page. Hidden with Hide money (a name
          next to an amount is private too). */}
      {data.topDebtor !== null && !data.hideMoney ? (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: customerLink(data.topDebtor.id) }}
          style={{ flexDirection: "column", alignItems: "flex-end" }}
        >
          <TextWidget
            text={t("widget.utangMost", { name: data.topDebtor.name })}
            style={{ fontSize: 12, color: hex(colors.textSoft) }}
            maxLines={1}
            truncate="END"
          />
          <TextWidget
            text={widgetMoney(data.topDebtor.balance, false)}
            style={{ fontSize: 15, color: hex(amountColor), fontWeight: "700" }}
            maxLines={1}
          />
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}

// ─── Close the day ─────────────────────────────────────────────────────

function CloseDay(props: { data: WidgetData; colors: Colors; dark: boolean }) {
  const colors = props.colors;
  const data = props.data;

  // Which of the 4 moments it is
  let title = t("widget.closeLater"); // before 5 PM
  let sub = t("widget.closeLaterSub");
  let titleColor = colors.text;
  let link = LINKS.closeDay;
  let timeToClose = false;
  if (data.storeClosed) {
    title = t("widget.storeClosed");
    sub = t("widget.storeClosedSub");
    titleColor = colors.textSoft;
    link = LINKS.today;
  } else if (data.closedToday) {
    title = t("widget.closedDone");
    sub = t("widget.closedDoneSub");
    titleColor = colors.green;
    link = LINKS.today;
  } else if (data.afterCloseHour) {
    title = t("widget.closeNow");
    sub = t("widget.closeNowSub");
    timeToClose = true;
  }

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: link }}
      style={{
        ...cardStyle(colors),
        flexDirection: "row",
        alignItems: "center",
        flexGap: 10,
        // Time to close: the same yellow outline as Home's evening card
        borderWidth: timeToClose ? 1.5 : 0,
        borderColor: hex(colors.yellow),
      }}
    >
      <IconDisc icon="close-day" size={36} background={colors.yellowBg} dark={props.dark} />
      <FlexWidget style={{ flexDirection: "column", flex: 1 }}>
        <TextWidget text={title} style={{ fontSize: 15, color: hex(titleColor), fontWeight: "700" }} maxLines={1} />
        <TextWidget text={sub} style={{ fontSize: 12, color: hex(colors.textSoft) }} maxLines={1} />
      </FlexWidget>
      {/* The green Close pill, only when it's time (like Home) */}
      {timeToClose ? (
        <FlexWidget
          style={{
            height: 36,
            paddingHorizontal: 16,
            justifyContent: "center",
            backgroundColor: hex(colors.green),
            borderRadius: 18,
          }}
        >
          <TextWidget text={t("widget.closeButton")} style={{ fontSize: 14, color: hex(colors.white), fontWeight: "700" }} />
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}

// ─── Draw one of them ──────────────────────────────────────────────────

export type MoreWidgetKind = "quickScan" | "lowStock" | "utang" | "closeDay";

function OneWidget(props: { kind: MoreWidgetKind; data: WidgetData; colors: Colors; dark: boolean; height: number }) {
  if (props.kind === "quickScan") {
    return <QuickScan colors={props.colors} />;
  }
  if (props.kind === "lowStock") {
    return <LowStock data={props.data} colors={props.colors} dark={props.dark} height={props.height} />;
  }
  if (props.kind === "utang") {
    return <Utang data={props.data} colors={props.colors} dark={props.dark} />;
  }
  return <CloseDay data={props.data} colors={props.colors} dark={props.dark} />;
}

export function renderMoreWidget(kind: MoreWidgetKind, data: WidgetData, height: number): WidgetRepresentation {
  return {
    light: <OneWidget kind={kind} data={data} colors={lightColors} dark={false} height={height} />,
    dark: <OneWidget kind={kind} data={data} colors={darkColors} dark={true} height={height} />,
  };
}
