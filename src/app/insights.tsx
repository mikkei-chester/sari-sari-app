import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import Icon from "@/components/Icon";
import BarChart, { Bar } from "@/components/BarChart";
import Card from "@/components/Card";
import SarrySays from "@/components/SarrySays";
import { daysAgo, daysSince, localDateText, speedDaysOf } from "@/dates";
import {
  getFirstSaleDate,
  getProductMovement,
  getSalesByCategory,
  getSalesByHour,
  getSalesByWeekday,
  getSalesPerDay,
  getTopTubo,
  ProductMovement,
  ProductTubo,
} from "@/db";
import { busiestRange, busyHourBars } from "@/busyHours";
import { logSpeed } from "@/speedLog";
import { fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A product that will run out soon, with how many to order
type RunningOut = {
  id: number;
  name: string;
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

  async function loadInsights() {
    const started = Date.now(); // load time → the Expo terminal
    try {
      // How much history there is (forecasts need about a week)
      const first = await getFirstSaleDate(db);
      const history = first !== null ? daysSince(first) : 0;
      setHistoryDays(history);

      // ── This week vs last week ──
      const perDay = await getSalesPerDay(db, 14);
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
      setThisWeek(week);
      setLastWeek(weekBefore);

      // ── Running out soon / slow movers ──
      const movement = await getProductMovement(db);
      // The selling speed uses the last 14 days, or fewer if the app is newer
      const speedDays = speedDaysOf(history);
      setRunningOut(findRunningOut(movement, speedDays));
      // "Hasn't sold in 14 days" only means something after a week of history
      setSlowMovers(history >= 7 ? findSlowMovers(movement) : []);

      // ── Best days of the week (average per day) ──
      const byWeekday = await getSalesByWeekday(db);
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
      setWeekdayBars(dayBars);
      setBestWeekday(bestDay);

      // ── Busy hours: the same 2-hour blocks as the Report ──
      setHourBars(busyHourBars(await getSalesByHour(db)));

      // ── Sales by category ──
      setCategories(await getSalesByCategory(db));

      // ── Most tubo: what actually makes money, not just what sells ──
      setTopTubo(await getTopTubo(db, 30, 5));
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

  if (!loaded) {
    return null;
  }

  // ── The forecast: next 7 days ≈ the average day of the last 7 days × 7 ──
  const daysCounted = Math.max(1, Math.min(7, historyDays));
  const averagePerDay = thisWeek / daysCounted;
  const forecast = averagePerDay * 7;
  // Up or down compared with the week before (only if there was one)
  const trend = lastWeek > 0 ? ((thisWeek - lastWeek) / lastWeek) * 100 : null;

  // For the category bars: the biggest category = a full-width bar
  let biggestCategory = 1;
  let categoryTotal = 0;
  for (const c of categories) {
    biggestCategory = Math.max(biggestCategory, c.pesos);
    categoryTotal = categoryTotal + c.pesos;
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      {/* Sarry with her magnifying glass: what she found */}
      <SarrySays
        pose="investigating"
        kind="think"
        title={
          trend === null
            ? t("sarrySays.insightsSame")
            : trend >= 0
              ? t("sarrySays.insightsUp", { percent: Math.round(trend) })
              : t("sarrySays.insightsDown", { percent: Math.round(-trend) })
        }
        text={bestWeekday >= 0 ? t("sarrySays.insightsBestDay", { day: WEEKDAYS[bestWeekday] }) : t("sarrySays.insightsSame")}
      />
      {/* ── Forecast ── */}
      <View style={styles.forecastCard}>
        <Text style={styles.forecastLabel}>NEXT 7 DAYS (FORECAST)</Text>
        <Text style={styles.forecast}>≈ {formatPeso(forecast)}</Text>
        <Text style={styles.forecastSub}>
          about {formatPeso(averagePerDay)} a day, like the last {daysCounted} day
          {daysCounted === 1 ? "" : "s"}
        </Text>
        {trend !== null ? (
          <View style={styles.trendPill}>
            <Icon
              name={trend >= 0 ? "trending-up" : "trending-down"}
              size={14}
              color={colors.white}
            />
            <Text style={styles.trendText}>
              {trend >= 0 ? "+" : ""}
              {Math.round(trend)}% vs last week
            </Text>
          </View>
        ) : null}
        {historyDays < 7 ? (
          <Text style={styles.forecastSub}>{t("insightsScreen.moreAccurate")}</Text>
        ) : null}
      </View>

      {/* ── Running out soon ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.runningOut")}</Text>
        <Text style={styles.hint}>At the speed they sold in the last 2 weeks · order enough for a week</Text>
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
              <Text style={styles.rowName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.pill, item.daysLeft < 2 ? styles.pillRed : styles.pillOrange]}>
                {item.daysLeft < 1 ? "today" : Math.floor(item.daysLeft) === 1 ? "1 day" : `${Math.floor(item.daysLeft)} days`}
              </Text>
              <Text style={styles.order}>order {item.order}</Text>
            </Pressable>
          ))
        )}
      </Card>

      {/* ── Best days of the week ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("report.bestDaysTitle")}</Text>
        {bestWeekday >= 0 ? (
          <Text style={styles.chartLine}>
            {t("report.bestDayLine", { day: WEEKDAYS[bestWeekday], amount: formatPeso(weekdayBars[bestWeekday].value) })}
          </Text>
        ) : null}
        <Text style={styles.hint}>{t("report.bestDaysHint")}</Text>
        <View style={styles.chart}>
          <BarChart bars={weekdayBars} height={90} />
        </View>
      </Card>

      {/* ── Busy hours ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("report.busyHours")}</Text>
        {busiestRange(hourBars) !== null ? (
          <Text style={styles.chartLine}>{t("report.busiestLine", { range: busiestRange(hourBars) ?? "" })}</Text>
        ) : null}
        <Text style={styles.hint}>{t("report.busyHint")}</Text>
        <View style={styles.chart}>
          <BarChart bars={hourBars} height={80} money={false} />
        </View>
      </Card>

      {/* ── Sales by category ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.byCategory")}</Text>
        <Text style={styles.hint}>Last 30 days</Text>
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
                <Text style={styles.small}>{Math.round((c.pesos / categoryTotal) * 100)}%</Text>
                <Text style={styles.categoryPesos}>{formatPeso(c.pesos)}</Text>
              </View>
              {/* A bar as wide as this category's share of the biggest one */}
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(c.pesos / biggestCategory) * 100}%` }]} />
              </View>
            </View>
          ))
        )}
      </Card>

      {/* ── Most tubo ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.mostTubo")}</Text>
        <Text style={styles.hint}>Profit per product, last 30 days · only sales with a puhunan</Text>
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
              <Text style={styles.small}>{item.pieces} sold</Text>
              <Text style={styles.order}>{formatPeso(item.tubo)}</Text>
            </Pressable>
          ))
        )}
      </Card>

      {/* ── Slow movers ── */}
      <Card>
        <Text style={styles.cardTitle}>{t("insightsScreen.slow")}</Text>
        <Text style={styles.hint}>No sales in 2 weeks · money sitting on the shelf</Text>
        {historyDays < 7 ? (
          <Text style={styles.empty}>{t("insightsScreen.afterWeek")}</Text>
        ) : slowMovers.length === 0 ? (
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
              <Text style={styles.small}>{item.stock} left</Text>
              <Text style={styles.order}>{formatPeso(item.tiedUp)}</Text>
            </Pressable>
          ))
        )}
      </Card>
    </ScrollView>
  );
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
      list.push({ id: p.id, name: p.name, daysLeft: daysLeft, order: order });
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
