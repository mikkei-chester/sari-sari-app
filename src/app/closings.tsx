import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import Icon from "@/components/Icon";
import QuickModal from "@/components/QuickModal";
import { dayTitle, daysAgo, localDateText } from "@/dates";
import {
  DayDrawerBreakdown,
  DaySukliSummary,
  DrawerCount,
  getClosingHistory,
  getDayDrawerBreakdown,
  getDaySukliSummary,
} from "@/db";
import { clockTime } from "@/utang";
import { listFade, stackIn } from "@/motion";
import { useRemembered } from "@/peek";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The period chips: how many days back to look (null = everything)
const PERIODS = [
  { key: "closings.periodWeek" as const, days: 7 },
  { key: "closings.periodMonth" as const, days: 30 },
  { key: "closings.periodAll" as const, days: null },
];

// This file is the route "/closings": every closed day, short / over / matches.
export default function ClosingsScreen() {
  const styles = useStyles(makeStyles);
  const { colors, font } = useTheme();
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // The closings as last seen, so the page never slides in empty (null =
  // first open since the app started, still reading)
  const memory = useRemembered<DrawerCount[]>("closings");
  const closings = memory.data ?? []; // ?? = "if null, use this instead"

  async function loadClosings() {
    try {
      memory.remember(await getClosingHistory(db));
    } catch (error) {
      console.log("Couldn't load closings:", error);
      memory.remember([]); // show the screen anyway
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadClosings();
    }, [])
  );

  // The day the person tapped (null = popup closed) and what made up its expected cash
  const [openDay, setOpenDay] = useState<DrawerCount | null>(null);
  const [breakdown, setBreakdown] = useState<DayDrawerBreakdown | null>(null);
  const [sukli, setSukli] = useState<DaySukliSummary | null>(null);

  // await = wait here until the database answers, then carry on to the next line
  async function openDetail(closing: DrawerCount) {
    try {
      // "2026-11-05 23:16:00" → the first 10 characters are the date
      const found = await getDayDrawerBreakdown(db, closing.countedAt.slice(0, 10));
      setBreakdown(found);
      // The sukli lines are extra: if they fail, the popup still opens without them
      try {
        setSukli(await getDaySukliSummary(db, closing.countedAt.slice(0, 10)));
      } catch (error) {
        console.log("Couldn't load the sukli numbers:", error);
        setSukli(null);
      }
      setOpenDay(closing);
    } catch (error) {
      console.log("Couldn't load the day:", error);
    }
  }

  // Which period chip is picked (index into PERIODS). Starts on "All time" like before.
  const [periodIndex, setPeriodIndex] = useState(2);
  const days = PERIODS[periodIndex].days;

  // Keep only the closings inside the period. Dates like "2026-11-05" can be compared
  // as plain text because the biggest part (the year) comes first.
  let shownClosings = closings;
  if (days !== null) {
    const firstDay = localDateText(daysAgo(days - 1)); // 7 days = today and the 6 before
    shownClosings = closings.filter((closing) => closing.countedAt.slice(0, 10) >= firstDay);
  }

  // Add up all the short and over amounts (only for the shown days)
  let totalShort = 0;
  let totalOver = 0;
  for (const closing of shownClosings) {
    if (closing.difference < 0) {
      totalShort = totalShort - closing.difference; // difference is negative
    } else {
      totalOver = totalOver + closing.difference;
    }
  }

  // The popup's money lines, leaving out the ones that are zero
  const movements: { label: string; amount: string }[] = [];
  if (breakdown !== null) {
    if (breakdown.cashSales !== 0) {
      movements.push({ label: t("closings.cashSales"), amount: formatPeso(breakdown.cashSales) });
    }
    if (breakdown.utangPaymentsCash !== 0) {
      movements.push({ label: t("closings.utangPayments"), amount: formatPeso(breakdown.utangPaymentsCash) });
    }
    if (breakdown.servicesDrawer !== 0) {
      movements.push({ label: t("closings.services"), amount: formatPeso(breakdown.servicesDrawer) });
    }
    if (breakdown.expensesFromDrawer !== 0) {
      movements.push({ label: t("closings.expenses"), amount: `-${formatPeso(breakdown.expensesFromDrawer)}` });
    }
  }

  // First open and still reading (~0.05 s): a plain background, never
  // "No closings yet" before we know
  if (memory.data === null) {
    return <View style={styles.screen} />;
  }

  return (
    <View style={styles.screen}>
      {/* Stack in: the chips and totals rise in first, then the rows */}
      <Animated.View entering={stackIn(0)}>
      {/* Only what's really there: a red "Short: ₱0.00" looked like a problem */}
      {closings.length > 0 ? (
        <View style={styles.chipRow}>
          {PERIODS.map((period, index) => {
            const picked = index === periodIndex;
            return (
              <Pressable
                key={period.key}
                onPress={() => setPeriodIndex(index)}
                style={[styles.chip, picked ? styles.chipPicked : null]}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
              >
                <Text style={[styles.chipText, picked ? styles.chipTextPicked : null]}>{t(period.key)}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {shownClosings.length > 0 ? (
        <View style={styles.totals}>
          {totalShort > 0 ? (
            <Text style={styles.totalShort}>{t("closings.totalShort", { amount: formatPeso(totalShort) })}</Text>
          ) : null}
          {totalOver > 0 ? (
            <Text style={styles.totalOver}>{t("closings.totalOver", { amount: formatPeso(totalOver) })}</Text>
          ) : null}
          {totalShort === 0 && totalOver === 0 ? <Text style={styles.totalOver}>{t("closings.allMatched")}</Text> : null}
        </View>
      ) : null}
      </Animated.View>

      <FlatList
        data={shownClosings}
        keyExtractor={(item) => item.countedAt}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {closings.length > 0 ? t("closings.emptyPeriod") : t("closings.empty")}
          </Text>
        }
        renderItem={({ item, index }) => {
          let result = t("report.closedMatches");
          let resultStyle = styles.ok;
          if (item.difference < 0) {
            result = t("report.closedShort", { amount: formatPeso(-item.difference) });
            resultStyle = styles.short;
          } else if (item.difference > 0) {
            result = t("report.closedOver", { amount: formatPeso(item.difference) });
          }

          return (
            <Animated.View entering={listFade(index + 1)}>
            <Pressable style={styles.row} onPress={() => openDetail(item)}>
              <View style={styles.rowText}>
                {/* "2026-10-18 20:05:00" → date and time */}
                <Text style={styles.day}>{dayTitle(item.countedAt)}</Text>
                <Text style={styles.detail}>{t("closings.detail", { time: clockTime(item.countedAt) })}</Text>
              </View>
              <Text style={resultStyle}>{result}</Text>
              <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
            </Pressable>
            </Animated.View>
          );
        }}
      />

      {closings.length > 0 ? <Text style={styles.hint}>{t("closings.tapHint")}</Text> : null}

      <QuickModal
        visible={openDay !== null && breakdown !== null}
        onClose={() => setOpenDay(null)}
        transparent
        animationType="fade"
      >
        {(close) => (
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              {openDay !== null && breakdown !== null ? (
                <>
                  <Text style={styles.sheetTitle}>{dayTitle(openDay.countedAt)}</Text>

                  {/* The answer first: matches / short / over */}
                  {openDay.difference < 0 ? (
                    <Text style={styles.short}>{t("report.closedShort", { amount: formatPeso(-openDay.difference) })}</Text>
                  ) : openDay.difference > 0 ? (
                    <Text style={styles.sheetOver}>{t("report.closedOver", { amount: formatPeso(openDay.difference) })}</Text>
                  ) : (
                    <Text style={styles.ok}>{t("report.closedMatches")}</Text>
                  )}

                  {/* Only the lines that had money in them. A quiet day says so. */}
                  <View style={styles.sheetGroup}>
                    {movements.length > 0 ? (
                      movements.map((line) => (
                        <View key={line.label} style={styles.sheetRow}>
                          <Text style={styles.sheetLabel}>{line.label}</Text>
                          <Text style={styles.sheetAmount}>{line.amount}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.sheetLabel}>{t("closings.noMovement")}</Text>
                    )}
                    {/* Quiet lines, not part of the sum: only when some receipts saved the cash given */}
                    {sukli !== null && sukli.withCash > 0 ? (
                      <>
                        <View style={styles.sheetRow}>
                          <Text style={styles.sheetMuted}>
                            {t("reportDetails.handedOver")} (
                            {t("reportDetails.ofReceipts", { n: sukli.withCash, m: sukli.cashReceipts })})
                          </Text>
                          <Text style={styles.sheetMuted}>{formatPeso(sukli.handedOver)}</Text>
                        </View>
                        <View style={styles.sheetRow}>
                          <Text style={styles.sheetMuted}>
                            {t("reportDetails.sukliBack")} (
                            {t("reportDetails.ofReceipts", { n: sukli.withCash, m: sukli.cashReceipts })})
                          </Text>
                          <Text style={styles.sheetMuted}>{formatPeso(sukli.sukliBack)}</Text>
                        </View>
                      </>
                    ) : null}
                  </View>

                  <View style={styles.divider} />

                  {/* "expected" was saved without the starting change, so add it back here */}
                  <View style={styles.sheetRow}>
                    <Text style={styles.sheetLabel}>{t("closings.shouldBe")}</Text>
                    <Text style={styles.sheetAmount}>{formatPeso(openDay.expected + openDay.startingChange)}</Text>
                  </View>
                  <Text style={styles.sheetSub}>
                    {t("closings.shouldBeSum", {
                      sales: formatPeso(openDay.expected),
                      change: formatPeso(openDay.startingChange),
                    })}
                  </Text>
                  <View style={styles.sheetRow}>
                    <Text style={styles.sheetLabel}>{t("closings.counted")}</Text>
                    <Text style={styles.sheetAmount}>{formatPeso(openDay.counted)}</Text>
                  </View>

                  {/* The lines should add up to what was saved at closing. If not, say why. */}
                  {Math.abs(breakdown.total - openDay.expected) > 0.005 ? (
                    <Text style={styles.sheetWarn}>{t("closings.changedAfter")}</Text>
                  ) : null}

                  <Pressable style={styles.sheetButton} onPress={close}>
                    <Text style={styles.sheetButtonText}>{t("closings.close")}</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        )}
      </QuickModal>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    chipRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    chip: {
      minHeight: 40,
      justifyContent: "center",
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipPicked: {
      backgroundColor: colors.greenBg,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    chipTextPicked: {
      color: colors.green,
    },
    totals: {
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.yellowBg,
      marginBottom: 8,
    },
    totalShort: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.red,
    },
    totalOver: {
      fontSize: font(14),
      color: colors.textSoft,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    rowText: {
      flex: 1,
    },
    day: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
      fontFamily: fonts.label,
    },
    detail: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    ok: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.green,
    },
    short: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.red,
    },
    hint: {
      fontSize: font(12),
      color: colors.textMuted,
      textAlign: "center",
      marginTop: 4,
    },
    backdrop: {
      flex: 1,
      justifyContent: "center",
      padding: 24,
      backgroundColor: "rgba(0,0,0,0.5)",
    },
    sheet: {
      padding: 18,
      borderRadius: radius.large,
      backgroundColor: colors.card,
    },
    sheetTitle: {
      fontSize: font(18),
      fontFamily: fonts.label,
      color: colors.text,
      marginBottom: 10,
    },
    sheetOver: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    sheetGroup: {
      marginTop: 12,
    },
    sheetRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 12,
      marginBottom: 6,
    },
    sheetLabel: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    sheetMuted: {
      flex: 1,
      fontSize: font(13),
      color: colors.textMuted,
    },
    sheetAmount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      color: colors.text,
    },
    sheetSub: {
      fontSize: font(12),
      color: colors.textMuted,
      marginTop: -4,
      marginBottom: 8,
    },
    divider: {
      height: 1,
      backgroundColor: colors.textMuted,
      opacity: 0.3,
      marginVertical: 8,
    },
    sheetWarn: {
      fontSize: font(12),
      color: colors.textSoft,
      marginTop: 6,
    },
    sheetButton: {
      alignSelf: "flex-end",
      marginTop: 14,
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    sheetButtonText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.green,
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 40,
      color: colors.textSoft,
    },
  });
}
