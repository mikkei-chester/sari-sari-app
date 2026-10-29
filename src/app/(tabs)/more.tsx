import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import Icon, { MIconName } from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import PressableScale from "@/components/PressableScale";
import { getAllProducts, getCustomersWithBalance, getSalesTotals, getSetting } from "@/db";
import { daysSince, localDateText } from "@/dates";
import { hasPin, isLockEnabled } from "@/lock";
import { logSpeed } from "@/speedLog";
import { cardShadow, Colors, fonts, formatPeso, radius, tabBarClearance } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { snapNeedsDevBuild } from "@/snap";

// The soft color pairs for the icon tiles
type Tone = "green" | "blue" | "purple" | "yellow" | "red" | "grey";

function toneColors(colors: Colors, tone: Tone): { background: string; color: string } {
  if (tone === "green") return { background: colors.greenBg, color: colors.green };
  if (tone === "blue") return { background: colors.blueBg, color: colors.blue };
  if (tone === "purple") return { background: colors.purpleBg, color: colors.purple };
  if (tone === "yellow") return { background: colors.yellowBg, color: colors.orange };
  if (tone === "red") return { background: colors.redBg, color: colors.red };
  return { background: colors.greyBg, color: colors.textSoft };
}

// One tool card in the 2-column grid (Stitch "Iba Pa"): an icon tile and an
// arrow on top, the name, one line about it, and maybe a status line
type ToolProps = {
  icon: MIconName;
  cartoon?: CartoonIconName; // Sarry's cartoon icon (used instead of `icon`)
  tone: Tone;
  title: string;
  description: string;
  status?: string;
  statusTone?: "red" | "green" | "purple";
  onPress: () => void;
};

function Tool(props: ToolProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const tone = toneColors(colors, props.tone);
  let statusColor = colors.textSoft;
  if (props.statusTone === "red") statusColor = colors.red;
  if (props.statusTone === "green") statusColor = colors.green;
  if (props.statusTone === "purple") statusColor = colors.purple;
  return (
    <PressableScale style={styles.tool} onPress={props.onPress} accessibilityLabel={`${props.title}. ${props.description}`}>
      <View style={styles.toolTop}>
        <View style={[styles.toolIcon, { backgroundColor: tone.background }]}>
          {props.cartoon !== undefined ? (
            <SarryIcon name={props.cartoon} size={font(26)} />
          ) : (
            <Icon name={props.icon} size={font(20)} color={tone.color} />
          )}
        </View>
        <Icon name="arrow-forward" size={font(18)} color={colors.textMuted} />
      </View>
      <Text style={styles.toolTitle} numberOfLines={1}>
        {props.title}
      </Text>
      <Text style={styles.toolDescription} numberOfLines={2}>
        {props.description}
      </Text>
      {props.status !== undefined ? (
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]} numberOfLines={1}>
            {props.status}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

// One row of the Settings card: icon, name, one line, and something on the right
type SettingRowProps = {
  icon: MIconName;
  cartoon?: CartoonIconName; // Sarry's cartoon icon (used instead of `icon`)
  title: string;
  description: string;
  right?: string; // e.g. "On"
  last?: boolean;
  onPress: () => void;
};

function SettingRow(props: SettingRowProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <PressableScale
      style={[styles.settingRow, props.last ? null : styles.settingLine]}
      onPress={props.onPress}
      accessibilityLabel={`${props.title}. ${props.description}`}
    >
      <View style={styles.settingIcon}>
        {props.cartoon !== undefined ? (
          <SarryIcon name={props.cartoon} size={font(24)} />
        ) : (
          <Icon name={props.icon} size={font(18)} color={colors.textSoft} />
        )}
      </View>
      <View style={styles.flex1}>
        <Text style={styles.settingTitle}>{props.title}</Text>
        <Text style={styles.settingDescription}>{props.description}</Text>
      </View>
      {props.right !== undefined ? <Text style={styles.settingRight}>{props.right}</Text> : null}
      <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
    </PressableScale>
  );
}

// This file is the route "/more" ("Iba Pa"), laid out like the Stitch design
// (design/stitch/v2/more.png): a store card with today's numbers, the store
// tools as a 2-column grid of cards, then the settings.
export default function MoreScreen() {
  const { colors, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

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
  // false until the first load is done: then the screen fades in whole
  const [loaded, setLoaded] = useState(false);

  // Read everything first (Promise.all = all at once, wait for all), then
  // set it together = one redraw. Before, it showed ₱0.00 and "Never backed
  // up" first and then flipped, and the Snap test card popped in late.
  async function load() {
    const started = Date.now(); // load time → the Expo terminal
    try {
      const [today, customers, products, backupAt, pin, lock, store, snap] = await Promise.all([
        getSalesTotals(db, 1),
        getCustomersWithBalance(db),
        getAllProducts(db),
        getSetting(db, "last_backup_at"),
        hasPin(),
        isLockEnabled(),
        getSetting(db, "store_name"),
        getSetting(db, "snap_details"),
      ]);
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

      {/* Store tools: a 2-column grid of cards */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionCaps}>{t("more.tools")}</Text>
        <Text style={styles.sectionHint}>{t("more.toolsCount", { count: simpleMode ? 7 : 10 })}</Text>
      </View>
      <View style={styles.toolGrid}>
        <Tool
          icon="cloud-upload"
          cartoon="backup"
          tone="blue"
          title={t("more.backup")}
          description={t("more.backupDesc")}
          status={backupStatus}
          statusTone={backupOld ? "red" : "green"}
          onPress={() => router.push("/backup")}
        />
        {simpleMode ? null : (
          <Tool
            icon="receipt"
            cartoon="history"
            tone="green"
            title={t("more.transactions")}
            description={t("more.transactionsDesc")}
            onPress={() => router.push("/transactions")}
          />
        )}
        <Tool
          icon="receipt-long"
          cartoon="receipts"
          tone="blue"
          title={t("more.receipts")}
          description={t("more.receiptsDesc")}
          onPress={() => router.push("/receipts")}
        />
        {simpleMode ? null : (
          <Tool
            icon="insights"
            cartoon="insights"
            tone="purple"
            title={t("more.insights")}
            description={t("more.insightsDesc")}
            status={lowCount > 0 ? t("more.lowCount", { count: lowCount }) : undefined}
            statusTone="red"
            onPress={() => router.push("/insights")}
          />
        )}
        {simpleMode ? null : (
          <Tool
            icon="account-balance-wallet"
            cartoon="close-day"
            tone="yellow"
            title={t("more.closings")}
            description={t("more.closingsDesc")}
            onPress={() => router.push("/closings")}
          />
        )}
        <Tool
          icon="shopping-basket"
          cartoon="essentials"
          tone="green"
          title={t("more.essentials")}
          description={t("more.essentialsDesc")}
          onPress={() => router.push("/essentials")}
        />
        <Tool
          icon="qr-code-2"
          cartoon="price-check"
          tone="green"
          title={t("more.labels")}
          description={t("more.labelsHint")}
          onPress={() => router.push("/labels")}
        />
        <Tool
          icon="archive"
          cartoon="archive"
          tone="grey"
          title={t("more.removed")}
          description={t("more.removedDesc")}
          onPress={() => router.push("/removed")}
        />
        <Tool
          icon="qr-code-2"
          cartoon="qr"
          tone="blue"
          title={t("more.qr")}
          description={t("more.qrDesc")}
          onPress={() => router.push("/payment-qr")}
        />
        <Tool
          icon="point-of-sale"
          cartoon="counter"
          tone="green"
          title={t("more.counter")}
          description={t("more.counterDesc")}
          status={pinSet ? undefined : t("more.needsPin")}
          statusTone="red"
          onPress={() => router.push("/security")}
        />
      </View>

      {/* Settings */}
      <Text style={styles.sectionCaps}>{t("more.settingsGroup")}</Text>
      <View style={styles.settingsCard}>
        <SettingRow
          icon="tune"
          cartoon="settings"
          title={t("more.settings")}
          description={t("more.settingsHint")}
          onPress={() => router.push("/settings")}
        />
        <SettingRow
          icon="lock"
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
      <View style={styles.settingsCard}>
        {/* For testing in the store: problems the app wrote down */}
        <SettingRow
          icon="bug-report"
          cartoon="bug"
          title={t("more.errorLog")}
          description={t("more.errorLogDesc")}
          onPress={() => router.push("/error-log")}
        />
        {/* How fast it is on this phone (also in the real app) */}
        <SettingRow
          icon="speed"
          cartoon="speed"
          title={t("more.speedTest")}
          description={t("more.speedTestDesc")}
          last={!showSnapTest}
          onPress={() => router.push("/speed-test")}
        />
        {showSnapTest ? (
          <SettingRow
            icon="photo-camera"
            cartoon="camera"
            title={t("more.snapTest")}
            description={t("more.snapTestDesc")}
            last
            onPress={() => router.push("/snap-test")}
          />
        ) : null}
      </View>

      {/* Which version this phone has (from app.json), e.g. "Sarry 1.6.0" */}
      <Text style={styles.version}>{t("more.version", { version: Constants.expoConfig?.version ?? "?" })}</Text>
    </ScrollView>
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

    // Section titles
    sectionRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
    },
    sectionCaps: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: colors.textSoft,
      marginBottom: 8,
      marginLeft: 2,
    },
    sectionHint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },

    // Tool cards, 2 per row
    toolGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      rowGap: 8,
      marginBottom: 18,
    },
    tool: {
      width: "49%",
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    toolTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    toolIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    toolTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    toolDescription: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
      minHeight: font(12) * 2.7, // 2 lines, so the cards line up
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 6,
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

    // Settings card
    settingsCard: {
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    settingRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 60,
      paddingVertical: 10,
    },
    settingLine: {
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    settingIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    settingTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    settingDescription: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 1,
    },
    settingRight: {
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
