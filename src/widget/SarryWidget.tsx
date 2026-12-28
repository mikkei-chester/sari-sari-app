"use no memo";
// "use no memo" must stay the FIRST line: it turns the React Compiler off
// for this file. The widget library calls the widget as a plain function
// (not inside React), and compiled code crashes there: a blank widget.

import { FlexWidget, ImageWidget, SvgWidget, WidgetRepresentation } from "react-native-android-widget";

import i18n from "@/i18n";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { darkColors, lightColors } from "@/theme";
import { WidgetData } from "@/widget/widgetData";
import {
  accentText,
  AwningCard,
  BUTTON_RADIUS,
  CARD_PADDING,
  cartoonSvg,
  Colors,
  FIT_SPARE,
  GoalRing,
  goalShare,
  HEADER_HEIGHT,
  hex,
  IconDisc,
  ringColor,
  LINKS,
  lowStockColor,
  MOMENT_POSE,
  momentTint,
  onGreenColors,
  SaradoCard,
  tintedCardStyle,
  WEEK_STRIP_HEIGHT,
  WEEK_STRIP_THIN,
  WeekStrip,
  widgetMoment,
  widgetMoney,
  WText,
  WidgetHeader,
} from "@/widget/widgetParts";

// Sarry's home screen widgets about today:
//   Sarry today        today's sales, items sold, low stock, (top sellers when
//                      it's tall enough) and two buttons: Scan to sell, Utang.
//                      Tapping anywhere else opens Sarry.
//   Sarry today small  2x2: the money, items sold, the week strip, low stock.
//                      Tap = open Sarry.
// The other widgets are in MoreWidgets.tsx; shared pieces in widgetParts.tsx.
//
// A widget isn't a normal screen: Android draws it inside the home screen
// app, so only this library's own pieces work here (FlexWidget = a View,
// TextWidget = a Text, SvgWidget / ImageWidget = pictures), colors must be
// "#..." text, and no Sarry components. Only load this file where the
// widget's native part exists (src/widget/widget.ts and index.ts check that first).

const t = i18n.t.bind(i18n);

// The weekday letters, Sunday first, like the streak page ("S,M,T,W,T,F,S")
function weekLetters(): string[] {
  return t("streakPage.weekdays").split(",");
}

const BUTTON_HEIGHT = 48; // our smallest tap size
const POSE_SIZE = 64; // Sarry's pose on the big Today widget (24 dp was too small to read)
const RING_SIZE = 70; // the goal ring around her (only with a daily goal)
const RING_POSE = 50; // Sarry inside the ring
const SMALL_RING = 22; // the small Today widget's ring, at the end of its title row

// The filled main button: a cartoon icon on a white disc, then its words.
// onGreen = on the green goal card: a white button with green words, so it
// doesn't disappear into the card.
function FilledButton(props: { icon: CartoonIconName; label: string; link: string; colors: Colors; onGreen?: boolean }) {
  const colors = props.colors;
  const background = props.onGreen ? "#ffffff" : colors.green;
  const textColor = props.onGreen ? "#145a37" : colors.white;
  const disc = props.onGreen ? "#e8f5ee" : "#ffffff";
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
        backgroundColor: hex(background),
        borderRadius: BUTTON_RADIUS,
      }}
    >
      {/* The icon always sits on a light disc, so it uses the light colors */}
      <IconDisc icon={props.icon} size={28} background={disc} dark={false} />
      <WText text={props.label} style={{ fontSize: 14, color: hex(textColor), fontWeight: "700" }} />
    </FlexWidget>
  );
}

// The second button: the same shape and size as Scan to sell, filled with
// a soft tint instead of a colored outline (Mikkei, 2026-11-18: the purple
// outline didn't match the green button next to it). Softer than the green
// one, so Scan to sell stays THE main action.
function SoftButton(props: {
  icon: CartoonIconName;
  label: string;
  link: string;
  background: string; // the soft tint (purpleBg for Utang)
  textColor: string;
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
        backgroundColor: hex(props.background),
        borderRadius: BUTTON_RADIUS,
      }}
    >
      <SvgWidget svg={cartoonSvg(props.icon, props.dark)} style={{ width: 22, height: 22 }} />
      <WText text={props.label} style={{ fontSize: 14, color: hex(props.textColor), fontWeight: "700" }} />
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

// "43 sold · 64%" when a daily goal is set, so the ring's progress is in
// words too (not color alone). Hide money on: just "43 sold", since a
// percent of a known goal would give the amount away.
function soldWithGoal(data: WidgetData): string {
  if (data.goal <= 0 || data.items === 0 || data.hideMoney) {
    return soldText(data.items);
  }
  const percent = Math.round(goalShare(data) * 100);
  return t("widget.soldGoal", { count: data.items, percent: percent });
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
        borderRadius: 24,
      }}
    >
      <WText text={t("widget.open")} style={{ fontSize: 16, color: hex(props.colors.green), fontWeight: "600" }} />
    </FlexWidget>
  );
}

// Low stock: an amber pill with the count (color AND words), or a quiet
// "Stock is fine". Both Today widgets use it.
function LowStockLine(props: { lowCount: number; colors: Colors; dark: boolean }) {
  const colors = props.colors;
  if (props.lowCount === 0) {
    return <WText text={t("widget.lowNone")} style={{ fontSize: 12, color: hex(colors.textSoft) }} maxLines={1} />;
  }
  return (
    <FlexWidget
      style={{
        height: 22,
        paddingHorizontal: 8,
        justifyContent: "center",
        backgroundColor: hex(colors.yellowBg),
        borderRadius: 11,
      }}
    >
      <WText
        text={t("widget.low", { count: props.lowCount })}
        style={{ fontSize: 12, color: hex(lowStockColor(colors, props.dark)), fontWeight: "700" }}
        maxLines={1}
      />
    </FlexWidget>
  );
}

// ─── Sarry today ───────────────────────────────────────────────────────

// What Sarry says next to her face on the 4x2, by the store's moment. The
// first one that matches wins (the same order as the Close the day widget).
// No amounts here: the money is right under it (and Hide money stays safe).
function momentLine(data: WidgetData): string {
  if (data.storeClosed) {
    return t("widget.momentClosed");
  }
  if (data.closedToday) {
    return t("widget.momentDayClosed");
  }
  if (data.goal > 0 && data.sales >= data.goal) {
    return t("widget.momentGoal");
  }
  if (data.afterCloseHour) {
    return t("widget.momentClose");
  }
  if (data.items === 0) {
    // No sales yet: the same greeting as Home, by the time of day
    if (data.hour < 12) {
      return t("sarry.morning");
    }
    if (data.hour < 18) {
      return t("sarry.afternoon");
    }
    return t("sarry.evening");
  }
  if (data.lowItems.length > 0 && data.lowItems[0].stock <= 0) {
    return t("widget.momentSoldOut", { name: data.lowItems[0].name });
  }
  // A normal selling day: when the last sale was ("Last sale 12:13 PM").
  // This time stays true even if Android doesn't redraw for hours.
  if (data.lastSaleAt !== null) {
    return t("widget.lastSale", { time: data.lastSaleAt });
  }
  return t("widget.title"); // "Sarry · Today"
}

// Heights in dp, to know what fits. The card without the week strip and the
// sellers: padding, title row, money row (with the stock pill), button row
// and the gaps.
// Each "WITH" height also keeps FIT_SPARE free (home screens often draw the
// widget shorter than Android says). The money row is 42: 32 sp text is
// about 40 dp tall in Plus Jakarta.
const TODAY_BASE = CARD_PADDING * 2 + 24 + 4 + 42 + 8 + BUTTON_HEIGHT; // 154
// The strip keeps STRIP_ROOM (8 above + 8 below) for itself, and the full
// strip asks for 8 dp more spare: on the Infinix (2026-12-13) its letters
// still touched the buttons at exactly 216.
const STRIP_ROOM = 16;
const TODAY_WITH_STRIP = TODAY_BASE + WEEK_STRIP_HEIGHT + STRIP_ROOM + FIT_SPARE + 8; // 232
const TODAY_WITH_THIN = TODAY_BASE + WEEK_STRIP_THIN + STRIP_ROOM + FIT_SPARE; // 200
const SELLERS_TITLE = 18 + 8; // "Top today" plus the gap above it
const SELLER_ROW = 22; // one name + count row

// Today's top 3, shown only when the widget is tall enough
function TopSellers(props: { sellers: { name: string; count: number }[]; colors: Colors }) {
  const colors = props.colors;
  return (
    <FlexWidget style={{ flexDirection: "column", width: "match_parent", flexGap: 2 }}>
      <WText text={t("widget.top")} style={{ fontSize: 12, color: hex(colors.textSoft), fontWeight: "600" }} />
      {props.sellers.map((seller, index) => (
        <FlexWidget
          key={index}
          style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: SELLER_ROW - 2 }}
        >
          {/* A box that takes the leftover space holds the name (text can't
              stretch by itself here), so the count stays at the right edge */}
          <FlexWidget style={{ flex: 1 }}>
            <WText text={seller.name} style={{ fontSize: 13, color: hex(colors.text) }} maxLines={1} truncate="END" />
          </FlexWidget>
          <WText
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
  const data = props.data;

  if (data === null) {
    return <OpenSarryCard colors={props.colors} />;
  }

  // The store's moment sets the card's tint and Sarry's pose
  const moment = widgetMoment(data);
  if (moment === "closed") {
    // The sign, with the same two buttons under it: selling on a closed
    // day still happens (a neighbor knocks)
    return (
      <SaradoCard
        size="big"
        colors={props.colors}
        footer={<TodayButtons colors={props.colors} dark={props.dark} onGreen={false} />}
      />
    );
  }
  // Goal reached: the whole card turns green (like Home's money card), so
  // the words switch to white
  const goalCard = moment === "goal";
  const colors = goalCard ? onGreenColors(props.colors) : props.colors;
  const tint = momentTint(moment, props.colors, props.dark, true);

  // The week strip with its letters when there's room, only the bars when
  // it's tighter, nothing when it doesn't fit
  const showStrip = props.height >= TODAY_WITH_STRIP;
  const showThin = !showStrip && props.height >= TODAY_WITH_THIN;
  // How many top sellers fit in the height left after that (0 = don't show the block)
  let sellerRows = Math.floor((props.height - TODAY_WITH_STRIP - SELLERS_TITLE) / SELLER_ROW);
  if (sellerRows < 0) {
    sellerRows = 0;
  }
  const sellers = data.topSellers.slice(0, sellerRows);

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        ...tintedCardStyle(tint),
        flexDirection: "column",
        // The numbers at the top, the buttons at the bottom. When the widget
        // is taller than everything needs, the top sellers fill the middle.
        justifyContent: "space-between",
      }}
    >
      {/* The top: the words and numbers on the left, Sarry's pose on the
          right. The pose is as tall as the two rows next to it, so it
          costs no height (the week strip still fits). */}
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent" }}>
        <FlexWidget style={{ flex: 1, flexDirection: "column", flexGap: 4 }}>
          {/* Sarry's line by the moment, and the low stock pill */}
          <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: HEADER_HEIGHT }}>
            <FlexWidget style={{ flex: 1 }}>
              <WText
                text={momentLine(data)}
                style={{ fontSize: 13, color: hex(colors.textSoft), fontWeight: "600" }}
                maxLines={1}
                truncate="END"
              />
            </FlexWidget>
            <FlexWidget style={{ marginLeft: 8 }}>
              <LowStockLine lowCount={data.lowCount} colors={colors} dark={props.dark} />
            </FlexWidget>
          </FlexWidget>

          {/* Today's sales (the big number) and how many were sold */}
          <FlexWidget style={{ flexDirection: "row", alignItems: "flex-end", width: "match_parent" }}>
            <WText
              text={widgetMoney(data.sales, data.hideMoney)}
              style={{ fontSize: 32, color: hex(colors.text), fontWeight: "700" }}
              maxLines={1}
            />
            <WText
              text={"  " + soldWithGoal(data)}
              style={{ fontSize: 13, color: hex(colors.textSoft), marginBottom: 5 }}
              maxLines={1}
            />
          </FlexWidget>
        </FlexWidget>
        {/* With a daily goal: Sarry inside a ring that fills toward it.
            Without one: Sarry alone, as before. */}
        {data.goal > 0 ? (
          <GoalRing
            share={goalShare(data)}
            size={RING_SIZE}
            stroke={6}
            color={ringColor(moment, props.dark)}
            dark={props.dark}
            onGreen={goalCard}
            image={MOMENT_POSE[moment]}
            imageSize={RING_POSE}
          />
        ) : (
          <ImageWidget image={MOMENT_POSE[moment]} imageWidth={POSE_SIZE} imageHeight={POSE_SIZE} />
        )}
      </FlexWidget>

      {/* The last 7 days, today at the right end. Its own 8 dp above and
          below, so the letters never touch the buttons. */}
      {showStrip || showThin ? (
        <FlexWidget style={{ width: "match_parent", marginTop: 8, marginBottom: 8 }}>
          <WeekStrip
            week={data.week}
            letters={weekLetters()}
            colors={colors}
            dark={props.dark}
            onGreen={goalCard}
            thin={showThin}
          />
        </FlexWidget>
      ) : null}

      {/* Only when the widget is tall enough AND something was sold today */}
      {sellers.length > 0 ? <TopSellers sellers={sellers} colors={colors} /> : null}

      {/* The two buttons at the bottom: each opens its screen */}
      <TodayButtons colors={props.colors} dark={props.dark} onGreen={goalCard} />
    </FlexWidget>
  );
}

// Scan to sell + Utang, side by side (the big Today widget and its SARADO sign)
function TodayButtons(props: { colors: Colors; dark: boolean; onGreen: boolean }) {
  // Utang's words: purple in light (5.9 : 1 on its soft tint), but purple
  // is too dim in dark mode for small words, so dark mode uses the normal
  // text color. The purple tint and the notebook icon still say "utang".
  const utangText = accentText(props.colors.purple, props.colors, props.dark);
  return (
    <FlexWidget style={{ flexDirection: "row", width: "match_parent", flexGap: 8 }}>
      <FilledButton icon="scan" label={t("widget.scan")} link={LINKS.sell} colors={props.colors} onGreen={props.onGreen} />
      <SoftButton
        icon="utang"
        label={t("widget.utang")}
        link={LINKS.customers}
        background={props.colors.purpleBg}
        textColor={utangText}
        dark={props.dark}
      />
    </FlexWidget>
  );
}

// ─── Sarry today small (2x2) ───────────────────────────────────────────

// Heights in dp: padding, title, money, "5 sold", stock pill and the gaps,
// without the week strip. The strip's own height is added when it shows.
const SMALL_CONTENT = CARD_PADDING * 2 + 24 + 36 + 17 + 22 + 12; // 139
const SMALL_WITH_STRIP = SMALL_CONTENT + WEEK_STRIP_HEIGHT + FIT_SPARE; // 193
const SMALL_WITH_THIN = SMALL_CONTENT + WEEK_STRIP_THIN + FIT_SPARE; // 169

function TodaySmallWidget(props: { data: WidgetData | null; colors: Colors; dark: boolean; height: number; width: number }) {
  const colors = props.colors;
  const data = props.data;

  if (data === null) {
    return <OpenSarryCard colors={colors} />;
  }
  const moment = widgetMoment(data);
  if (moment === "closed") {
    return <SaradoCard size="small" colors={colors} />;
  }

  // The numbers come first: the week strip (or its thin version) when it
  // fits, THEN the awning only if there's still room above it
  const showStrip = props.height >= SMALL_WITH_STRIP;
  const showThin = !showStrip && props.height >= SMALL_WITH_THIN;
  let contentHeight = SMALL_CONTENT;
  if (showStrip) {
    contentHeight = contentHeight + WEEK_STRIP_HEIGHT;
  } else if (showThin) {
    contentHeight = contentHeight + WEEK_STRIP_THIN;
  }

  // Rows spread over the card (title, money, the week, stock), so the
  // middle is never an empty hole
  return (
    <AwningCard
      moment={moment}
      width={props.width}
      height={props.height}
      contentHeight={contentHeight}
      colors={colors}
      dark={props.dark}
      bodyStyle={{ flexDirection: "column", justifyContent: "space-between" }}
    >
      <WidgetHeader
        icon="face"
        label={t("widget.titleSmall")}
        colors={colors}
        dark={props.dark}
        rightPiece={
          data.goal > 0 ? (
            <GoalRing
              share={goalShare(data)}
              size={SMALL_RING}
              stroke={4}
              color={ringColor(moment, props.dark)}
              dark={props.dark}
              onGreen={false}
            />
          ) : undefined
        }
      />

      {/* The money, then "5 sold" under it (a 2x2 is too narrow for one row) */}
      <FlexWidget style={{ flexDirection: "column", width: "match_parent" }}>
        <WText
          text={widgetMoney(data.sales, data.hideMoney)}
          style={{ fontSize: 28, color: hex(colors.text), fontWeight: "700" }}
          maxLines={1}
        />
        <WText text={soldText(data.items)} style={{ fontSize: 13, color: hex(colors.textSoft) }} maxLines={1} />
      </FlexWidget>

      {showStrip ? <WeekStrip week={data.week} letters={weekLetters()} colors={colors} dark={props.dark} /> : null}
      {showThin ? <WeekStrip week={data.week} letters={weekLetters()} colors={colors} dark={props.dark} thin /> : null}

      <LowStockLine lowCount={data.lowCount} colors={colors} dark={props.dark} />
    </AwningCard>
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

// width too: the awning is drawn exactly as wide as the widget
export function renderSarryWidgetSmall(data: WidgetData | null, height: number, width: number): WidgetRepresentation {
  return {
    light: <TodaySmallWidget data={data} colors={lightColors} dark={false} height={height} width={width} />,
    dark: <TodaySmallWidget data={data} colors={darkColors} dark={true} height={height} width={width} />,
  };
}
