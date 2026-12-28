import * as Print from "expo-print";
import { useFocusEffect } from "expo-router";
import * as Sharing from "expo-sharing";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import BarChart, { Bar } from "@/components/BarChart";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import Money from "@/components/Money";
import {
  DaySales,
  ExpenseGroup,
  getMonthDays,
  getMonthExpenseGroups,
  getMonthOwnUse,
  getMonthTopSellers,
  getMonthTopTubo,
  getMonthTotals,
  getMonthUtang,
  getSetting,
  getShelfValue,
  MonthOwnUse,
  MonthUtang,
  ProductTubo,
  SalesTotals,
} from "@/db";
import { addMonths, daysInMonth, MonthText, monthOf, splitMonth } from "@/dateBounds";
import { dayTitle, localDateText } from "@/dates";
import { sarryAlert } from "@/dialog";
import { monthlyPdfHtml, PdfSection } from "@/monthlyPdf";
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

// Short weekday names' keys, Sunday first (the same order as Date.getDay())
const WEEKDAY_KEYS = [
  "monthly.weekdays.0", "monthly.weekdays.1", "monthly.weekdays.2", "monthly.weekdays.3",
  "monthly.weekdays.4", "monthly.weekdays.5", "monthly.weekdays.6",
] as const;

// What the screen shows for one month
type MonthData = {
  totals: SalesTotals;
  before: SalesTotals; // the month before (only its first days if this is the current month)
  days: DaySales[]; // sales per day, only days that had sales
  utang: MonthUtang; // given, collected, still owed at the end
  topSellers: ProductTubo[]; // top 5 by pieces
  topTubo: ProductTubo[]; // top 5 by tubo in pesos
  expenses: ExpenseGroup[]; // expenses per description, biggest first
  ownUse: MonthOwnUse; // kuha sa tindahan: what the family took
  shelfValue: number | null; // stock on the shelves now, at puhunan (this month only)
  storeName: string | null; // for the PDF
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
          const [totals, before, days, utang, topSellers, topTubo, expenses, ownUse] = await Promise.all([
            getMonthTotals(db, month),
            getMonthTotals(db, addMonths(month, -1), isThisMonth ? today : undefined),
            getMonthDays(db, month),
            getMonthUtang(db, month),
            getMonthTopSellers(db, month, 5),
            getMonthTopTubo(db, month, 5),
            getMonthExpenseGroups(db, month),
            getMonthOwnUse(db, month),
          ]);
          // The shelf value is TODAY's, so it only means something for this month
          const shelfValue = isThisMonth ? await getShelfValue(db) : null;
          const storeName = await getSetting(db, "store_name");
          if (!cancelled) {
            setData({
              totals: totals,
              before: before,
              days: days,
              utang: utang,
              topSellers: topSellers,
              topTubo: topTubo,
              expenses: expenses,
              ownUse: ownUse,
              shelfValue: shelfValue,
              storeName: storeName,
            });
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
        <MonthBody
          data={data}
          month={month}
          isThisMonth={isThisMonth}
          today={today}
          monthName={monthName}
          title={t("monthly.monthYear", { month: monthName(month), year: year })}
          subtitle={subtitle}
        />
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
  title: string; // "October 2026" (for the PDF)
  subtitle: string; // "The whole month (31 days)" (for the PDF)
};

// Everything under the switcher: the hero card, the 4 tiles, the day-by-day
// chart, how people paid, utang this month, the top 5 lists, expenses
function MonthBody(props: MonthBodyProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { totals, before } = props.data;
  // true while the PDF is being made (the button can't be pressed twice).
  // Hooks like useState must run on EVERY render in the same order, so this
  // sits above the early `return` for an empty month below.
  const [sharing, setSharing] = useState(false);

  // Nothing at all this month: Sarry says so instead of a screen of ₱0.00
  if (totals.sales === 0 && totals.expenses === 0 && totals.serviceCount === 0 && props.data.ownUse.pieces === 0) {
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

  // Share the month: the same numbers as a one-page PDF, then the phone's
  // share menu (Messenger, Drive, save...). `async` because making the file
  // and opening the share menu both take a moment; `await` waits for each.
  async function shareMonth() {
    setSharing(true);
    try {
      const data = props.data;
      const cash = Math.max(0, totals.pesos - totals.putOnUtang - totals.salesGcash - totals.salesMaya);
      const owedLabel = props.isThisMonth
        ? t("monthly.owedNow")
        : t("monthly.owedAtEnd", { month: props.monthName(props.month) });
      const sections: PdfSection[] = [
        {
          heading: t("monthly.pdfSummary"),
          rows: [
            { label: t("monthly.tileSales"), value: formatPeso(totals.pesos) },
            { label: t("monthly.tileTubo"), value: noPuhunan ? "-" : formatPeso(tubo) },
            { label: t("monthly.tileExpenses"), value: formatPeso(totals.expenses) },
            { label: t("monthly.tilePieces"), value: totals.items.toLocaleString("en-US") },
          ],
        },
        {
          heading: t("monthly.paidTitle"),
          rows: [
            { label: t("monthly.cash"), value: formatPeso(cash) },
            { label: "GCash", value: formatPeso(totals.salesGcash) },
            { label: "Maya", value: formatPeso(totals.salesMaya) },
            { label: t("monthly.onUtang"), value: formatPeso(totals.putOnUtang) },
          ],
        },
        {
          heading: t("monthly.utangTitle"),
          rows: [
            { label: t("monthly.utangGiven"), value: formatPeso(data.utang.given) },
            { label: t("monthly.utangCollected"), value: formatPeso(data.utang.collected) },
            { label: owedLabel, value: formatPeso(data.utang.owedAtEnd) },
          ],
        },
        {
          heading: t("monthly.topSellers"),
          rows: data.topSellers.map((row) => ({ label: row.name, value: t("monthly.pieces", { count: row.pieces }) })),
        },
        {
          heading: t("monthly.topTubo"),
          rows: data.topTubo.map((row) => ({ label: row.name, value: formatPeso(row.tubo) })),
        },
        {
          heading: t("monthly.expensesTitle"),
          rows: data.expenses.map((row) => ({ label: row.description, value: formatPeso(row.total) })),
        },
        {
          heading: t("monthly.ownUseTitle"),
          // Nothing taken = no rows, and the PDF skips a section without rows
          rows:
            data.ownUse.pieces === 0
              ? []
              : [
                  { label: t("monthly.ownUseTaken"), value: t("monthly.pieces", { count: data.ownUse.pieces }) },
                  { label: t("monthly.ownUseCost"), value: formatPeso(data.ownUse.cost) },
                ],
        },
      ];
      const html = monthlyPdfHtml({
        storeName: data.storeName ?? "Sarry",
        title: props.title,
        subtitle: props.subtitle,
        bigLabel: t("monthly.netTubo"),
        bigValue: noPuhunan ? t("monthly.addPuhunan") : formatPeso(totals.netProfit),
        bigNote: beforeHadAnything && !noPuhunan ? changeText : "",
        sections: sections,
        // "Made with Sarry on Nov 17, 2026 · For the owner's own use. Not books of accounts..."
        footer: t("monthly.pdfMade", { date: dayTitle(localDateText(new Date())) }) + " · " + t("disclaimer.monthlyPdf"),
      });
      const file = await Print.printToFileAsync({ html: html });
      await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: t("monthly.shareTitle") });
    } catch (error) {
      sarryAlert(t("monthly.shareFailed"), String(error));
    } finally {
      setSharing(false);
    }
  }

  return (
    <>
      {/* No slide-in on this screen's cards (2026-12-13): a FadeInDown that
          stopped partway left the tiles and chart half see-through with grey
          shadow rings. See vault/05 Bugs/Monthly cards stuck faded.md */}
      {/* The hero: net tubo, the change vs the month before, sales under it */}
      <View>
        <Gradient tone="green" style={styles.hero}>
          <View style={styles.heroCircle} pointerEvents="none" />
          <View style={styles.heroTop}>
            <Icon name="savings" size={18} color={colors.white} />
            <Text style={styles.heroLabel}>{t("monthly.netTubo")}</Text>
          </View>
          {noPuhunan ? (
            <Text style={styles.noTubo}>{t("monthly.addPuhunan")}</Text>
          ) : (
            <Money value={totals.netProfit} size={32} color={colors.white} countUp smallCents rememberAs="monthly" />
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
      </View>

      {/* 4 tiles, 2 per row */}
      <View style={styles.tiles}>
        <Tile label={t("monthly.tileSales")} value={formatPeso(totals.pesos)} color={colors.green} />
        <Tile label={t("monthly.tileTubo")} value={noPuhunan ? "—" : formatPeso(tubo)} color={colors.text} />
        <Tile label={t("monthly.tileExpenses")} value={formatPeso(totals.expenses)} color={colors.darkRed} />
        <Tile label={t("monthly.tilePieces")} value={totals.items.toLocaleString("en-US")} color={colors.text} />
      </View>

      <DayByDay
        days={props.data.days}
        month={props.month}
        isThisMonth={props.isThisMonth}
        today={props.today}
        monthName={props.monthName}
      />

      {totals.pesos > 0 ? <HowPaid totals={totals} /> : null}

      <UtangCard
        utang={props.data.utang}
        isThisMonth={props.isThisMonth}
        monthName={props.monthName(props.month)}
      />

      {props.data.topSellers.length > 0 ? (
        <RankCard
          title={t("monthly.topSellers")}
          rows={props.data.topSellers.map((row) => ({
            key: row.id,
            name: row.name,
            value: t("monthly.pieces", { count: row.pieces }),
          }))}
        />
      ) : null}

      {props.data.topTubo.length > 0 ? (
        <RankCard
          title={t("monthly.topTubo")}
          rows={props.data.topTubo.map((row) => ({ key: row.id, name: row.name, value: formatPeso(row.tubo) }))}
        />
      ) : null}

      {props.data.expenses.length > 0 ? (
        <RankCard
          title={t("monthly.expensesTitle")}
          valueColor={colors.darkRed}
          rows={props.data.expenses.map((row, index) => ({
            key: index,
            name: row.description,
            sub: t("monthly.expenseTimes", { count: row.count }),
            value: formatPeso(row.total),
          }))}
        />
      ) : null}

      <OwnUseCard ownUse={props.data.ownUse} />

      {/* Sales without a puhunan aren't in the tubo: say how much, so the
          tubo isn't trusted more than it should be */}
      {totals.pesosWithoutCost > 0 && !noPuhunan ? (
        <View style={styles.warning}>
          <Icon name="info-outline" size={18} color={colors.textSoft} />
          <Text style={[styles.statLine, styles.flex1]}>
            {t("monthly.noPuhunanWarning", { amount: formatPeso(totals.pesosWithoutCost) })}
          </Text>
        </View>
      ) : null}

      {/* How much money is sitting on the shelves (today's stock, so this month only) */}
      {props.data.shelfValue !== null && props.data.shelfValue > 0 ? (
        <Text style={styles.shelfLine}>{t("monthly.shelf", { amount: formatPeso(props.data.shelfValue) })}</Text>
      ) : null}

      <Button
        title={t("monthly.share")}
        cartoon="report"
        color="green"
        outline
        disabled={sharing}
        onPress={shareMonth}
        style={styles.shareButton}
      />
    </>
  );
}

type RankRow = { key: number; name: string; sub?: string; value: string };

// A short numbered list: "1  Coke Mismo    48 pcs" (top sellers, tubo, expenses)
function RankCard(props: { title: string; rows: RankRow[]; valueColor?: string }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{props.title}</Text>
      {props.rows.map((row, index) => (
        <View key={row.key} style={[styles.rankRow, index > 0 ? styles.rankDivider : null]}>
          <Text style={styles.rankNumber}>{index + 1}</Text>
          <View style={styles.flex1}>
            <Text style={styles.rankName} numberOfLines={2}>
              {row.name}
            </Text>
            {row.sub !== undefined ? <Text style={styles.flowLabel}>{row.sub}</Text> : null}
          </View>
          <Text style={[styles.rankValue, { color: props.valueColor ?? colors.text }]}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

// How people paid: one bar split by Cash / GCash / Maya / Put on utang,
// like the Report tab, with the amount and share of each under it
function HowPaid(props: { totals: SalesTotals }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const totals = props.totals;

  // Cash = what's left after utang, GCash and Maya (never below 0)
  const cash = Math.max(0, totals.pesos - totals.putOnUtang - totals.salesGcash - totals.salesMaya);
  // Only the ways really used, biggest first ("Maya 0%" says nothing)
  const parts = [
    { label: t("monthly.cash"), amount: cash, color: colors.green },
    { label: "GCash", amount: totals.salesGcash, color: colors.blue },
    { label: "Maya", amount: totals.salesMaya, color: colors.purple },
    { label: t("monthly.onUtang"), amount: totals.putOnUtang, color: colors.orange },
  ]
    .filter((part) => part.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t("monthly.paidTitle")}</Text>
      {/* Each color takes room in proportion to its amount (flex: amount) */}
      <View style={styles.flowBar}>
        {parts.map((part) => (
          <View key={part.label} style={{ flex: part.amount, backgroundColor: part.color }} />
        ))}
      </View>
      <View style={styles.flowLegend}>
        {parts.map((part) => (
          <View key={part.label} style={styles.flowItem}>
            <View style={[styles.flowDot, { backgroundColor: part.color }]} />
            <View style={styles.flex1}>
              <Text style={styles.flowLabel}>
                {part.label} · {Math.round((part.amount / totals.pesos) * 100)}%
              </Text>
              <Text style={styles.flowValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatPeso(part.amount)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// Utang this month: given vs collected, and what's still owed at the end
function UtangCard(props: { utang: MonthUtang; isThisMonth: boolean; monthName: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const utang = props.utang;

  // No utang moved this month and nobody owes: nothing worth a card
  if (utang.given === 0 && utang.collected === 0 && utang.owedAtEnd === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t("monthly.utangTitle")}</Text>
      <View style={styles.utangRow}>
        <View style={styles.flex1}>
          <Text style={styles.flowLabel}>{t("monthly.utangGiven")}</Text>
          <Text style={[styles.utangValue, { color: colors.purple }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(utang.given)}
          </Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.flowLabel}>{t("monthly.utangCollected")}</Text>
          <Text style={[styles.utangValue, { color: colors.green }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(utang.collected)}
          </Text>
        </View>
      </View>
      <View style={styles.owedLine}>
        <Text style={[styles.statLine, styles.flex1]}>
          {props.isThisMonth ? t("monthly.owedNow") : t("monthly.owedAtEnd", { month: props.monthName })}
        </Text>
        <Text style={styles.owedValue}>{formatPeso(utang.owedAtEnd)}</Text>
      </View>
    </View>
  );
}

// Kuha sa tindahan: what the family took this month, at puhunan.
// Only shown, never taken off the tubo (the note under it says so).
function OwnUseCard(props: { ownUse: MonthOwnUse }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const ownUse = props.ownUse;
  if (ownUse.pieces === 0) {
    return null;
  }
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t("monthly.ownUseTitle")}</Text>
      <View style={styles.owedLine}>
        <Text style={[styles.statLine, styles.flex1]}>{t("monthly.pieces", { count: ownUse.pieces })}</Text>
        <Text style={[styles.owedValue, { color: colors.text }]}>{formatPeso(ownUse.cost)}</Text>
      </View>
      {ownUse.piecesWithoutCost > 0 ? (
        <Text style={styles.flowLabel}>{t("monthly.ownUseNoCost", { count: ownUse.piecesWithoutCost })}</Text>
      ) : null}
      <Text style={styles.flowLabel}>{t("monthly.ownUseNote")}</Text>
    </View>
  );
}

type DayByDayProps = {
  days: DaySales[];
  month: MonthText;
  isThisMonth: boolean;
  today: number;
  monthName: (text: MonthText) => string;
};

// One bar per day of the month, then the best day, the average and the empty days
function DayByDay(props: DayByDayProps) {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  const { year, month } = splitMonth(props.month);

  // "2026-10-12" -> ₱ that day. A Map is a lookup table: get(key) -> value.
  const pesosByDay = new Map<string, number>();
  for (const row of props.days) {
    pesosByDay.set(row.day, row.pesos);
  }

  // "Sat, October 12" for day 12 of this month
  function dayName(day: number): string {
    const weekday = new Date(year, month - 1, day).getDay(); // 0 = Sunday
    return t("monthly.dayName", { weekday: t(WEEKDAY_KEYS[weekday]), month: props.monthName(props.month), day: day });
  }

  // Every day of the month gets a bar (days still to come stay a faint line)
  const bars: Bar[] = [];
  const lastDay = daysInMonth(props.month);
  let best: { day: number; pesos: number } | null = null;
  let total = 0;
  for (let day = 1; day <= lastDay; day++) {
    const key = `${props.month}-${String(day).padStart(2, "0")}`;
    const pesos = pesosByDay.get(key) ?? 0;
    total = total + pesos;
    if (pesos > 0 && (best === null || pesos > best.pesos)) {
      best = { day: day, pesos: pesos };
    }
    bars.push({
      // A number under the 1st, 8th, 15th, 22nd and 29th only: 31 numbers don't fit
      label: day % 7 === 1 ? String(day) : "",
      name: dayName(day),
      value: pesos,
      highlight: props.isThisMonth && day === props.today,
    });
  }

  // Days that already happened: all of a past month, up to today in this one
  const daysPassed = props.isThisMonth ? props.today : lastDay;
  const daysOpen = props.days.length; // days with at least one sale
  const average = daysOpen > 0 ? total / daysOpen : 0;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t("monthly.chartTitle")}</Text>
      <View style={styles.chartGap}>
        <BarChart bars={bars} many />
      </View>
      {best !== null ? (
        <View style={styles.statLines}>
          <Text style={styles.statLine}>
            {t("monthly.bestDay", { day: dayName(best.day), amount: formatPeso(best.pesos) })}
          </Text>
          <Text style={styles.statLine}>{t("monthly.average", { amount: formatPeso(average) })}</Text>
          <Text style={styles.statLine}>{t("monthly.noSaleDays", { count: daysPassed - daysOpen })}</Text>
        </View>
      ) : null}
    </View>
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
    card: {
      padding: 14,
      marginTop: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    cardTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    chartGap: {
      marginTop: 10,
    },
    statLines: {
      marginTop: 12,
      gap: 4,
    },
    statLine: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    flex1: {
      flex: 1,
    },
    flowBar: {
      flexDirection: "row",
      height: 16,
      gap: 2, // a small gap, so neighbouring colors stay apart
      borderRadius: 6,
      overflow: "hidden",
      marginTop: 12,
      backgroundColor: colors.greyBg,
    },
    flowLegend: {
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: 10,
      marginTop: 12,
    },
    flowItem: {
      width: "50%",
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6,
      paddingRight: 6,
    },
    flowDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 3,
    },
    flowLabel: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    flowValue: {
      fontSize: font(14),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
      color: colors.text,
    },
    utangRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 10,
    },
    utangValue: {
      fontSize: font(18),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
      marginTop: 2,
    },
    owedLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    owedValue: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
      color: colors.purple,
    },
    rankRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 44,
      paddingVertical: 6,
    },
    rankDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.dividerLight,
    },
    rankNumber: {
      width: 18,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    rankName: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    rankValue: {
      fontSize: font(14),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
    },
    warning: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginTop: 12,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    shelfLine: {
      marginTop: 12,
      textAlign: "center",
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    shareButton: {
      marginTop: 16,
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
