import { router, useFocusEffect } from "expo-router";
import Animated from "react-native-reanimated";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import Icon from "@/components/Icon";
import BarChart, { Bar } from "@/components/BarChart";
import Card from "@/components/Card";
import SarryIcon from "@/components/SarryIcon";
import SarrySays from "@/components/SarrySays";
import { daysAgo, daysSince, localDateText, speedDaysOf } from "@/dates";
import {
  addShoppingItem,
  getFirstSaleDate,
  getProductMovement,
  getSalesByCategory,
  getShoppingList,
  getSalesByHour,
  getSalesByWeekday,
  getSalesPerDay,
  getTopTubo,
  ProductMovement,
  ProductTubo,
} from "@/db";
import { busiestRange, busyHourBars } from "@/busyHours";
import { logSpeed } from "@/speedLog";
import { stackIn } from "@/motion";
import { fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A product that will run out soon, with how many to order
type RunningOut = {
  id: number;
  name: string;
  stock: number;
  daysLeft: number;
  order: number;
};

// A product that hasn't sold in 14 days, and the money sitting on the shelf
type SlowMover = {
  id: number;
  name: string;
  stock: number;
  tiedUp: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// This file is the route "/insights": analytics and simple forecasting.
// Every number comes from the sales already saved; nothing is guessed by hand.
export default function InsightsScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState(false);
  const [historyDays, setHistoryDays] = useState(0); // days since the first sale
  const [thisWeek, setThisWeek] = useState(0); // sales, last 7 days
  const [lastWeek, setLastWeek] = useState(0); // sales, the 7 days before that
  const [runningOut, setRunningOut] = useState<RunningOut[]>([]);
  const [slowMovers, setSlowMovers] = useState<SlowMover[]>([]);
  const [weekdayBars, setWeekdayBars] = useState<Bar[]>([]);
  const [hourBars, setHourBars] = useState<Bar[]>([]);
  const [categories, setCategories] = useState<{ category: string; pesos: number }[]>([]);
  // The 5 products that made the most tubo in the last 30 days
  const [topTubo, setTopTubo] = useState<ProductTubo[]>([]);
  // The weekday that sells the most (for Sarry's bubble), -1 = not known yet
  const [bestWeekday, setBestWeekday] = useState(-1);
  // The products already on the shopping list (not bought yet): id → how many.
  // A product that's here shows "On list ×12" instead of the button, so we
  // never change a quantity Mikkei already set on the list.
  const [onList, setOnList] = useState<Record<number, number>>({});

  // Put a running-out product on the shopping list, with the amount we suggest.
  // await = wait for the database to finish before showing "On list".
  async function addToList(item: RunningOut) {
    try {
      await addShoppingItem(db, item.name, item.order, item.id);
      setOnList({ ...onList, [item.id]: item.order });
    } catch (error) {
      console.log("Couldn't add to the shopping list:", error);
      Alert.alert(t("insightsScreen.addFailed"));
    }
  }

  async function loadInsights() {
    const started = Date.now(); // load time → the Expo terminal
    try {
      // Ask for everything at once (Promise.all), then wait for all of it.
      // Before, each read waited for the one before it to finish (8 in a
      // row), so the page took about 8 times one read to appear.
      const [first, perDay, movement, shoppingList, byWeekday, byHour, byCategory, tubo] = await Promise.all([
        getFirstSaleDate(db), // how much history there is (forecasts need about a week)
        getSalesPerDay(db, 14),
        getProductMovement(db),
        getShoppingList(db),
        getSalesByWeekday(db),
        getSalesByHour(db),
        getSalesByCategory(db),
        getTopTubo(db, 30, 5), // what actually makes money, not just what sells
      ]);
      const history = first !== null ? daysSince(first) : 0;

      // ── This week vs last week ──
      let week = 0;
      let weekBefore = 0;
      for (const day of perDay) {
        // Days 0–6 ago = this week; 7–13 ago = the week before
        if (day.day >= localDateText(daysAgo(6))) {
          week = week + day.pesos;
        } else {
          weekBefore = weekBefore + day.pesos;
        }
      }

      // ── What's already on the shopping list (still to buy) ──
      const listed: Record<number, number> = {};
      for (const entry of shoppingList) {
        if (entry.productId !== null && !entry.checked) {
          listed[entry.productId] = entry.quantity;
        }
      }

      // ── Best days of the week (average per day) ──
      const dayBars: Bar[] = [];
      let bestDay = -1;
      let bestAverage = 0;
      for (let weekday = 0; weekday < 7; weekday++) {
        const found = byWeekday.find((w) => w.weekday === weekday);
        const average = found !== undefined && found.days > 0 ? found.pesos / found.days : 0;
        if (average > bestAverage) {
          bestAverage = average;
          bestDay = weekday;
        }
        dayBars.push({ label: WEEKDAYS[weekday], value: Math.round(average), highlight: false });
      }
      if (bestDay >= 0) {
        dayBars[bestDay].highlight = true; // the best day in dark green
      }

      // Now show it all together: one redraw
      setHistoryDays(history);
      setThisWeek(week);
      setLastWeek(weekBefore);
      // Running out soon: the selling speed uses the last 14 days, or fewer if the app is newer
      setRunningOut(findRunningOut(movement, speedDaysOf(history)));
      setOnList(listed);
      // "Hasn't sold in 14 days" only means something after a week of history
      setSlowMovers(history >= 7 ? findSlowMovers(movement) : []);
      setWeekdayBars(dayBars);
      setBestWeekday(bestDay);
      setHourBars(busyHourBars(byHour)); // the same 2-hour blocks as the Report
      setCategories(byCategory);
      setTopTubo(tubo);
      logSpeed("insights", Date.now() - started);
    } catch (error) {
      console.log("Couldn't load insights:", error);
    }
    setLoaded(true);
  }

  useFocusEffect(
    useCallback(() => {
      loadInsights();
    }, [])
  );

  // Still reading (a moment): nothing yet, then the cards stack in
  if (!loaded) {
    return null;
  }

  // ── The forecast: next 7 days ≈ the average day of the last 7 days × 7 ──
  const daysCounted = Math.max(1, Math.min(7, historyDays));
  const averagePerDay = thisWeek / daysCounted;
  const forecast = averagePerDay * 7;
  // Up or down compared with the week before: only after 14 days, so it always
  // compares 7 days with 7 days (not with the few days the store had before)
  const trend = historyDays >= 14 && lastWeek > 0 ? ((thisWeek - lastWeek) / lastWeek) * 100 : null;

  // Under a week of sales the forecast is a rough guess: show it quietly
  const thin = historyDays < 7;
  const forecastText = thin ? colors.text : colors.white;

  // A "best day" needs 3 weekdays with sales, the same as its chart
  const enoughDays = filledBars(weekdayBars) >= 3;

  // For the category bars: the biggest category = a full-width bar
  let biggestCategory = 1;
  let categoryTotal = 0;
  let noCategoryPesos = 0;
  for (const c of categories) {
    biggestCategory = Math.max(biggestCategory, c.pesos);
    categoryTotal = categoryTotal + c.pesos;
    if (c.category === "No category") {
      noCategoryPesos = c.pesos;
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Animated.View entering={stackIn(0)}>
      {/* Sarry with her magnifying glass: what she found */}
      <SarrySays
        pose="investigating"
        size={52}
        kind="think"
        title={
          trend === null
            ? undefined // no title: only the line below, or she says it twice
            : trend >= 0
              ? t("sarrySays.insightsUp", { percent: Math.round(trend) })
              : t("sarrySays.insightsDown", { percent: Math.round(-trend) })
        }
        text={enoughDays ? t("sarrySays.insightsBestDay", { day: WEEKDAYS[bestWeekday] }) : t("sarrySays.insightsSame")}
      />
      </Animated.View>
      <Animated.View entering={stackIn(1)}>
      {/* ── Running out soon (first: it's the one card you can act on) ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.runningOut")}</Text>
        <Text style={styles.hint}>{t("insightsScreen.runningOutHint")}</Text>
        {runningOut.length === 0 ? (
          <Text style={styles.empty}>{t("insightsScreen.nothingRunsOut")}</Text>
        ) : (
          runningOut.map((item) => (
            <Pressable
              key={item.id}
              style={styles.row}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
              accessibilityRole="button"
            >
              {/* Name on top, then what to do about it in plain words */}
              <View style={styles.rowText}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.rowSub}>
                  {item.order > 0
                    ? t("insightsScreen.runningOutRow", { left: item.stock, order: item.order })
                    : t("insightsScreen.runningOutRowEnough", { left: item.stock })}
                </Text>
              </View>
              {/* Red = 3 days or less, orange = a few more days */}
              <Text style={[styles.pill, item.daysLeft < 3 ? styles.pillRed : styles.pillOrange]}>
                {item.daysLeft < 1
                  ? t("insightsScreen.dayToday")
                  : Math.floor(item.daysLeft) === 1
                    ? t("insightsScreen.dayOne")
                    : t("insightsScreen.dayMany", { count: Math.floor(item.daysLeft) })}
              </Text>
              {/* Nothing to buy = no button */}
              {item.order > 0 ? (
                onList[item.id] !== undefined ? (
                  // Already on the list: show how many, and tap to open the list
                  <Pressable
                    style={styles.listDone}
                    onPress={() => router.push("/shopping-list")}
                    accessibilityRole="button"
                    accessibilityLabel={t("insightsScreen.openList")}
                    hitSlop={6}
                  >
                    <SarryIcon name="shopping-list" size={18} />
                    <Text style={styles.listDoneText}>{t("insightsScreen.onList", { count: onList[item.id] })}</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.listButton}
                    onPress={() => addToList(item)}
                    accessibilityRole="button"
                    accessibilityLabel={t("insightsScreen.addToList")}
                    hitSlop={6}
                  >
                    <SarryIcon name="shopping-list" size={18} />
                    <Text style={styles.listButtonText}>{t("insightsScreen.list")}</Text>
                  </Pressable>
                )
              ) : null}
            </Pressable>
          ))
        )}
      </Card>
      </Animated.View>

      <Animated.View entering={stackIn(2)}>
      {/* ── Forecast: quiet gray while it's still a guess, blue after a week of sales ── */}
      <View style={[styles.forecastCard, thin ? styles.forecastCardThin : null]}>
        <View style={styles.forecastTop}>
          <Text style={[styles.forecastLabel, { color: forecastText }]}>{t("insightsScreen.forecastLabel")}</Text>
          {thin ? <Text style={styles.learningTag}>{t("insightsScreen.stillLearning")}</Text> : null}
        </View>
        <Text style={[styles.forecast, { color: forecastText }]}>≈ {formatPeso(forecast)}</Text>
        <Text style={[styles.forecastSub, { color: forecastText }]}>
          {daysCounted === 1
            ? t("insightsScreen.forecastDaily1", { amount: formatPeso(averagePerDay) })
            : t("insightsScreen.forecastDailyMany", { amount: formatPeso(averagePerDay), count: daysCounted })}
        </Text>
        {trend !== null ? (
          <View style={[styles.trendPill, thin ? styles.trendPillThin : null]}>
            <Icon name={trend >= 0 ? "trending-up" : "trending-down"} size={14} color={forecastText} />
            <Text style={[styles.trendText, { color: forecastText }]}>
              {t("insightsScreen.trendVsLastWeek", {
                percent: (trend >= 0 ? "+" : "") + Math.round(trend),
              })}
            </Text>
          </View>
        ) : null}
        {thin ? (
          <Text style={[styles.forecastSub, { color: forecastText }]}>{t("insightsScreen.moreAccurate")}</Text>
        ) : null}
      </View>
      </Animated.View>

      <Animated.View entering={stackIn(3)}>
      {/* ── Best days of the week ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("report.bestDaysTitle")}</Text>
        {enoughDays ? (
          <Text style={styles.chartLine}>
            {t("report.bestDayLine", { day: WEEKDAYS[bestWeekday], amount: formatPeso(weekdayBars[bestWeekday].value) })}
          </Text>
        ) : null}
        {/* "Tap a bar" only once there are bars to tap */}
        <Text style={styles.hint}>
          {enoughDays ? t("report.bestDaysHint") : t("report.bestDaysHintNoBars")}
        </Text>
        {/* One lonely bar says nothing: draw the chart once 3 days have sales */}
        {enoughDays ? (
          <View style={styles.chart}>
            <BarChart bars={weekdayBars} height={90} />
          </View>
        ) : (
          <Text style={styles.empty}>{t("insightsScreen.thinChart")}</Text>
        )}
      </Card>
      </Animated.View>

      <Animated.View entering={stackIn(4)}>
      {/* ── Busy hours ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("report.busyHours")}</Text>
        {/* The busiest time needs the same 3 bars as its chart */}
        {filledBars(hourBars) >= 3 && busiestRange(hourBars) !== null ? (
          <Text style={styles.chartLine}>{t("report.busiestLine", { range: busiestRange(hourBars) ?? "" })}</Text>
        ) : null}
        <Text style={styles.hint}>
          {filledBars(hourBars) >= 3 ? t("report.busyHint") : t("report.busyHintNoBars")}
        </Text>
        {filledBars(hourBars) >= 3 ? (
          <View style={styles.chart}>
            <BarChart bars={hourBars} height={80} money={false} />
          </View>
        ) : (
          <Text style={styles.empty}>{t("insightsScreen.thinChart")}</Text>
        )}
      </Card>
      </Animated.View>

      <Animated.View entering={stackIn(5)}>
      {/* ── Sales by category ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.byCategory")}</Text>
        <Text style={styles.hint}>{t("insightsScreen.last30")}</Text>
        {categories.length === 0 ? (
          <Text style={styles.empty}>{t("insightsScreen.noSales")}</Text>
        ) : (
          categories.map((c) => (
            <View key={c.category} style={styles.categoryRow}>
              <View style={styles.categoryTop}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {c.category}
                </Text>
                {/* Its share of all the category sales, then the amount */}
                <Text style={styles.categoryPercent}>{Math.round((c.pesos / categoryTotal) * 100)}%</Text>
                <Text style={styles.categoryPesos}>{formatPeso(c.pesos)}</Text>
              </View>
              {/* A bar as wide as this category's share of the biggest one */}
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(c.pesos / biggestCategory) * 100}%` }]} />
              </View>
            </View>
          ))
        )}
        {/* When most sales have no category, the chart can't help: say what to do */}
        {categoryTotal > 0 && noCategoryPesos / categoryTotal >= 0.5 ? (
          <Text style={styles.nudge}>{t("insightsScreen.sortCategories")}</Text>
        ) : null}
      </Card>
      </Animated.View>

      <Animated.View entering={stackIn(6)}>
      {/* ── Most tubo ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.mostTubo")}</Text>
        <Text style={styles.hint}>{t("insightsScreen.tuboHint")}</Text>
        {topTubo.length === 0 ? (
          <Text style={styles.empty}>{t("insightsScreen.addPuhunan")}</Text>
        ) : (
          topTubo.map((item) => (
            <Pressable
              key={item.id}
              style={styles.row}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
              accessibilityRole="button"
            >
              <Text style={styles.rowName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.small}>{t("insightsScreen.soldCount", { count: item.pieces })}</Text>
              <Text style={styles.order}>{formatPeso(item.tubo)}</Text>
              <Icon name="chevron-right" size={18} color={colors.textMuted} />
            </Pressable>
          ))
        )}
        {/* One product alone looks lonely: tell how to fill the list */}
        {topTubo.length === 1 ? <Text style={styles.nudge}>{t("insightsScreen.tuboMore")}</Text> : null}
      </Card>
      </Animated.View>

      <Animated.View entering={stackIn(7)}>
      {/* ── Slow movers: "no sales in 2 weeks" means nothing in the first week, so the card waits ── */}
      {historyDays >= 7 ? (
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.slow")}</Text>
        <Text style={styles.hint}>{t("insightsScreen.slowHint")}</Text>
        {slowMovers.length === 0 ? (
          <Text style={styles.empty}>{t("insightsScreen.allSell")}</Text>
        ) : (
          slowMovers.map((item) => (
            <Pressable
              key={item.id}
              style={styles.row}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
              accessibilityRole="button"
            >
              <Text style={styles.rowName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.small}>{t("insightsScreen.leftCount", { count: item.stock })}</Text>
              <Text style={styles.order}>{formatPeso(item.tiedUp)}</Text>
              <Icon name="chevron-right" size={18} color={colors.textMuted} />
            </Pressable>
          ))
        )}
      </Card>
      ) : null}
      </Animated.View>
    </ScrollView>
  );
}

// How many bars have something in them (a bar with 0 is just an empty slot)
function filledBars(bars: Bar[]): number {
  let count = 0;
  for (const bar of bars) {
    if (bar.value > 0) {
      count = count + 1;
    }
  }
  return count;
}

// "6a", "12p", "3p" …
function hourLabel(hour: number): string {
  if (hour === 12) {
    return "12p";
  }
  return hour < 12 ? `${hour}a` : `${hour - 12}p`;
}

// Products that run out within 7 days at their current selling speed.
//   speed     = pieces sold ÷ days  (e.g. 28 sold in 14 days = 2 a day)
//   daysLeft  = stock ÷ speed       (10 left ÷ 2 a day = 5 days)
//   order     = a week's worth + the low-stock level − what's still there
function findRunningOut(movement: ProductMovement[], speedDays: number): RunningOut[] {
  const list: RunningOut[] = [];
  for (const p of movement) {
    if (!p.trackStock || p.sold14 === 0) {
      continue; // loose items, or nothing sold: no speed to work with
    }
    const perDay = p.sold14 / speedDays;
    const daysLeft = p.stock / perDay;
    if (daysLeft <= 7) {
      const order = Math.max(0, Math.ceil(perDay * 7) + p.lowStockLevel - p.stock);
      list.push({ id: p.id, name: p.name, stock: p.stock, daysLeft: daysLeft, order: order });
    }
  }
  // The ones running out first at the top
  list.sort((a, b) => a.daysLeft - b.daysLeft);
  return list;
}

// Products with stock that didn't sell at all in 14 days.
// tiedUp = the money in them (puhunan if known, else the selling price).
function findSlowMovers(movement: ProductMovement[]): SlowMover[] {
  const list: SlowMover[] = [];
  for (const p of movement) {
    if (p.trackStock && p.stock > 0 && p.sold14 === 0) {
      const each = p.cost !== null ? p.cost : p.price;
      list.push({ id: p.id, name: p.name, stock: p.stock, tiedUp: each * p.stock });
    }
  }
  // The most money sitting still at the top
  list.sort((a, b) => b.tiedUp - a.tiedUp);
  return list;
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 12,
      paddingBottom: 32,
    },
    forecastCard: {
      padding: 16,
      borderRadius: radius.large,
      backgroundColor: colors.blue,
      marginBottom: 10,
    },
    forecastCardThin: {
      backgroundColor: colors.greyBg,
    },
    forecastTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    learningTag: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textMuted,
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.dividerLight,
    },
    trendPillThin: {
      backgroundColor: colors.dividerLight,
    },
    forecastLabel: {
      fontSize: font(11),
      fontFamily: fonts.label,
      letterSpacing: 1,
      color: colors.white,
      opacity: 0.9,
    },
    forecast: {
      fontSize: font(30),
      fontFamily: fonts.money,
      color: colors.white,
      marginTop: 2,
    },
    forecastSub: {
      fontSize: font(12),
      color: colors.white,
      opacity: 0.85,
      marginTop: 2,
    },
    trendPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      marginTop: 8,
      paddingVertical: 4,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.2)",
    },
    trendText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.white,
    },
    cardTitle: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    chartLine: {
      marginTop: 2,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    hint: {
      fontSize: font(12),
      color: colors.textMuted,
      marginBottom: 8,
    },
    empty: {
      fontSize: font(14),
      color: colors.textSoft,
    },
    chart: {
      marginTop: 4,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.dividerLight,
    },
    rowName: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    rowText: {
      flex: 1,
    },
    rowSub: {
      fontSize: font(12),
      color: colors.textMuted,
      marginTop: 1,
    },
    categoryPercent: {
      width: 44,
      textAlign: "right",
      fontSize: font(13),
      color: colors.textMuted,
    },
    listButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.blue,
    },
    listButtonText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    listDone: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      paddingVertical: 4,
      paddingHorizontal: 8,
    },
    listDoneText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
    },
    nudge: {
      marginTop: 6,
      fontSize: font(13),
      color: colors.textSoft,
    },
    pill: {
      fontSize: font(12),
      fontFamily: fonts.label,
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 999,
      overflow: "hidden",
    },
    pillRed: {
      color: colors.red,
      backgroundColor: colors.redBg,
    },
    pillOrange: {
      color: colors.orange,
      backgroundColor: colors.yellowBg,
    },
    order: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.blue,
      minWidth: 70,
      textAlign: "right",
    },
    small: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    categoryRow: {
      marginBottom: 8,
    },
    categoryTop: {
      flexDirection: "row",
      alignItems: "center",
    },
    categoryPesos: {
      minWidth: 84,
      textAlign: "right",
      fontSize: font(14),
      fontFamily: fonts.money,
      color: colors.text,
    },
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.greyBg,
      marginTop: 4,
    },
    fill: {
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.green,
    },
  });
}
