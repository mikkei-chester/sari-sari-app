import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// A date picker made of three spinning wheels: Day | Month | Year, like an
// alarm clock. Built from plain ScrollViews that snap to one row at a time,
// so no date-picker library is needed.
//   <DateWheel value="2026-12-20" onChange={setDate} />
// value is always a real date here ("No date" is handled by ExpiryChooser).
type DateWheelProps = {
  value: string; // "2026-12-20"
  onChange: (date: string) => void;
};

// Each row is 44 px tall and 3 rows show: the middle one is the chosen one
const ROW = 44;
const SHOWN = 3;

// Month names in the phone's short form: Jan, Feb, ...
const MONTHS: string[] = [];
for (let month = 0; month < 12; month++) {
  MONTHS.push(new Date(2026, month, 1).toLocaleDateString("en-PH", { month: "short" }));
}

// How many days a month has. Day 0 of the NEXT month = the last day of this one.
function daysIn(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate(); // month: January = 0
}

function dateText(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function DateWheel(props: DateWheelProps) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [year, monthNumber, day] = props.value.split("-").map((part) => parseInt(part, 10));
  const month = monthNumber - 1; // January = 0 from here on

  // Years: last year (a pack that already expired) up to 5 years ahead,
  // and the value's own year if it's outside that
  const thisYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = Math.min(thisYear - 1, year); y <= Math.max(thisYear + 5, year); y++) {
    years.push(y);
  }
  const days: string[] = [];
  for (let d = 1; d <= daysIn(year, month); d++) {
    days.push(String(d));
  }

  // Changing the month or year keeps the day inside the month (Jan 31 → Feb 28)
  function pick(newYear: number, newMonth: number, newDay: number) {
    const safeDay = Math.min(newDay, daysIn(newYear, newMonth));
    props.onChange(dateText(newYear, newMonth, safeDay));
  }

  return (
    <View style={styles.wheels}>
      {/* The band behind the middle row: "this is the chosen one" */}
      <View pointerEvents="none" style={styles.band} />
      <WheelColumn
        label={t("expiry.wheelDay")}
        items={days}
        index={day - 1}
        onPick={(index) => pick(year, month, index + 1)}
        flex={1}
      />
      <WheelColumn label={t("expiry.wheelMonth")} items={MONTHS} index={month} onPick={(index) => pick(year, index, day)} flex={1.3} />
      <WheelColumn
        label={t("expiry.wheelYear")}
        items={years.map(String)}
        index={years.indexOf(year)}
        onPick={(index) => pick(years[index], month, day)}
        flex={1.3}
      />
    </View>
  );
}

// ─── One wheel ────────────────────────────────────────────────────────

type WheelColumnProps = {
  label: string; // for screen readers: "Day", "Month", "Year"
  items: string[];
  index: number; // which item is chosen
  onPick: (index: number) => void;
  flex: number; // how wide, compared with the other wheels
};

function WheelColumn(props: WheelColumnProps) {
  const styles = useStyles(makeStyles);
  // useRef = a box that keeps a value between redraws without causing one.
  // scrollRef holds the ScrollView itself, so we can tell it to scroll.
  const scrollRef = useRef<ScrollView>(null);
  // The timer that waits for the spinning to stop (see onScroll)
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The chosen item changed (a chip, or another wheel shortened the month):
  // spin this wheel to it
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: props.index * ROW, animated: true });
  }, [props.index, props.items.length]);

  // Stop the waiting timer if the wheel goes away mid-spin
  useEffect(() => {
    return () => {
      if (stopTimerRef.current !== null) {
        clearTimeout(stopTimerRef.current);
      }
    };
  }, []);

  // While it spins, scroll events keep coming. 150 ms after the LAST one it
  // has stopped: the row in the middle is the pick. (Waiting this way works
  // the same for a slow drag and a fast flick, on every phone.)
  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const y = event.nativeEvent.contentOffset.y;
    if (stopTimerRef.current !== null) {
      clearTimeout(stopTimerRef.current);
    }
    stopTimerRef.current = setTimeout(() => {
      let index = Math.round(y / ROW);
      index = Math.max(0, Math.min(props.items.length - 1, index));
      if (index !== props.index) {
        props.onPick(index);
      } else {
        // Same row: just settle it neatly in the middle
        scrollRef.current?.scrollTo({ y: index * ROW, animated: true });
      }
    }, 150);
  }

  return (
    <View
      style={[styles.column, { flex: props.flex }]}
      // For screen readers: one "adjustable" thing, swipe up / down to change
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={props.label}
      accessibilityValue={{ text: props.items[props.index] }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => {
        const by = event.nativeEvent.actionName === "increment" ? 1 : -1;
        const next = props.index + by;
        if (next >= 0 && next < props.items.length) {
          props.onPick(next);
        }
      }}
    >
      <ScrollView
        ref={scrollRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        // One empty row above and below, so the first and last items can sit in the middle
        contentContainerStyle={styles.padding}
        onScroll={onScroll}
        scrollEventThrottle={32}
        // The first time it's drawn: jump (no spin) to the chosen item
        onLayout={() => scrollRef.current?.scrollTo({ y: props.index * ROW, animated: false })}
      >
        {props.items.map((item, i) => (
          <View key={item} style={styles.row}>
            <Text style={i === props.index ? styles.chosen : styles.other}>{item}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wheels: {
      flexDirection: "row",
      height: ROW * SHOWN,
      gap: 8,
    },
    band: {
      position: "absolute",
      left: 0,
      right: 0,
      top: ROW,
      height: ROW,
      borderRadius: radius.medium,
      backgroundColor: colors.greenBg,
    },
    column: {
      height: ROW * SHOWN,
    },
    padding: {
      paddingVertical: ROW,
    },
    row: {
      height: ROW,
      alignItems: "center",
      justifyContent: "center",
    },
    chosen: {
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.green,
    },
    other: {
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
  });
}
