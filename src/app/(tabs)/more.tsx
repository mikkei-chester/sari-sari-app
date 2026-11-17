import Constants from "expo-constants";
import { Href, router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { useAskStartCounter } from "@/components/AppLock";
import Icon from "@/components/Icon";
import { usePinGate } from "@/components/PinGate";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import PressableScale from "@/components/PressableScale";
import ProgressBar from "@/components/ProgressBar";
import { getAllProducts, getCustomersWithBalance, getSalesTotals, getSetting, setSetting } from "@/db";
import { getSetupSteps, SetupStep } from "@/setupChecklist";
import { daysSince, localDateText } from "@/dates";
import { hasPin, isLockEnabled } from "@/lock";
import { logSpeed } from "@/speedLog";
import { cardShadow, fonts, formatPeso, radius, tabBarClearance } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { snapNeedsDevBuild } from "@/snap";

// One row: its cartoon, its name, one line about it, and maybe a warning line
// or a small on / off on the right
type RowProps = {
  cartoon: CartoonIconName;
  title: string;
  description: string;
  status?: string; // a dot and a short line, e.g. "Never backed up"
  statusTone?: "red" | "green";
  right?: string; // e.g. "On"
  last?: boolean; // the last row in a card has no line under it
  onPress: () => void;
};

function Row(props: RowProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const statusColor = props.statusTone === "green" ? colors.green : colors.red;
  return (
    <PressableScale
      style={[styles.row, props.last ? null : styles.rowLine]}
      onPress={props.onPress}
      accessibilityLabel={`${props.title}. ${props.description}${props.status !== undefined ? ". " + props.status : ""}`}
    >
      <View style={styles.rowIcon}>
        <SarryIcon name={props.cartoon} size={font(24)} />
      </View>
      <View style={styles.flex1}>
        <Text style={styles.rowTitle}>{props.title}</Text>
        <Text style={styles.rowDescription}>{props.description}</Text>
        {props.status !== undefined ? (
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>{props.status}</Text>
          </View>
        ) : null}
      </View>
      {props.right !== undefined ? <Text style={styles.rowRight}>{props.right}</Text> : null}
      <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
    </PressableScale>
  );
}

// This file is the route "/more" ("Iba Pa"), laid out like the Stitch design
// (design/stitch/v2/more.png): a store card with today's numbers, then rows
// grouped by job, so a tool is found by what it's for.
export default function MoreScreen() {
  const { colors, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();
  const askStartCounter = useAskStartCounter(askPin);

  // The numbers and statuses the cards show
  const [salesToday, setSalesToday] = useState(0);
  const [drawerCash, setDrawerCash] = useState(0);
  const [utangTotal, setUtangTotal] = useState(0);
  const [lowCount, setLowCount] = useState(0);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [pinSet, setPinSet] = useState(false);
  const [lockOn, setLockOn] = useState(false);
  const [storeName, setStoreName] = useState<string | null>(null);
  const [snapDetails, setSnapDetails] = useState(false); // Sarry Dev: show Snap test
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
      const [today, customers, products, backupAt, pin, lock, store, snap, setupHiddenText] = await Promise.all([
        getSalesTotals(db, 1),
        getCustomersWithBalance(db),
        getAllProducts(db),
        getSetting(db, "last_backup_at"),
        hasPin(),
        isLockEnabled(),
        getSetting(db, "store_name"),
        getSetting(db, "snap_details"),
        getSetting(db, "setup_card_hidden"),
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
      setDrawerCash(today.cashExpected);
      setUtangTotal(total);
      setLowCount(products.filter((p) => p.trackStock && p.stock <= p.lowStockLevel).length);
      setLastBackupAt(backupAt);
      setPinSet(pin);
      setLockOn(lock);
      setStoreName(store);
      setSnapDetails(snap === "1");
      setSetupSteps(steps);
      setSetupHidden(setupHiddenText === "1");
      setLoaded(true);
      logSpeed("more", Date.now() - started);
    } catch (error) {
      console.log("Couldn't load the More screen:", error);
      setLoaded(true); // show the screen anyway (the tools still work)
    }
  }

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

  // Snap test: only in the Sarry Dev build (__DEV__ is false in the real APK;
  // Expo Go can't run Snap), and only when Settings → Scanning → Show Snap
  // details is on
  const showSnapTest = __DEV__ && !snapNeedsDevBuild() && snapDetails;

  // Setup: how many steps are done, and the ones still to do
  const setupDone = setupSteps.filter((step) => step.done).length;
  const setupTodo = setupSteps.filter((step) => !step.done);
  const showSetup = !setupHidden && setupTodo.length > 0;

  function hideSetup() {
    setSetupHidden(true);
    setSetting(db, "setup_card_hidden", "1").catch((error) => console.log("Couldn't hide:", error));
  }

  // Hidden by mistake? One quiet line brings the steps back
  function showSetupAgain() {
    setSetupHidden(false);
    setSetting(db, "setup_card_hidden", "0").catch((error) => console.log("Couldn't show:", error));
  }

  // Not loaded yet: an empty screen for a moment, then it all fades in at once
  if (!loaded) {
    return <View style={styles.flex1} />;
  }

  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.flex1}>
    <ScrollView contentContainerStyle={styles.screen}>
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
            <Text style={[styles.statValue, { color: colors.green }]}>{formatPeso(salesToday)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.statLabel}>{t("more.utangOut")}</Text>
            <Text style={[styles.statValue, { color: colors.purple }]}>{formatPeso(utangTotal)}</Text>
          </View>
          <View style={styles.flex1}>
            <Text style={styles.statLabel}>{t("more.drawerCash")}</Text>
            <Text style={styles.statValue}>{formatPeso(drawerCash)}</Text>
          </View>
        </View>
      </View>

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
              <Row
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

      {/* Money. Simple mode hides what's about reports and tubo */}
      <Text style={styles.sectionCaps}>{t("more.groupMoney")}</Text>
      <View style={styles.card}>
        <Row
          cartoon="streak"
          title={t("more.streak")}
          description={t("more.streakDesc")}
          onPress={() => router.push("/streak")}
        />
        {simpleMode ? null : (
          <Row
            cartoon="history"
            title={t("more.transactions")}
            description={t("more.transactionsDesc")}
            onPress={() => router.push("/transactions")}
          />
        )}
        {/* GCash / Maya / Load SIM: what each has, tap a card to correct it */}
        <Row
          cartoon="phone"
          title={t("services.walletsTitle")}
          description={t("more.walletsDesc")}
          onPress={() => router.push("/services")}
        />
        <Row
          cartoon="receipts"
          title={t("more.receipts")}
          description={t("more.receiptsDesc")}
          last={simpleMode}
          onPress={() => router.push("/receipts")}
        />
        {simpleMode ? null : (
          <>
            <Row
              cartoon="expenses"
              title={t("home.tileExpenses")}
              description={t("more.expensesDesc")}
              onPress={() => router.push("/expenses")}
            />
            <Row
              cartoon="calendar"
              title={t("more.monthly")}
              description={t("more.monthlyDesc")}
              onPress={() => router.push("/monthly")}
            />
            <Row
              cartoon="close-day"
              title={t("more.closings")}
              description={t("more.closingsDesc")}
              onPress={() => router.push("/closings")}
            />
            <Row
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

      {/* Products */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.groupProducts")}</Text>
      <View style={styles.card}>
        <Row
          cartoon="shopping-list"
          title={t("more.shopping")}
          description={t("more.shoppingDesc")}
          onPress={() => router.push("/shopping-list")}
        />
        <Row
          cartoon="essentials"
          title={t("more.essentials")}
          description={t("more.essentialsDesc")}
          onPress={() => router.push("/essentials")}
        />
        <Row
          cartoon="price-check"
          title={t("more.labels")}
          description={t("more.labelsHint")}
          onPress={() => router.push("/labels")}
        />
        <Row
          cartoon="archive"
          title={t("more.removed")}
          description={t("more.removedDesc")}
          last
          onPress={() => router.push("/removed")}
        />
      </View>

      {/* Safety and helpers */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.groupSafety")}</Text>
      <View style={styles.card}>
        <Row
          cartoon="backup"
          title={t("more.backup")}
          description={t("more.backupDesc")}
          status={backupStatus}
          statusTone={backupOld ? "red" : "green"}
          onPress={() => router.push("/backup")}
        />
        <Row
          cartoon="qr"
          title={t("more.qr")}
          description={t("more.qrDesc")}
          onPress={() => router.push("/payment-qr")}
        />
        <Row
          cartoon="counter"
          title={t("more.counter")}
          description={t("more.counterDesc")}
          status={pinSet ? undefined : t("more.needsPin")}
          last
          onPress={askStartCounter}
        />
      </View>

      {/* Settings */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.settingsGroup")}</Text>
      <View style={styles.card}>
        {/* The how-tos, the tour again and common questions */}
        <Row
          cartoon="tour"
          title={t("more.learn")}
          description={t("more.learnDesc")}
          onPress={() => router.push("/learn")}
        />
        <Row
          cartoon="settings"
          title={t("more.settings")}
          description={t("more.settingsHint")}
          onPress={() => router.push("/settings")}
        />
        <Row
          cartoon="pin-lock"
          title={t("more.pin")}
          description={t("more.pinHint")}
          right={lockOn ? t("more.on") : t("more.off")}
          last
          onPress={() => router.push("/security")}
        />
      </View>

      {/* For troubleshooting: tools to find problems, not for running the
          store, so they sit at the bottom instead of among the store tools */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.troubleshootGroup")}</Text>
      <View style={styles.card}>
        {/* For testing in the store: problems the app wrote down */}
        <Row
          cartoon="bug"
          title={t("more.errorLog")}
          description={t("more.errorLogDesc")}
          onPress={() => router.push("/error-log")}
        />
        {/* How fast it is on this phone (also in the real app) */}
        <Row
          cartoon="speed"
          title={t("more.speedTest")}
          description={t("more.speedTestDesc")}
          last={!showSnapTest}
          onPress={() => router.push("/speed-test")}
        />
        {showSnapTest ? (
          <Row
            cartoon="camera"
            title={t("more.snapTest")}
            description={t("more.snapTestDesc")}
            last
            onPress={() => router.push("/snap-test")}
          />
        ) : null}
      </View>

      {/* About Sarry: what it is and isn't (not a BIR POS, no official
          receipts, data only on this phone, not connected to GCash / Maya) */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("disclaimer.aboutTitle")}</Text>
      <View style={[styles.card, styles.aboutCard]}>
        <Text style={styles.aboutText}>{t("disclaimer.about")}</Text>
        <Text style={[styles.aboutText, styles.aboutGap]}>{t("disclaimer.aboutData")}</Text>
      </View>

      {/* Which version this phone has (from app.json), e.g. "Sarry 1.6.0" */}
      <Text style={styles.version}>{t("more.version", { version: Constants.expoConfig?.version ?? "?" })}</Text>
    </ScrollView>
    {pinModal}
    </Animated.View>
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
    // About Sarry card: plain text inside the usual card
    aboutCard: {
      paddingVertical: 12,
    },
    aboutText: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
      lineHeight: font(19),
    },
    aboutGap: {
      marginTop: 8,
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
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 3,
    },
    statusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    statusText: {
      flex: 1,
      fontSize: font(11),
      fontFamily: fonts.label,
    },

    // A group's card and its rows
    card: {
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 60,
      paddingVertical: 10,
    },
    rowLine: {
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    rowIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    rowTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    rowDescription: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 1,
    },
    rowRight: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.green,
      backgroundColor: colors.greenBg,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      overflow: "hidden",
    },
  });
}
