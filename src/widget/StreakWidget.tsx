"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx): the widget
// library calls these as plain functions, and compiled code breaks there.

import { FlexWidget, ImageWidget, WidgetRepresentation } from "react-native-android-widget";

import { daysInMonth, splitMonth } from "@/dateBounds";
import i18n from "@/i18n";
import { darkColors, lightColors } from "@/theme";
import { WidgetData } from "@/widget/widgetData";
import {
  CARD_PADDING,
  cardStyle,
  Colors,
  hex,
  LINKS,
  SARRY_FACE,
  salesShade,
  shadeLevel,
  widgetMoney,
  WText,
} from "@/widget/widgetParts";

// The Calendar streak widget (4x2), after Mikkei's Hevy reference:
//   left   this month's calendar; a day you sold on is a green circle
//          (darker green = more sales), today has a ring, a day marked
//          closed is a grey circle (it doesn't break the streak)
//   right  three numbers stacked: the streak, today's sales, the month so far
// Tap = the streak page. Same data read as every other widget (widgetData.ts).

const t = i18n.t.bind(i18n);

// The 12 month names' keys in en.ts, January first (like monthly.tsx: t()
// only accepts keys it knows, and "monthly.months." + a number isn't one)
const MONTH_KEYS = [
  "monthly.months.1", "monthly.months.2", "monthly.months.3", "monthly.months.4",
  "monthly.months.5", "monthly.months.6", "monthly.months.7", "monthly.months.8",
  "monthly.months.9", "monthly.months.10", "monthly.months.11", "monthly.months.12",
] as const;

const TITLE_HEIGHT = 22; // the month name row
const LETTERS_HEIGHT = 16; // the S M T W T F S row

// One day's look on the calendar
type DayLook = {
  fill: string | null; // the circle behind the number (null = none)
  text: string;
  bold: boolean;
  ring: boolean; // today
};

function dayLook(day: string, sold: Map<string, number>, closed: Set<string>, biggest: number, data: WidgetData, colors: Colors, dark: boolean): DayLook {
  const isToday = day === data.today;
  const pesos = sold.get(day);
  if (pesos !== undefined && pesos > 0) {
    const shade = salesShade(shadeLevel(pesos, biggest), dark);
    return { fill: shade.fill, text: shade.text, bold: true, ring: isToday };
  }
  if (closed.has(day)) {
    return { fill: colors.greyBg, text: colors.textSoft, bold: false, ring: isToday };
  }
  // "2026-11-20" > "2026-11-13": dates written this way compare like words
  const future = day > data.today;
  return { fill: null, text: future ? colors.textSoft : colors.text, bold: isToday, ring: isToday };
}

// The calendar's rows: empty cells (null) up to the 1st's weekday, then the days
function calendarRows(month: string): (number | null)[][] {
  const parts = splitMonth(month); // { year, month } with month 1-12
  const firstWeekday = new Date(parts.year, parts.month - 1, 1).getDay(); // 0 = Sunday
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth(month); day++) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null); // fill the last week
  }
  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return rows;
}

// One stat on the right: the value big, its label small under it (like Hevy)
// A long value ("₱12,450") gets a smaller size, so it fits instead of
// losing its last digit ("₱1,45" on the Infinix, 2026-12-13)
function Stat(props: { value: string; label: string; colors: Colors }) {
  let size = 20;
  if (props.value.length >= 7) {
    size = 16;
  } else if (props.value.length >= 6) {
    size = 18;
  }
  return (
    <FlexWidget style={{ flexDirection: "column", width: "match_parent" }}>
      <WText
        text={props.value}
        style={{ fontSize: size, color: hex(props.colors.text), fontWeight: "700" }}
        maxLines={1}
        truncate="END"
      />
      <WText text={props.label} style={{ fontSize: 12, color: hex(props.colors.textSoft) }} maxLines={1} truncate="END" />
    </FlexWidget>
  );
}

function StreakWidget(props: { data: WidgetData | null; colors: Colors; dark: boolean; height: number; width: number }) {
  const colors = props.colors;
  const data = props.data;

  if (data === null) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ ...cardStyle(colors), justifyContent: "center", alignItems: "center" }}>
        <WText text={t("widget.open")} style={{ fontSize: 16, color: hex(colors.green), fontWeight: "600" }} />
      </FlexWidget>
    );
  }

  // The days with sales as a Map (day → pesos), and the month's biggest day
  const sold = new Map<string, number>();
  let biggest = 0;
  for (const row of data.monthDays) {
    sold.set(row.day, row.pesos);
    biggest = Math.max(biggest, row.pesos);
  }
  const closed = new Set(data.closedDays);

  const rows = calendarRows(data.month);
  // Each week row gets an equal share of the height left (between 16 and 26 dp)
  const free = props.height - CARD_PADDING * 2 - TITLE_HEIGHT - LETTERS_HEIGHT;
  let rowHeight = Math.floor(free / rows.length);
  rowHeight = Math.max(16, Math.min(26, rowHeight));
  const circle = Math.min(rowHeight - 2, 22);
  const numberSize = rowHeight < 20 ? 10 : 11;
  // The right column gets a real width: what's left after the calendar's 7
  // columns, at least 96 dp ("December" and "₱12,450" fit). Before, a 3 : 2
  // split left it too narrow ("Novembe", "₱1,45").
  const inside = props.width - CARD_PADDING * 2;
  const calendarNeeds = 7 * (circle + 4);
  const statsWidth = Math.max(96, inside - calendarNeeds - 8);

  const parts = splitMonth(data.month);
  const monthName = t(MONTH_KEYS[parts.month - 1]); // month 11 → index 10
  const letters = t("streakPage.weekdays").split(",");
  const dayPrefix = data.month + "-"; // "2026-11-"

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: LINKS.streak }}
      style={{ ...cardStyle(colors), flexDirection: "row" }}
    >
      {/* Left: the calendar */}
      <FlexWidget style={{ flex: 1, flexDirection: "column", height: "match_parent" }}>
        <FlexWidget style={{ flexDirection: "row", alignItems: "center", height: TITLE_HEIGHT, width: "match_parent" }}>
          <ImageWidget image={SARRY_FACE} imageWidth={20} imageHeight={20} />
          {/* The name sits in a box that takes the rest of the row: on its
              own, the text was measured too narrow and "November" lost its
              last letter (2026-11-18 screenshot) */}
          <FlexWidget style={{ flex: 1, marginLeft: 6 }}>
            <WText
              text={monthName}
              style={{ fontSize: 15, color: hex(colors.text), fontWeight: "700" }}
              maxLines={1}
              truncate="END"
            />
          </FlexWidget>
        </FlexWidget>

        <FlexWidget style={{ flexDirection: "row", alignItems: "center", height: LETTERS_HEIGHT, width: "match_parent" }}>
          {letters.map((letter, index) => (
            <FlexWidget key={index} style={{ flex: 1, alignItems: "center" }}>
              {/* A fixed-width box, the same as a day's circle, so every
                  column starts out the same width (see the empty cells below) */}
              <FlexWidget style={{ width: circle, alignItems: "center" }}>
                <WText text={letter} style={{ fontSize: 11, color: hex(colors.textSoft) }} />
              </FlexWidget>
            </FlexWidget>
          ))}
        </FlexWidget>

        {rows.map((week, weekIndex) => (
          <FlexWidget key={weekIndex} style={{ flexDirection: "row", alignItems: "center", height: rowHeight, width: "match_parent" }}>
            {week.map((dayNumber, index) => {
              if (dayNumber === null) {
                // An empty cell still holds an invisible box as wide as a
                // circle. Android shares the row's space out AFTER each cell's
                // own width, so an empty cell (width 0) came out narrower and
                // pushed the 29 and 30 off their S and M columns.
                return (
                  <FlexWidget key={index} style={{ flex: 1, alignItems: "center" }}>
                    <FlexWidget style={{ width: circle, height: circle }} />
                  </FlexWidget>
                );
              }
              const day = dayPrefix + String(dayNumber).padStart(2, "0"); // "2026-11-05"
              const look = dayLook(day, sold, closed, biggest, data, colors, props.dark);
              return (
                <FlexWidget key={index} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                  <FlexWidget
                    style={{
                      width: circle,
                      height: circle,
                      borderRadius: circle / 2,
                      justifyContent: "center",
                      alignItems: "center",
                      backgroundColor: look.fill !== null ? hex(look.fill) : undefined,
                      borderWidth: look.ring ? 1.5 : 0,
                      borderColor: hex(colors.text),
                    }}
                  >
                    <WText
                      text={String(dayNumber)}
                      style={{ fontSize: numberSize, color: hex(look.text), fontWeight: look.bold ? "700" : "400" }}
                    />
                  </FlexWidget>
                </FlexWidget>
              );
            })}
          </FlexWidget>
        ))}
      </FlexWidget>

      {/* Right: the three numbers, spread over the height */}
      <FlexWidget
        style={{
          width: statsWidth,
          flexDirection: "column",
          justifyContent: "space-between",
          height: "match_parent",
          marginLeft: 8,
          paddingVertical: 2,
        }}
      >
        <Stat value={t("widget.streakDays", { count: data.streak })} label={t("widget.streakLabel")} colors={colors} />
        <Stat value={widgetMoney(data.sales, data.hideMoney)} label={t("widget.streakToday")} colors={colors} />
        <Stat value={widgetMoney(data.monthTotal, data.hideMoney)} label={monthName} colors={colors} />
      </FlexWidget>
    </FlexWidget>
  );
}

export function renderStreakWidget(data: WidgetData | null, height: number, width: number): WidgetRepresentation {
  return {
    light: <StreakWidget data={data} colors={lightColors} dark={false} height={height} width={width} />,
    dark: <StreakWidget data={data} colors={darkColors} dark={true} height={height} width={width} />,
  };
}
