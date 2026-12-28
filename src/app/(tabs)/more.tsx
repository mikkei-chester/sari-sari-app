import Constants from "expo-constants";
import { Href, router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAskStartCounter } from "@/components/AppLock";
import MoreRow from "@/components/MoreRow";
import { usePinGate } from "@/components/PinGate";
import SarryIcon from "@/components/SarryIcon";
import PressableScale from "@/components/PressableScale";
import ProgressBar from "@/components/ProgressBar";
import { getAllProducts, getCustomersWithBalance, getDrawerStart, getSalesTotals, getSetting, setSetting } from "@/db";
import { getSetupSteps, SetupStep } from "@/setupChecklist";
import { daysSince, localDateText } from "@/dates";
import { hasPin, isLockEnabled } from "@/lock";
import { waitForSaves } from "@/pendingSave";
import { logSpeed } from "@/speedLog";
import { cardShadow, fonts, formatPeso, radius, tabBarClearance } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/more" ("Iba Pa"), laid out like the Stitch design
// (design/stitch/v2/more.png): a store card with today's numbers, then rows
// grouped by job, so a tool is found by what it's for.
export default function MoreScreen() {
  const { colors, font, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();
  const askStartCounter = useAskStartCounter(askPin);

  // The numbers and statuses the cards show
  const [salesToday, setSalesToday] = useState(0);
  const [drawerCash, setDrawerCash] = useState(0);
  // Home's "Hide": the store card hides its amounts too
  const [hideMoney, setHideMoney] = useState(false);
  const [utangTotal, setUtangTotal] = useState(0);
  const [lowCount, setLowCount] = useState(0);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [pinSet, setPinSet] = useState(false);
  const [lockOn, setLockOn] = useState(false);
  const [storeName, setStoreName] = useState<string | null>(null);
  // "Finish setting up Sarry": the steps (it used to be a card on Home)
  const [setupSteps, setSetupSteps] = useState<SetupStep[]>([]);
  const [setupHidden, setSetupHidden] = useState(true); // true until loaded (no flash)
  // false until the first load is done: then the screen fades in whole
  const [loaded, setLoaded] = useState(false);

  // Read everything first (Promise.all = all at once, wait for all), then
  // set it together = one redraw. Before, it showed ₱0.00 and "Never backed
  // up" first and then flipped, and the Snap test card popped in late.
  async function load() {
    const started = Date.now(); // load time → the Expo terminal
    try {
      await waitForSaves(); // a new store name from Settings may still be saving
      const [today, customers, products, backupAt, pin, lock, store, setupHiddenText, hideText, drawerStart] = await Promise.all([
        getSalesTotals(db, 1),
        getCustomersWithBalance(db),
        getAllProducts(db),
        getSetting(db, "last_backup_at"),
        hasPin(),
        isLockEnabled(),
        getSetting(db, "store_name"),
        getSetting(db, "setup_card_hidden"),
        getSetting(db, "hide_money"),
        getDrawerStart(db),
      ]);
      // The checklist needs the product list, so it runs after it was read
      const steps = await getSetupSteps(db, products);
      let total = 0;
      for (const customer of customers) {
        if (customer.balance > 0) {
          total = total + customer.balance;
        }
      }
      setSalesToday(today.pesos);
      setDrawerCash(today.cashExpected + (drawerStart ?? 0));
      setHideMoney(hideText === "1");
      setUtangTotal(total);
      setLowCount(products.filter((p) => p.trackStock && p.stock <= p.lowStockLevel).length);
      setLastBackupAt(backupAt);
      setPinSet(pin);
      setLockOn(lock);
      setStoreName(store);
      setSetupSteps(steps);
      setSetupHidden(setupHiddenText === "1");
      setLoaded(true);
      logSpeed("more", Date.now() - started);
    } catch (error) {
      console.log("Couldn't load the More screen:", error);
      setLoaded(true); // show the screen anyway (the tools still work)
    }
  }

  // Also read once when the tab is first made. Home makes this tab early, in
  // the background (router.prefetch), before anyone taps it; a tab made
  // that way isn't "in view", so useFocusEffect waits. With this, the tab is
  // already full when it's opened, instead of drawing blank first.
  useEffect(() => {
    load();
  }, []);

  // Fresh numbers every time the screen shows
  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  // "Never backed up" / "Backed up today" / "Last backup: 5 days ago"
  let backupStatus = t("more.backupNever");
  let backupOld = true;
  if (lastBackupAt !== null) {
    const days = daysSince(localDateText(new Date(lastBackupAt))) - 1;
    backupStatus = days <= 0 ? t("more.backupToday") : t("more.backupDays", { count: days });
    backupOld = days > 7;
  }

  // Setup: how many steps are done, and the ones still to do
  const setupDone = setupSteps.filter((step) => step.done).length;
  const setupTodo = setupSteps.filter((step) => !step.done);
  const showSetup = !setupHidden && setupTodo.length > 0;

  // "₱ ••••" while Home's Hide is on
  function shownPeso(value: number): string {
    if (hideMoney) {
      return "₱ ••••";
    }
    return formatPeso(value);
  }

  function hideSetup() {
    setSetupHidden(true);
    setSetting(db, "setup_card_hidden", "1").catch((error) => console.log("Couldn't hide:", error));
  }

  // Hidden by mistake? One quiet line brings the steps back
  function showSetupAgain() {
    setSetupHidden(false);
    setSetting(db, "setup_card_hidden", "0").catch((error) => console.log("Couldn't show:", error));
  }

  // Not loaded yet: an empty screen for a moment (first open only: the tab
  // stays alive after that), then everything at once
  if (!loaded) {
    return <View style={styles.flex1} />;
  }

  return (
    // No slide-in here: a cut-off one left the cards stuck too low, over the
    // next heading (same bug as the Report's green card)
    <View style={styles.flex1}>
    <ScrollView contentContainerStyle={styles.screen}>
      <View>
      {/* The store card: who we are + today's numbers */}
      <View style={styles.storeCard}>
        <View style={styles.storeTop}>
          <View style={styles.storeIcon}>
            <SarryIcon name="home" size={30} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.storeName} numberOfLines={1}>
              {storeName !== null && storeName.trim() !== "" ? storeName : t("more.myStore")}
            </Text>
            <Text style={styles.storeSub} numberOfLines={1}>
              {t("more.storeSub")}
            </Text>
          </View>
        </View>
        <View style={styles.statsStrip}>
          <View style={styles.flex1}>
            <Text style={styles.statLabel}>{t("more.salesToday")}</Text>
            <Text style={[styles.statValue, { color: colors.green }]}>{shownPeso(salesToday)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.statLabel}>{t("more.utangOut")}</Text>
            <Text style={[styles.statValue, { color: colors.purple }]}>{shownPeso(utangTotal)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.statLabel}>{t("more.drawerCash")}</Text>
            <Text style={styles.statValue}>{shownPeso(drawerCash)}</Text>
          </View>
        </View>
        {/* Settings and the lock live up here, so they're found first (they
            used to be near the bottom, under 15 other rows) */}
        <View style={styles.storeButtons}>
          <PressableScale
            style={styles.storeButton}
            onPress={() => router.push("/settings")}
            accessibilityRole="button"
            accessibilityLabel={`${t("more.settings")}. ${t("more.settingsHint")}`}
          >
            <SarryIcon name="settings" size={font(20)} />
            <Text style={styles.storeButtonText} numberOfLines={1}>
              {t("more.settings")}
            </Text>
          </PressableScale>
          <PressableScale
            style={styles.storeButton}
            onPress={() => router.push("/security")}
            accessibilityRole="button"
            accessibilityLabel={`${t("more.pin")}: ${lockOn ? t("more.on") : t("more.off")}`}
          >
            <SarryIcon name="pin-lock" size={font(20)} />
            {/* 2 lines allowed: with the On / Off pill, Extra large cut it to "Loc…" */}
            <Text style={styles.storeButtonText} numberOfLines={2}>
              {t("more.pin")}
            </Text>
            <Text style={lockOn ? styles.onPill : styles.offPill}>{lockOn ? t("more.on") : t("more.off")}</Text>
          </PressableScale>
        </View>
      </View>
      </View>

      <View>
      {/* Finish setting up Sarry: only the steps still to do, until all are done (or hidden) */}
      {showSetup ? (
        <>
          <View style={styles.setupHead}>
            <Text style={[styles.sectionCaps, styles.setupTitle]}>{t("setup.title")}</Text>
            <Text style={styles.setupCount}>{t("setup.count", { done: setupDone, total: setupSteps.length })}</Text>
          </View>
          <View style={styles.setupBar}>
            <ProgressBar value={setupDone / setupSteps.length} color={colors.green} track={colors.divider} height={6} />
          </View>
          <View style={styles.card}>
            {setupTodo.map((step, index) => (
              <MoreRow
                key={step.key}
                cartoon={step.icon}
                title={t(`setup.${step.key}Title`)}
                description={t(`setup.${step.key}Hint`)}
                last={index === setupTodo.length - 1}
                onPress={() => router.push(step.route as Href)}
              />
            ))}
          </View>
          <Pressable style={styles.setupHide} onPress={hideSetup} hitSlop={8} accessibilityRole="button">
            <Text style={styles.setupHideText}>{t("setup.hide")}</Text>
          </Pressable>
        </>
      ) : setupHidden && setupTodo.length > 0 ? (
        // Hidden, with steps still to do: a way back (the steps count follows the real state)
        <Pressable style={styles.setupAgain} onPress={showSetupAgain} hitSlop={8} accessibilityRole="button">
          <Text style={styles.setupHideText}>
            {t("setup.showAgain", { done: setupDone, total: setupSteps.length })}
          </Text>
        </Pressable>
      ) : null}
      </View>

      <View>
      {/* Money. Simple mode hides what's about reports and tubo */}
      <Text style={styles.sectionCaps}>{t("more.groupMoney")}</Text>
      <View style={styles.card}>
        <MoreRow
          cartoon="streak"
          title={t("more.streak")}
          description={t("more.streakDesc")}
          onPress={() => router.push("/streak")}
        />
        {simpleMode ? null : (
          <MoreRow
            cartoon="history"
            title={t("more.transactions")}
            description={t("more.transactionsDesc")}
            onPress={() => router.push("/transactions")}
          />
        )}
        {/* GCash / Maya / Load SIM: what each has, tap a card to correct it */}
        <MoreRow
          cartoon="phone"
          title={t("services.walletsTitle")}
          description={t("more.walletsDesc")}
          onPress={() => router.push("/services")}
        />
        <MoreRow
          cartoon="receipts"
          title={t("more.receipts")}
          description={t("more.receiptsDesc")}
          last={simpleMode}
          onPress={() => router.push("/receipts")}
        />
        {simpleMode ? null : (
          <>
            <MoreRow
              cartoon="expenses"
              title={t("home.tileExpenses")}
              description={t("more.expensesDesc")}
              onPress={() => router.push("/expenses")}
            />
            <MoreRow
              cartoon="calendar"
              title={t("more.monthly")}
              description={t("more.monthlyDesc")}
              onPress={() => router.push("/monthly")}
            />
            <MoreRow
              cartoon="close-day"
              title={t("more.closings")}
              description={t("more.closingsDesc")}
              onPress={() => router.push("/closings")}
            />
            <MoreRow
              cartoon="insights"
              title={t("more.insights")}
              description={t("more.insightsDesc")}
              status={lowCount > 0 ? t("more.lowCount", { count: lowCount }) : undefined}
              last
              onPress={() => router.push("/insights")}
            />
          </>
        )}
      </View>
      </View>

      <View>
      {/* Products */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.groupProducts")}</Text>
      <View style={styles.card}>
        <MoreRow
          cartoon="shopping-list"
          title={t("more.shopping")}
          description={t("more.shoppingDesc")}
          onPress={() => router.push("/shopping-list")}
        />
        <MoreRow
          cartoon="essentials"
          title={t("more.essentials")}
          description={t("more.essentialsDesc")}
          onPress={() => router.push("/essentials")}
        />
        <MoreRow
          cartoon="price-check"
          title={t("more.labels")}
          description={t("more.labelsHint")}
          onPress={() => router.push("/labels")}
        />
        <MoreRow
          cartoon="archive"
          title={t("more.removed")}
          description={t("more.removedDesc")}
          last
          onPress={() => router.push("/removed")}
        />
      </View>
      </View>

      <View>
      {/* Safety and helpers */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.groupSafety")}</Text>
      <View style={styles.card}>
        <MoreRow
          cartoon="backup"
          title={t("more.backup")}
          description={t("more.backupDesc")}
          status={backupStatus}
          statusTone={backupOld ? "red" : "green"}
          onPress={() => router.push("/backup")}
        />
        <MoreRow
          cartoon="qr"
          title={t("more.qr")}
          description={t("more.qrDesc")}
          onPress={() => router.push("/payment-qr")}
        />
        <MoreRow
          cartoon="counter"
          title={t("more.counter")}
          description={t("more.counterDesc")}
          status={pinSet ? undefined : t("more.needsPin")}
          last
          onPress={askStartCounter}
        />
      </View>
      </View>

      <View>
      {/* Help & fixes: learning Sarry and the troubleshooting tools, on their
          own page (app/help.tsx) so More stays about running the store */}
      <View style={[styles.card, styles.groupGap]}>
        <MoreRow
          cartoon="tour"
          title={t("more.help")}
          description={t("more.helpDesc")}
          last
          onPress={() => router.push("/help")}
        />
      </View>
      </View>

      {/* Which version this phone has (from app.json), e.g. "Sarry 1.6.0" */}
      <Text style={styles.version}>{t("more.version", { version: Constants.expoConfig?.version ?? "?" })}</Text>
    </ScrollView>
    {pinModal}
    </View>
  );
}

// Sizes follow the Stitch "Iba Pa" code (design/stitch/v2/more.html)
function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: tabBarClearance, // room above the raised Scan button
    },
    flex1: {
      flex: 1,
    },
    // Space above a section title that follows a card
    groupGap: {
      marginTop: 18,
    },
    version: {
      marginTop: 16,
      textAlign: "center",
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },

    // Store card
    storeCard: {
      padding: 14,
      gap: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      marginBottom: 18,
      ...cardShadow, // a soft shadow instead of a border
    },
    storeTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    storeIcon: {
      width: 48,
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    storeName: {
      fontSize: font(17),
      fontFamily: fonts.title,
      color: colors.text,
    },
    storeSub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 1,
    },
    statsStrip: {
      flexDirection: "row",
      gap: 8,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    statLabel: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    statValue: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
      marginTop: 2,
    },

    // Settings and Lock buttons at the bottom of the store card
    storeButtons: {
      flexDirection: "row",
      gap: 8,
    },
    storeButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 48,
      paddingHorizontal: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    storeButtonText: {
      flexShrink: 1,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    onPill: {
      marginLeft: "auto",
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.green,
      backgroundColor: colors.greenBg,
      paddingHorizontal: 7,
      paddingVertical: 1,
      borderRadius: 999,
      overflow: "hidden",
    },
    offPill: {
      marginLeft: "auto",
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
      backgroundColor: colors.card,
      paddingHorizontal: 7,
      paddingVertical: 1,
      borderRadius: 999,
      overflow: "hidden",
    },

    // Finish setting up Sarry
    setupHead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    setupTitle: {
      flex: 1,
    },
    setupCount: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
      marginBottom: 8,
    },
    setupBar: {
      marginBottom: 10,
    },
    setupHide: {
      alignSelf: "center",
      marginTop: 10,
      marginBottom: 18,
    },
    setupAgain: {
      alignSelf: "center",
      marginBottom: 18,
    },
    setupHideText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },

    // Section titles
    sectionCaps: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: colors.textSoft,
      marginBottom: 8,
      marginLeft: 2,
    },
    // A group's card and its rows
    card: {
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
  });
}
