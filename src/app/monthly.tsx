import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import EmptyState from "@/components/EmptyState";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import Money from "@/components/Money";
import { getMonthTotals, SalesTotals } from "@/db";
import { addMonths, daysInMonth, MonthText, monthOf, splitMonth } from "@/dateBounds";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Monthly report: one calendar month at a time ("‹ October 2026 ›"),
// net tubo big, compared with the month before, and 4 tiles under it.
// Spec: vault/03 Features/Monthly report.md. Only reads, never changes data.
// Counter Mode replaces the whole app, so helpers never reach this screen.

// The 12 month names' keys in en.ts, January first. Written out in full
// because t() only accepts keys it knows ("monthly.months." + a number isn't one).
// `as const` keeps each item as its exact text instead of just "string".
const MONTH_KEYS = [
  "monthly.months.1", "monthly.months.2", "monthly.months.3", "monthly.months.4",
  "monthly.months.5", "monthly.months.6", "monthly.months.7", "monthly.months.8",
  "monthly.months.9", "monthly.months.10", "monthly.months.11", "monthly.months.12",
] as const;

// What the screen shows for one month
type MonthData = {
  totals: SalesTotals;
  before: SalesTotals; // the month before (only its first days if this is the current month)
};

export default function MonthlyScreen() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);

  // The month on screen; starts at this month
  const thisMonth = monthOf(new Date());
  const [month, setMonth] = useState<MonthText>(thisMonth);
  // null until the first load is done, so nothing pops in
  const [data, setData] = useState<MonthData | null>(null);

  const isThisMonth = month === thisMonth;
  // How many days of this month have started: today's date (the 12th -> 12)
  const today = new Date().getDate();

  // The month's name: "2026-10" -> "October" (month 10 -> the 10th key, index 9)
  function monthName(text: MonthText): string {
    return t(MONTH_KEYS[splitMonth(text).month - 1]);
  }

  // Reload when the screen comes back into view and whenever the month changes
  // (`month` is in the list below, so a new month makes a new callback).
  useFocusEffect(
    useCallback(() => {
      // `cancelled` stops an old, slow load from overwriting a newer month
      let cancelled = false;
      async function load() {
        try {
          // Both months at once. For the current month, compare only the same
          // days of the month before (Oct 1–12 vs Sep 1–12): a half month
          // against a whole one would always look worse.
          const [totals, before] = await Promise.all([
            getMonthTotals(db, month),
            getMonthTotals(db, addMonths(month, -1), isThisMonth ? today : undefined),
          ]);
          if (!cancelled) {
            setData({ totals: totals, before: before });
          }
        } catch (error) {
          console.log("Monthly report load failed:", error);
        }
      }
      load();
      return () => {
        cancelled = true;
      };
    }, [db, month, isThisMonth, today])
  );

  // The arrows: one month back / forward; never past this month
  function goBack() {
    setMonth(addMonths(month, -1));
  }
  function goForward() {
    if (!isThisMonth) {
      setMonth(addMonths(month, 1));
    }
  }

  const { year } = splitMonth(month);
  const subtitle = isThisMonth
    ? t("monthly.soFar", { month: monthName(month), count: today })
    : t("monthly.wholeMonth", { count: daysInMonth(month) });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Month switcher: ‹ October 2026 › */}
      <View style={styles.switcher}>
        <Pressable
          onPress={goBack}
          style={styles.arrow}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("monthly.prevMonth")}
        >
          <Icon name="chevron-left" size={font(28)} color={colors.text} />
        </Pressable>
        <Text style={styles.monthTitle} numberOfLines={1} adjustsFontSizeToFit>
          {t("monthly.monthYear", { month: monthName(month), year: year })}
        </Text>
        <Pressable
          onPress={goForward}
          disabled={isThisMonth}
          style={styles.arrow}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("monthly.nextMonth")}
          accessibilityState={{ disabled: isThisMonth }}
        >
          <Icon name="chevron-right" size={font(28)} color={isThisMonth ? colors.disabled : colors.text} />
        </Pressable>
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>

      {data === null ? null : (
        <MonthBody data={data} month={month} isThisMonth={isThisMonth} today={today} monthName={monthName} />
      )}
    </ScrollView>
  );
}

type MonthBodyProps = {
  data: MonthData;
  month: MonthText;
  isThisMonth: boolean;
  today: number;
  monthName: (text: MonthText) => string;
};

// Everything under the switcher: the hero card and the 4 tiles
function MonthBody(props: MonthBodyProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { totals, before } = props.data;

  // Nothing at all this month: Sarry says so instead of a screen of ₱0.00
  if (totals.sales === 0 && totals.expenses === 0 && totals.serviceCount === 0) {
    return <EmptyState icon="bar-chart-outline" title={t("monthly.emptyTitle")} message={t("monthly.emptyMessage")} />;
  }

  // What we compare with: "September", or "Sep 1–12" for the current month
  const beforeMonth = addMonths(props.month, -1);
  const than = props.isThisMonth
    ? t("monthly.sameDays", { month: props.monthName(beforeMonth), day: props.today, count: props.today })
    : props.monthName(beforeMonth);
  const beforeHadAnything = before.sales > 0 || before.expenses > 0 || before.serviceCount > 0;
  // Rounded to centavos, so tiny float leftovers don't say "₱0.00 more"
  const change = Math.round((totals.netProfit - before.netProfit) * 100) / 100;

  let changeText = "";
  let changeIcon: "trending-up" | "trending-down" | "trending-flat" = "trending-flat";
  if (change > 0) {
    changeText = t("monthly.more", { amount: formatPeso(change), than: than });
    changeIcon = "trending-up";
  } else if (change < 0) {
    changeText = t("monthly.less", { amount: formatPeso(-change), than: than });
    changeIcon = "trending-down";
  } else {
    changeText = t("monthly.same", { than: than });
  }

  // Tubo before expenses = product tubo + what GCash / load services earned,
  // so the tiles add up: Tubo − Expenses = Net tubo (same as the Report)
  const tubo = Math.round((totals.profit + totals.serviceFees) * 100) / 100;
  // Sales but none with a puhunan: the tubo can't be worked out
  const noPuhunan = totals.pesos > 0 && totals.pesosWithoutCost >= totals.pesos;

  return (
    <>
      {/* The hero: net tubo, the change vs the month before, sales under it */}
      <Animated.View entering={FadeInDown.duration(260)}>
        <Gradient tone="green" style={styles.hero}>
          <View style={styles.heroCircle} pointerEvents="none" />
          <View style={styles.heroTop}>
            <Icon name="savings" size={18} color={colors.white} />
            <Text style={styles.heroLabel}>{t("monthly.netTubo")}</Text>
          </View>
          {noPuhunan ? (
            <Text style={styles.noTubo}>{t("monthly.addPuhunan")}</Text>
          ) : (
            <Money value={totals.netProfit} size={32} color={colors.white} countUp smallCents />
          )}
          {/* Only compare when the month before had something to compare with.
              An icon AND words (not color alone): green-on-green can't show red. */}
          {beforeHadAnything && !noPuhunan ? (
            <View style={styles.changePill}>
              <Icon name={changeIcon} size={16} color={colors.white} />
              <Text style={styles.changeText}>{changeText}</Text>
            </View>
          ) : null}
          <Text style={styles.heroSales}>{t("monthly.sales", { amount: formatPeso(totals.pesos) })}</Text>
        </Gradient>
      </Animated.View>

      {/* 4 tiles, 2 per row */}
      <Animated.View entering={FadeInDown.delay(60).duration(260)} style={styles.tiles}>
        <Tile label={t("monthly.tileSales")} value={formatPeso(totals.pesos)} color={colors.green} />
        <Tile label={t("monthly.tileTubo")} value={noPuhunan ? "—" : formatPeso(tubo)} color={colors.text} />
        <Tile label={t("monthly.tileExpenses")} value={formatPeso(totals.expenses)} color={colors.darkRed} />
        <Tile label={t("monthly.tilePieces")} value={totals.items.toLocaleString("en-US")} color={colors.text} />
      </Animated.View>
    </>
  );
}

// One small tile: a label and a number
function Tile(props: { label: string; value: string; color: string }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{props.label}</Text>
      <Text style={[styles.tileValue, { color: props.color }]} numberOfLines={1} adjustsFontSizeToFit>
        {props.value}
      </Text>
    </View>
  );
}

// Copies the Report tab's hero look (src/app/(tabs)/today.tsx) so both feel the same
function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 12,
      paddingBottom: 32,
    },
    switcher: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    arrow: {
      minWidth: 48,
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    monthTitle: {
      flex: 1,
      textAlign: "center",
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
    },
    subtitle: {
      textAlign: "center",
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginBottom: 10,
    },
    hero: {
      padding: 16,
      borderRadius: radius.large + 2,
      marginBottom: 12,
      overflow: "hidden",
    },
    heroCircle: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      top: -90,
      right: -70,
      backgroundColor: "rgba(255, 255, 255, 0.07)",
    },
    heroTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginBottom: 4,
    },
    heroLabel: {
      flex: 1,
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: colors.white,
      opacity: 0.9,
    },
    noTubo: {
      fontSize: font(17),
      fontFamily: fonts.label,
      color: colors.white,
      marginVertical: 6,
    },
    changePill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 6,
      marginTop: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: "rgba(0, 0, 0, 0.16)",
    },
    changeText: {
      flexShrink: 1,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    heroSales: {
      marginTop: 10,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.9,
    },
    tiles: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    tile: {
      // Two per row: each a bit under half, the gap fills the rest
      flexBasis: "48%",
      flexGrow: 1,
      minHeight: 72,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    tileLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    tileValue: {
      marginTop: 4,
      fontSize: font(18),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
    },
  });
}
