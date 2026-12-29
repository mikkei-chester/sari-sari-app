import { Href, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";

import {
  DrawerCount,
  getDrawerStart,
  getLastStartingChange,
  getSetting,
  getSalesByProduct,
  getSalesTotals,
  getSalesPerDay,
  getDaySukliSummary,
  DaySukliSummary,
  getTodayDrawerCount,
  ProductSales,
  saveDrawerCount,
  setDrawerStart,
  SalesTotals,
  getWalletBalances,
  WalletBalance,
} from "@/db";
import Animated from "react-native-reanimated";
import { listFade } from "@/motion";

import EmptyState from "@/components/EmptyState";
import BarChart, { Bar } from "@/components/BarChart";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Money from "@/components/Money";
import Button from "@/components/Button";
import KeyboardSafe from "@/components/KeyboardSafe";
import ScreenTip, { useTipShowing } from "@/components/ScreenTip";
import SarrySays from "@/components/SarrySays";
import Sheet from "@/components/Sheet";
import SlidingSegment from "@/components/SlidingSegment";
import CheckDraw from "@/components/CheckDraw";
import DayClosedShutter from "@/components/DayClosedShutter";
import WalletTiles from "@/components/WalletTiles";
import { pickTomorrowTip, TomorrowTip } from "@/tomorrowTip";
import { getStreak } from "@/streak";
import Chevron from "@/components/Chevron";
import QuickModal from "@/components/QuickModal";
import RippleRing from "@/components/RippleRing";
import Shake from "@/components/Shake";
import { clockTime, localDateText } from "@/dates";
import { logSpeed } from "@/speedLog";
import { cardShadow, fonts, formatPeso, parsePeso, radius, tabBarClearance } from "@/theme";
import { MAX_CONTENT_WIDTH } from "@/screenSize";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert, sarryError } from "@/dialog";

// One line of a receipt-style list: label on the left, amount on the right.
// A small component used only on this screen.
type LineProps = {
  label: string;
  amount: number;
  sign?: "+" | "−"; // optional: show + or − in front of the amount
  total?: boolean; // optional: the bold "=" line at the bottom
};

function Line(props: LineProps) {
  const styles = useStyles(makeStyles);
  // Below ₱0 (a big cash-out) turns the sign around: "− ₱1,240.00", not "+ −₱1,240.00"
  let sign = props.sign;
  let amount = props.amount;
  if (sign !== undefined && amount < 0) {
    sign = sign === "+" ? "−" : "+";
    amount = -amount;
  }
  return (
    <View style={props.total ? styles.totalLine : styles.line}>
      <Text style={props.total ? styles.lineLabelTotal : styles.lineLabel}>{props.label}</Text>
      <Text style={props.total ? styles.lineAmountTotal : styles.lineAmount}>
        {sign !== undefined ? sign + " " : ""}
        {formatPeso(amount)}
      </Text>
    </View>
  );
}

// Two muted lines about sukli (only for looking, never part of the sum).
// Shows nothing when no receipt saved how much the customer gave.
function SukliNotes(props: { summary: DaySukliSummary | null }) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  if (props.summary === null || props.summary.withCash === 0) {
    return null;
  }
  const counts = t("reportDetails.ofReceipts", { n: props.summary.withCash, m: props.summary.cashReceipts });
  return (
    <View style={styles.sukliNotes}>
      <View style={styles.line}>
        <Text style={styles.sukliText}>
          {t("reportDetails.handedOver")} ({counts})
        </Text>
        <Text style={styles.sukliText}>{formatPeso(props.summary.handedOver)}</Text>
      </View>
      <View style={styles.line}>
        <Text style={styles.sukliText}>
          {t("reportDetails.sukliBack")} ({counts})
        </Text>
        <Text style={styles.sukliText}>{formatPeso(props.summary.sukliBack)}</Text>
      </View>
    </View>
  );
}

// This file is the route "/today": the sales report (today or the last 7 days).
// How long after a popup shows before the keyboard can open (ms)
const KEYBOARD_WAIT_MS = 100;

export default function TodayScreen() {
  const { colors, font, simpleMode, sarryOn } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // 1 = today, 7 = the last 7 days, 30 = the last 30 days (today included)
  const [days, setDays] = useState(1);
  const [totals, setTotals] = useState<SalesTotals | null>(null);
  // Today's sukli numbers (null = not today, or not loaded)
  const [sukli, setSukli] = useState<DaySukliSummary | null>(null);
  const [byProduct, setByProduct] = useState<ProductSales[]>([]);
  // The last 7 days' best-sellers (loaded on Today only): shown while today has no sales
  const [weekProducts, setWeekProducts] = useState<ProductSales[]>([]);
  // Close the day: today's last closing count (null = not closed yet),
  // whether the form is open, and what's typed in it
  const [closing, setClosing] = useState<DrawerCount | null>(null);
  const [closeOpen, setCloseOpen] = useState(false);
  const countRef = useRef<TextInput>(null); // the "count the cash" box in that form
  // Today's expected cash for the close form (never the 7 / 30 day total)
  const [closeCash, setCloseCash] = useState(0);
  // This morning's cash in the drawer (null = not typed today)
  const [drawerStart, setDrawerStartShown] = useState<number | null>(null);
  // Opened from Home's evening card (/today?close=1): open the form right away
  const params = useLocalSearchParams<{ close?: string }>();
  // One Sarry at a time: her report line waits until the first-time tip is closed
  const tipShowing = useTipShowing("report");
  // The day's story after closing (null = closed / not shown): the drawer result
  // After Close the day: the drawer's difference and one tip for tomorrow
  const [story, setStory] = useState<{ difference: number; tip: TomorrowTip | null; day: number | null } | null>(null);
  // Goes up by 1 each time a day is closed, once its popup is gone: the
  // Close the day row's ✓ then draws itself and ripples (see CloseMark)
  const [closedBurst, setClosedBurst] = useState(0);
  // What each wallet has now (GCash, Maya, Load SIM)
  const [walletBalances, setWalletBalances] = useState<Record<string, WalletBalance>>({});
  const [startText, setStartText] = useState("");
  const [drawerText, setDrawerText] = useState("");
  // A wrong starting change / count: the box shakes and says why (no popup)
  const [startBad, setStartBad] = useState<{ message: string; count: number } | null>(null);
  const [countBad, setCountBad] = useState<{ message: string; count: number } | null>(null);
  // The receipt-style details are hidden until "Show details" is tapped
  const [showDetails, setShowDetails] = useState(false);
  // The ⓘ sheet: what the numbers mean
  const [numbersOpen, setNumbersOpen] = useState(false);
  // The last 7 days for the chart (oldest first, today last)
  const [week, setWeek] = useState<Bar[]>([]);
  // Counts the loads. Only the newest one may fill the screen: a slow
  // "30 days" load must not land on top of "Today" after a quick switch.
  const loadNumber = useRef(0);
  // True while Close the day is saving: a double tap saves only one close
  const savingCloseRef = useRef(false);

  async function loadReport() {
    const started = Date.now(); // load time → the Expo terminal
    loadNumber.current = loadNumber.current + 1;
    const myNumber = loadNumber.current;
    try {
      // All at once (Promise.all), then shown together = one redraw. Before,
      // the totals showed first and the charts / best-sellers popped in after
      // (also when switching Today / 7 days / 30 days).
      const [loadedTotals, loadedByProduct, loadedWeek, loadedClosing, loadedWeekProducts, loadedStart] = await Promise.all([
        getSalesTotals(db, days),
        getSalesByProduct(db, days),
        loadWeek(),
        getTodayDrawerCount(db),
        // Today only: the week's best-sellers, for when today has no sales yet
        days === 1 ? getSalesByProduct(db, 7) : Promise.resolve([] as ProductSales[]),
        getDrawerStart(db),
      ]);
      if (myNumber !== loadNumber.current) {
        return; // a newer load started while this one was reading
      }
      setTotals(loadedTotals);
      setByProduct(loadedByProduct);
      setWeek(loadedWeek);
      setClosing(loadedClosing);
      setWeekProducts(loadedWeekProducts);
      setDrawerStartShown(loadedStart);
      try {
        // await = wait for the database. Only today has these two lines.
        const loadedSukli = days === 1 ? await getDaySukliSummary(db, localDateText(new Date())) : null;
        if (myNumber !== loadNumber.current) {
          return;
        }
        setSukli(loadedSukli);
      } catch (error) {
        console.log("Couldn't load the sukli numbers:", error);
      }
      try {
        setWalletBalances(await getWalletBalances(db));
      } catch (error) {
        console.log("Couldn't load the wallet balances:", error);
      }
      logSpeed("report", Date.now() - started);
    } catch (error) {
      console.log("Couldn't load the report:", error);
    }
  }

  // Also read once when the tab is first made. Home makes this tab early, in
  // the background (router.prefetch), before anyone taps it; a tab made
  // that way isn't "in view", so useFocusEffect waits. With this, the tab is
  // already full when it's opened, instead of drawing blank first.
  useEffect(() => {
    loadReport();
  }, []);

  // [days] = also reload when the Today / 7 days switch changes
  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [days])
  );

  // Opened from Home's evening card (/today?close=1): open the close form.
  // (Hooks like this one must come BEFORE any early "return", so React
  // calls them in the same order on every render.)
  useEffect(() => {
    if (params.close === "1") {
      router.setParams({ close: "" }); // only once: coming back later won't reopen it
      openClose();
    }
  }, [params.close]);

  if (totals === null) {
    return null; // still loading
  }

  // Today's date in words, e.g. "Sunday, October 18"
  const todayText = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const isToday = days === 1;
  // This morning's cash counts in the drawer, but only for today
  const startToday = isToday && drawerStart !== null ? drawerStart : 0;
  // First thing in the morning: today has nothing yet. The big zeros say
  // nothing, so the two small tiles wait for the first sale.
  const quietDay = isToday && totals.pesos === 0 && totals.expenses === 0 && totals.cashExpected === 0;
  // Today with no sales: show the week's best-sellers instead of an empty list
  const showWeekProducts = isToday && byProduct.length === 0 && weekProducts.length > 0;
  const shownProducts = showWeekProducts ? weekProducts : byProduct;

  // The end-of-day summary as plain text, for the family chat (Z-reading).
  // Built from what the screen already loaded: no new database query.
  async function shareSummary() {
    if (totals === null) {
      return;
    }
    const storeName = await getSetting(db, "store_name");
    const period = isToday ? todayText : t("summary.lastDays", { count: days });
    // Cash sales = all sales − the ones on utang, GCash and Maya
    const cashSales = totals.pesos - totals.putOnUtang - totals.salesGcash - totals.salesMaya;

    const lines: string[] = [];
    lines.push(`${storeName ?? "Sarry"} · ${period}`);
    lines.push("");
    lines.push(t("summary.sales", { amount: formatPeso(totals.pesos), count: totals.items }));
    lines.push(`  ${t("summary.cash")}: ${formatPeso(cashSales)}`);
    if (totals.salesGcash > 0) {
      lines.push(`  GCash: ${formatPeso(totals.salesGcash)}`);
    }
    if (totals.salesMaya > 0) {
      lines.push(`  Maya: ${formatPeso(totals.salesMaya)}`);
    }
    if (totals.putOnUtang > 0) {
      lines.push(`  ${t("summary.onUtang")}: ${formatPeso(totals.putOnUtang)}`);
    }
    if (totals.paymentsReceived > 0) {
      lines.push(t("summary.utangPaid", { amount: formatPeso(totals.paymentsReceived) }));
    }
    if (totals.expenses > 0) {
      lines.push(t("summary.expenses", { amount: formatPeso(totals.expenses) }));
    }
    if (totals.pesos > 0 && totals.pesosWithoutCost >= totals.pesos) {
      lines.push(t("summary.noTubo"));
    } else {
      lines.push(t("summary.tubo", { amount: formatPeso(totals.netProfit) }));
    }
    lines.push("");
    lines.push(t("summary.drawer", { amount: formatPeso(totals.cashExpected + startToday) }));
    if (isToday && closing !== null) {
      lines.push(`  ${closingText}`);
    }

    // The 3 best sellers (byProduct is already sorted, best first)
    const top = byProduct.slice(0, 3);
    if (top.length > 0) {
      lines.push("");
      lines.push(t("summary.top"));
      top.forEach((product, index) => {
        lines.push(`  ${index + 1}. ${product.name} ×${product.quantity} · ${formatPeso(product.pesos)}`);
      });
    }

    try {
      // .join("\n") glues the lines into one text, one line each
      await Share.share({ message: lines.join("\n") });
    } catch (error) {
      sarryError(error);
    }
  }

  async function openClose() {
    // Closing is always about TODAY. Opened from Home, the Report could still
    // be on 30 days, and the drawer was compared with 30 days of cash.
    setDays(1);
    try {
      const today = await getSalesTotals(db, 1);
      setCloseCash(today.cashExpected);
    } catch (error) {
      sarryError(error);
      return; // no form without today's number
    }
    // Fill the starting change in: this morning's, or last time's (usually the same every day)
    const lastStart = (await getDrawerStart(db)) ?? (await getLastStartingChange(db));
    setStartText(lastStart !== null ? String(lastStart) : "");
    setDrawerText("");
    setCloseOpen(true);
  }

  async function handleSaveClose() {
    if (totals === null || savingCloseRef.current) {
      return; // not loaded yet, or the first tap is still saving
    }
    const startingChange = startText.trim() === "" ? 0 : parsePeso(startText);
    const counted = parsePeso(drawerText);
    if (isNaN(startingChange) || startingChange < 0) {
      setStartBad((before) => ({ message: t("report.invalidStartMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    if (isNaN(counted) || counted < 0) {
      setCountBad((before) => ({ message: t("report.invalidCountMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }

    savingCloseRef.current = true;
    try {
      await setDrawerStart(db, startingChange); // Home shows the same drawer as this form
      const difference = await saveDrawerCount(db, closeCash, startingChange, counted);
      setCloseOpen(false);
      await loadReport();
      // The shutter comes down: "Day closed" with the day's numbers
      // (DayClosedShutter; Sarry is on it only when she's on)
      // One tip for tomorrow (a failed check just means no tip)
      let tip: TomorrowTip | null = null;
      try {
        tip = await pickTomorrowTip(db);
      } catch (error) {
        console.log("Couldn't pick a tip for tomorrow:", error);
      }
      // "DAY 12" on the sign: the selling streak (it includes today once
      // something sold today; a day without sales gets no badge)
      let day: number | null = null;
      try {
        const streak = await getStreak(db);
        day = streak > 0 ? streak : null;
      } catch (error) {
        console.log("Couldn't read the streak:", error);
      }
      setStory({ difference: difference, tip: tip, day: day });
    } catch (error) {
      sarryAlert(t("common.couldntSave"), String(error));
    }
    savingCloseRef.current = false;
  }

  // The day's popup is gone and the Close the day row is in view again
  function celebrateClose() {
    setClosedBurst((count) => count + 1);
  }

  function closeStory() {
    setStory(null);
    celebrateClose();
  }

  // The result line, e.g. "Closed 20:05 · ₱15.00 short"
  let closingText = "";
  if (closing !== null) {
    let result = t("report.closedMatches");
    if (closing.difference < 0) {
      result = t("report.closedShort", { amount: formatPeso(-closing.difference) });
    } else if (closing.difference > 0) {
      result = t("report.closedOver", { amount: formatPeso(closing.difference) });
    }
    // "2026-10-18 20:05:00" → "8:05 PM" (12-hour, like the rest of the app)
    closingText = t("report.closedLine", { time: clockTime(closing.countedAt), result: result });
  }

  // In the close form: what the whole drawer should have = starting change + cash expected
  const startingChangeTyped = parsePeso(startText);
  const drawerShouldHave =
    (isNaN(startingChangeTyped) ? 0 : startingChangeTyped) + closeCash;

  // Build the 7 chart bars. The database only returns days WITH sales,
  // so we make all 7 days ourselves and put in 0 for the empty ones.
  async function loadWeek(): Promise<Bar[]> {
    const perDay = await getSalesPerDay(db, 7);
    const bars: Bar[] = [];
    for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo); // go back `daysAgo` days
      const key = localDateText(date);
      const found = perDay.find((d) => d.day === key);
      bars.push({
        label: date.toLocaleDateString("en-PH", { weekday: "short" }), // "Mon"
        value: found !== undefined ? found.pesos : 0,
        highlight: daysAgo === 0, // today
      });
    }
    return bars;
  }

  // The ⓘ button: the explanations, only when asked for
  function explainNumbers() {
    setNumbersOpen(true);
  }

  // Everything above the best-sellers list. It goes in the FlatList's
  // ListHeaderComponent, so the WHOLE screen scrolls together.
  const header = (
    <View>
      {/* Sarry's tip, the first time only. Inside the list, so it scrolls
          away with the page (above the list it stayed put and covered it) */}
      <ScreenTip id="report" />
      {/* Today / 7 days / 30 days, and the ⓘ button */}
      <View style={styles.topRow}>
        {/* The green pill slides to the period you tap */}
        <View style={styles.segmentWrap}>
        <SlidingSegment
          options={[
            { value: 1, label: t("report.today") },
            { value: 7, label: t("report.week") },
            { value: 30, label: t("report.month") },
          ]}
          value={days}
          onChange={setDays}
          thumbColor={colors.green}
          textColor={colors.textSoft}
          textOnColor={colors.white}
          radius={999}
          minHeight={34}
        />
        </View>
        <Pressable onPress={explainNumbers} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("report.numbersTitle")}>
          <Icon name="info-outline" size={font(24)} color={colors.textMuted} />
        </Pressable>
      </View>
      <Text style={styles.date}>{isToday ? todayText : `${days === 7 ? t("report.week") : t("report.month")} · ${todayText}`}</Text>

      {/* Sarry investigates today's numbers */}
      {totals !== null && tipShowing === false ? (
        <SarrySays
          pose="investigating"
          size={88}
          text={
            // Today, or the 7 / 30 days view (then she doesn't say "today")
            isToday
              ? totals.items === 0
                ? t("sarrySays.reportNone")
                : t("sarrySays.reportSome", { count: totals.items, tubo: formatPeso(totals.netProfit) })
              : totals.items === 0
                ? t("sarrySays.reportNonePeriod", { days: days })
                : t("sarrySays.reportSomePeriod", { days: days, count: totals.items, tubo: formatPeso(totals.netProfit) })
          }
        />
      ) : null}
      {/* The hero card: net tubo + margin, then sales and cash */}
      {/* No slide-in on these cards: a cut-off one left the green card stuck
          25 too low, under the next card (same family as Monthly) */}
      <View>
        <Gradient tone="green" style={styles.hero}>
          <View style={styles.heroCircle} pointerEvents="none" />
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <SarryIcon name="cash" size={font(18)} />
            </View>
            <Text style={styles.heroLabel}>{t("report.netTubo")}</Text>
            {totals.pesos - totals.pesosWithoutCost > 0 ? (
              <View style={styles.marginPill}>
                <Text style={styles.marginText}>
                  {t("report.margin", {
                    // only the sales WITH a puhunan count for the margin
                    percent: Math.round((totals.profit / (totals.pesos - totals.pesosWithoutCost)) * 1000) / 10,
                  })}
                </Text>
              </View>
            ) : null}
          </View>
          {/* Sales, but none with a puhunan: tubo can't be worked out, so
              say what to do instead of showing a wrong ₱0.00 */}
          {totals.pesos > 0 && totals.pesosWithoutCost >= totals.pesos ? (
            <Text style={styles.noTubo}>{t("report.addPuhunan")}</Text>
          ) : (
            <Money value={totals.netProfit} size={32} color={colors.white} countUp smallCents />
          )}
          {/* First thing in the morning: all zeros say nothing, so compare
              with yesterday (the next-to-last bar of the week's chart) */}
          {isToday && totals.pesos === 0 && totals.expenses === 0 ? (
            <Text style={styles.heroSub}>
              {week.length >= 2 && week[week.length - 2].value > 0
                ? t("report.noSalesYesterday", { amount: formatPeso(week[week.length - 2].value) })
                : t("report.noSalesYet")}
            </Text>
          ) : (
            <Text style={styles.heroSub}>{t("report.afterExpenses", { amount: formatPeso(totals.expenses) })}</Text>
          )}
          {quietDay ? null : (
            <View style={styles.heroMiniRow}>
              <View style={styles.heroMini}>
                <Text style={styles.heroMiniLabel}>{t("report.totalSales")}</Text>
                <Text style={styles.heroMiniValue}>{formatPeso(totals.pesos)}</Text>
                <Text style={styles.heroMiniSub}>{t("report.itemsCount", { count: totals.items })} · {t("report.salesCount", { count: totals.sales })}</Text>
              </View>
              <View style={styles.heroMini}>
                <Text style={styles.heroMiniLabel}>{isToday ? t("report.cashDrawer") : t("report.cashIn")}</Text>
                <Text style={styles.heroMiniValue}>{formatPeso(totals.cashExpected + startToday)}</Text>
                <Text style={styles.heroMiniSub}>{t("report.cashSub")}</Text>
              </View>
            </View>
          )}
        </Gradient>
      </View>

      {/* How customers paid: one bar split by method */}
      {totals.pesos > 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("report.paymentFlow")}</Text>
          {(() => {
            const cash = Math.max(0, totals.pesos - totals.putOnUtang - totals.salesGcash - totals.salesMaya);
            // Only the ways really used, biggest first: "Maya 0%" says nothing
            const parts = [
              { label: t("report.cash"), amount: cash, color: colors.green },
              { label: "GCash", amount: totals.salesGcash, color: colors.blue },
              { label: "Maya", amount: totals.salesMaya, color: colors.purple },
              { label: t("report.utang"), amount: totals.putOnUtang, color: colors.orange },
            ]
              .filter((part) => part.amount > 0)
              .sort((a, b) => b.amount - a.amount);
            return (
              <>
                <View style={styles.flowBar}>
                  {parts.map((part) => (
                    <View key={part.label} style={{ flex: part.amount, backgroundColor: part.color }} />
                  ))}
                </View>
                <View style={styles.flowLegend}>
                  {parts.map((part) => (
                    <View key={part.label} style={styles.flowItem}>
                      <View style={[styles.flowDot, { backgroundColor: part.color }]} />
                      <View>
                        <Text style={styles.flowLabel}>
                          {part.label} · {Math.round((part.amount / totals.pesos) * 100)}%
                        </Text>
                        <Text style={styles.flowValue}>{formatPeso(part.amount)}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            );
          })()}
        </View>
      ) : null}

      {/* Sales per day, last 7 days */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("report.salesChart")}</Text>
        {week.some((bar) => bar.value > 0) ? (
          <Text style={styles.chartLine}>
            {t("report.weekTotal", { amount: formatPeso(week.reduce((sum, bar) => sum + bar.value, 0)) })}
          </Text>
        ) : null}
        <View style={styles.gapTop}>
          <BarChart bars={week} />
        </View>
        {/* To the Monthly report: the whole calendar month vs the month before */}
        <Pressable
          style={styles.seeMonth}
          onPress={() => router.push("/monthly")}
          hitSlop={6}
          accessibilityRole="button"
        >
          <Text style={styles.seeMonthText}>{t("report.seeMonth")}</Text>
          <Icon name="chevron-right" size={font(18)} color={colors.blue} />
        </Pressable>
      </View>

      {/* (Busy hours moved to Insights only: it's about the shop's pattern, not about today) */}

      {/* Shortcuts */}
      <View style={styles.linkRow}>
        <Pressable style={styles.linkCard} onPress={() => router.push("/insights")} accessibilityRole="button">
          <SarryIcon name="insights" size={font(24)} />
          <Text style={styles.linkCardText}>{t("report.insights")}</Text>
        </Pressable>
        <Pressable style={styles.linkCard} onPress={() => router.push("/transactions")} accessibilityRole="button">
          <SarryIcon name="history" size={font(24)} />
          <Text style={styles.linkCardText}>{t("report.transactions")}</Text>
        </Pressable>
      </View>

      {/* GCash / Maya / load services in this period: what they earned */}
      {totals.serviceCount > 0 ? (
        // Opens the history. `as Href`: the typed list of screens updates when the dev server runs
        <Pressable style={styles.expenseCard} onPress={() => router.push("/services" as Href)} accessibilityRole="button">
          {/* Green tile: this is money earned (the expense card's red means money out) */}
          <View style={[styles.expenseIcon, { backgroundColor: colors.greenBg }]}>
            <SarryIcon name="phone" size={font(24)} />
          </View>
          <Text style={[styles.expenseTitle, styles.flex1]}>
            {t("services.reportLine", { count: totals.serviceCount })}
          </Text>
          <Text style={[styles.expenseAmount, { color: colors.green }]}>+{formatPeso(totals.serviceFees)}</Text>
          <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
        </Pressable>
      ) : null}

      {/* What each wallet has now (only wallets that were set) */}
      {Object.keys(walletBalances).length > 0 ? (
        <WalletTiles balances={walletBalances} />
      ) : null}

      {/* Expenses in this period */}
      {totals.expenses > 0 ? (
        <Pressable style={styles.expenseCard} onPress={() => router.push("/expenses")} accessibilityRole="button">
          <View style={styles.expenseIcon}>
            <SarryIcon name="expenses" size={font(24)} />
          </View>
          <Text style={[styles.expenseTitle, styles.flex1]}>{t("report.expenses")}</Text>
          <Text style={styles.expenseAmount}>−{formatPeso(totals.expenses)}</Text>
          <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
        </Pressable>
      ) : null}

      {/* Close the day: one compact row, only on the Today view */}
      {isToday ? (
        <View style={styles.closeRow}>
          {closing !== null ? <CloseMark burst={closedBurst} /> : null}
          <Pressable style={styles.flex1} onPress={() => router.push("/closings")} accessibilityRole="link">
            <Text style={closing === null ? styles.closeHint : closing.difference < 0 ? styles.closeShort : styles.closeOk}>
              {closing !== null ? closingText : t("report.notClosed")}
            </Text>
            <Text style={styles.link}>{t("report.history")} ›</Text>
          </Pressable>
          <Button
            title={closing !== null ? t("report.closeAgain") : t("report.closeDay")}
            cartoon="close-day"
            color="orange"
            outline={closing !== null} // already closed: a calm outline, not a loud button
            size="small"
            onPress={openClose}
          />
        </View>
      ) : null}

      {/* Send the summary to the family chat */}
      <Button
        title={t("summary.share")}
        mIcon="share"
        color="green"
        outline
        size="small"
        style={styles.summaryButton}
        onPress={shareSummary}
      />

      {/* A short warning, only when profit is missing some sales */}
      {totals.pesosWithoutCost > 0 ? (
        <Text style={styles.warning}>
          {t("report.noPuhunanWarning", { amount: formatPeso(totals.pesosWithoutCost) })}
        </Text>
      ) : null}

      {/* The receipt-style details: hidden until asked for */}
      <Pressable
        style={styles.detailsToggle}
        onPress={() => setShowDetails(!showDetails)}
        accessibilityRole="button"
        accessibilityState={{ expanded: showDetails }}
      >
        <Text style={styles.detailsToggleText}>{showDetails ? t("report.hideDetails") : t("report.showDetails")}</Text>
        <Chevron open={showDetails} size={18} color={colors.green} />
      </Pressable>
      {showDetails ? (
        <View style={styles.details}>
          <Text style={styles.detailsTitle}>{t("reportDetails.cash")}</Text>
          <Line label={t("reportDetails.sales")} amount={totals.pesos} />
          <Line label={t("reportDetails.putOnUtang")} amount={totals.putOnUtang} sign="−" />
          {/* GCash/Maya money goes to the phone, not the drawer */}
          <Line label={t("reportDetails.paidGcash")} amount={totals.salesGcash} sign="−" />
          <Line label={t("reportDetails.paidMaya")} amount={totals.salesMaya} sign="−" />
          <Line label={t("reportDetails.utangPaidCash")} amount={totals.paymentsCash} sign="+" />
          <Line label={t("reportDetails.expensesDrawer")} amount={totals.expensesFromDrawer} sign="−" />
          {/* Services: + cash-in / load, − cash-out (the sign follows the total) */}
          {totals.serviceCount > 0 ? (
            <Line
              label={t("services.detailCash")}
              amount={Math.abs(totals.serviceDrawer)}
              sign={totals.serviceDrawer >= 0 ? "+" : "−"}
            />
          ) : null}
          {startToday > 0 ? <Line label={t("reportDetails.startLine")} amount={startToday} sign="+" /> : null}
          <Line label={isToday ? t("report.inDrawer") : t("report.cashIn")} amount={totals.cashExpected + startToday} total />
          <SukliNotes summary={sukli} />

          <Text style={[styles.detailsTitle, styles.gapTop]}>{t("reportDetails.tubo")}</Text>
          <Line label={t("reportDetails.profit")} amount={totals.profit} />
          {totals.serviceCount > 0 ? <Line label={t("services.detailFees")} amount={totals.serviceFees} sign="+" /> : null}
          <Line label={t("reportDetails.expensesAll")} amount={totals.expenses} sign="−" />
          <Line label={t("reportDetails.netTubo")} amount={totals.netProfit} total />
          <Pressable onPress={() => router.push("/expenses")} accessibilityRole="link">
            <Text style={[styles.link, styles.gapTop]}>{t("report.expenses")} ›</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/transactions")} accessibilityRole="link">
            <Text style={[styles.link, styles.gapTop]}>{t("report.transactions")} ›</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Hidden while there's nothing to list on a quiet day (Sarry already said so above) */}
      {shownProducts.length > 0 || !isToday ? (
        <Text style={styles.listTitle}>{showWeekProducts ? t("report.bestSellersWeek") : t("report.bestSellers")}</Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={shownProducts}
        keyExtractor={(item) => item.productId.toString()}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isToday ? null : <EmptyState icon="bar-chart-outline" title={t("empty.noSalesTitle")} message={t("empty.noSalesMessage")} />
        }
        contentContainerStyle={styles.content}
        renderItem={({ item, index }) => (
          <Animated.View entering={listFade(index)} style={styles.row}>
            {/* index = the row's position (0, 1, 2...), so +1 gives the rank.
                Number 1 gets a filled green circle */}
            <View style={[styles.rankCircle, index === 0 ? styles.rankFirst : null]}>
              <Text style={[styles.rank, index === 0 ? styles.rankFirstText : null]}>{index + 1}</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.quantity}>×{item.quantity}</Text>
            </View>
            <Text style={styles.pesos}>{formatPeso(item.pesos)}</Text>
          </Animated.View>
        )}
      />

      {/* The closing form pops up over the report */}

      {/* The ⓘ: one part per number, so it can be scanned */}
      <Sheet visible={numbersOpen} title={t("report.numbersTitle")} onClose={() => setNumbersOpen(false)}>
        <Text style={styles.numbersName}>{t("report.totalSales")}</Text>
        <Text style={styles.numbersText}>{t("report.numbersSales")}</Text>
        <Text style={styles.numbersName}>{t("report.cashDrawer")}</Text>
        <Text style={styles.numbersText}>{t("report.numbersCash")}</Text>
        <Text style={styles.numbersSum}>{t("report.numbersCashSum")}</Text>
        <Text style={styles.numbersName}>{t("report.netTubo")}</Text>
        <Text style={styles.numbersText}>{t("report.numbersTubo")}</Text>
        <Text style={styles.numbersSum}>{t("report.numbersTuboSum")}</Text>
      </Sheet>
      <QuickModal
        visible={closeOpen}
        animationType="slide"
        onClose={() => setCloseOpen(false)}
        // Not autoFocus: on Android that runs before the popup is really on
        // screen, so the box was chosen but the keyboard stayed away
        onShow={() => setTimeout(() => countRef.current?.focus(), KEYBOARD_WAIT_MS)}
      >
        {(close) => (
        <KeyboardSafe style={styles.modalBackground}>
          <ScrollView contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>{t("reportDetails.closeTitle")}</Text>
            <Text style={styles.explain}>{t("reportDetails.closeExplain")}</Text>

            <Text style={styles.label}>{t("reportDetails.startLabel")}</Text>
            <Shake trigger={startBad !== null ? startBad.count : 0}>
              <TextInput
                placeholderTextColor={colors.textMuted}
                style={[styles.input, startBad !== null ? { borderColor: colors.red } : null]}
                placeholder="₱ 0"
                keyboardType="decimal-pad"
                value={startText}
                onChangeText={(text) => {
                  setStartText(text);
                  setStartBad(null);
                }}
              />
            </Shake>
            {startBad !== null ? <Text style={styles.badText}>{startBad.message}</Text> : null}

            <View style={styles.expectBox}>
              <Line label={t("reportDetails.startLine")} amount={isNaN(startingChangeTyped) ? 0 : startingChangeTyped} />
              <Line label={t("reportDetails.cashToday")} amount={closeCash} sign="+" />
              <Line label={t("reportDetails.shouldHave")} amount={drawerShouldHave} total />
            </View>
            <SukliNotes summary={sukli} />

            <Text style={styles.label}>{t("reportDetails.countLabel")}</Text>
            <Shake trigger={countBad !== null ? countBad.count : 0}>
              <TextInput
                placeholderTextColor={colors.textMuted}
                style={[styles.input, countBad !== null ? { borderColor: colors.red } : null]}
                placeholder="₱"
                keyboardType="decimal-pad"
                ref={countRef}
                value={drawerText}
                onChangeText={(text) => {
                  setDrawerText(text);
                  setCountBad(null);
                }}
              />
            </Shake>
            {countBad !== null ? <Text style={styles.badText}>{countBad.message}</Text> : null}

            <Button
              title={t("reportDetails.save")}
              mIcon="check-circle"
              color="orange"
              size="big"
              style={styles.saveButton}
              onPress={handleSaveClose}
            />
            <Button
              title={t("common.cancel")}
              color="grey"
              outline
              style={styles.cancelButton}
              onPress={close}
            />
          </ScrollView>
        </KeyboardSafe>
        )}
      </QuickModal>
      {/* After Close the day: the store's shutter comes down with the day's numbers */}
      <DayClosedShutter
        visible={story !== null}
        pesos={totals.pesos}
        items={totals.items}
        tubo={!simpleMode && totals.pesosWithoutCost < totals.pesos ? totals.netProfit : null}
        best={byProduct.length > 0 ? { name: byProduct[0].name, count: byProduct[0].quantity } : null}
        difference={story !== null ? story.difference : 0}
        tip={story !== null ? story.tip : null}
        dayNumber={story !== null ? story.day : null}
        showSarry={sarryOn}
        onShare={shareSummary}
        onDone={closeStory}
      />
    </View>
  );
}

// The orange ✓ on the Close the day row (orange = the drawer / closing).
// burst 0 = just there; each new number (a day just closed, its popup gone)
// draws the check again and sends two rings out. key = burst makes React
// build them new, so they play again.
function CloseMark(props: { burst: number }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const fresh = props.burst > 0;
  return (
    <View style={styles.closeMark}>
      {fresh ? (
        <>
          <RippleRing key={`a${props.burst}`} size={28} color={colors.orange} delayMs={200} style={styles.closeRipple} />
          <RippleRing key={`b${props.burst}`} size={28} color={colors.orange} delayMs={360} style={styles.closeRipple} />
        </>
      ) : null}
      <View style={[styles.closeDisc, { backgroundColor: colors.orange }]}>
        <CheckDraw key={props.burst} size={20} color={colors.white} ring={false} still={!fresh} delayMs={200} />
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    closeMark: {
      width: 28,
      height: 28,
    },
    closeRipple: {
      position: "absolute",
      top: 0,
      left: 0,
    },
    closeDisc: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    noTubo: {
      fontSize: font(17),
      fontFamily: fonts.label,
      color: colors.white,
      marginVertical: 6,
    },
    summaryButton: {
      marginBottom: 8,
    },
    // v9 "Ulat Kita" look (design/stitch/v2/report.png)
    // The grey track behind the sliding pill
    segmentWrap: {
      flex: 1,
      flexDirection: "row",
      borderRadius: 999,
      backgroundColor: colors.greyBg,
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
    heroIcon: {
      width: font(28),
      height: font(28),
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.white,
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
    marginPill: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: "rgba(255, 255, 255, 0.18)",
    },
    marginText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.white,
    },
    heroSub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.8,
    },
    heroMiniRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 12,
    },
    heroMini: {
      flex: 1,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: "rgba(0, 0, 0, 0.14)",
    },
    heroMiniLabel: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.85,
    },
    heroMiniValue: {
      fontSize: font(16),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.white,
      marginTop: 2,
    },
    heroMiniSub: {
      fontSize: font(10),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.7,
      marginTop: 2,
    },
    card: {
      padding: 14,
      marginBottom: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    cardTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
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
    numbersName: {
      marginTop: 12,
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    numbersText: {
      marginTop: 2,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    numbersSum: {
      marginTop: 2,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    seeMonth: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-end",
      minHeight: 40,
      marginTop: 6,
      gap: 2,
    },
    seeMonthText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    chartLine: {
      marginTop: 2,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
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
    },
    flowDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 3,
    },
    flowLabel: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    flowValue: {
      fontSize: font(14),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    linkRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    linkCard: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    linkCardText: {
      flex: 1,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.text,
    },
    expenseCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      marginBottom: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    expenseIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.redBg,
      alignItems: "center",
      justifyContent: "center",
    },
    expenseTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    expenseAmount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.red,
    },
    rankCircle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    rankFirst: {
      backgroundColor: colors.green,
    },
    rankFirstText: {
      color: colors.white,
    },
    screen: {
      flex: 1,
    },
    content: {
      padding: 12,
      paddingBottom: tabBarClearance, // room above the raised Scan button
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    flex1: {
      flex: 1,
    },
    detailsToggle: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      paddingVertical: 6,
    },
    detailsToggleText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
    details: {
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
    },
    detailsTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
      letterSpacing: 1,
    },
    gapTop: {
      marginTop: 10,
    },
    date: {
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 6,
      marginBottom: 8,
    },
    line: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 3,
    },
    totalLine: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 6,
      marginTop: 4,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    sukliNotes: {
      marginTop: 8,
    },
    sukliText: {
      flex: 1,
      fontSize: font(13),
      color: colors.textMuted,
    },
    lineLabel: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
    lineAmount: {
      fontSize: font(15),
      color: colors.text,
    },
    lineLabelTotal: {
      flex: 1,
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    lineAmountTotal: {
      fontSize: font(18),
      fontFamily: fonts.money,
      color: colors.text,
    },
    warning: {
      fontSize: font(12),
      color: colors.textSoft,
      marginBottom: 6,
    },
    link: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.orange,
    },
    closeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
    },
    closeHint: {
      flex: 1,
      fontSize: font(14),
      color: colors.textMuted,
    },
    closeOk: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
    closeShort: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.red,
    },
    listTitle: {
      fontSize: font(12),
      fontFamily: fonts.label,
      textTransform: "uppercase",
      color: colors.textSoft,
      letterSpacing: 1,
      marginTop: 6,
      marginBottom: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      marginBottom: 6,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    rank: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    name: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    quantity: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    pesos: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.green,
    },
    // The popup is a full-screen Modal: it needs its own background, or dark mode shows white
    modalBackground: {
      backgroundColor: colors.background,
    },
    modal: {
      flexGrow: 1, // in a ScrollView: at least full height, can grow longer
      padding: 16,
      paddingTop: 48,
      width: "100%",
      maxWidth: MAX_CONTENT_WIDTH, // in the middle of a tablet
      alignSelf: "center",
    },
    explain: {
      fontSize: font(13),
      color: colors.textMuted,
      marginBottom: 8,
    },
    modalTitle: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(22),
      fontFamily: fonts.title,
    },
    label: {
      fontSize: font(14),
      color: colors.textMuted,
      marginTop: 12,
      marginBottom: 6,
    },
    // The reason under a wrong box, in red
    badText: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.red,
    },
    input: {
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: font(16),
    },
    expectBox: {
      marginTop: 12,
      padding: 12,
      borderRadius: 8,
      backgroundColor: colors.yellowBg,
    },
    saveButton: {
      marginTop: 24,
    },
    cancelButton: {
      marginTop: 8,
    },
  });
}
