import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Pressable, ScrollView, Share, StyleSheet, Switch, Text, View } from "react-native";

import Icon from "@/components/Icon";
import { IconName } from "@/components/Button";
import Card from "@/components/Card";
import NothingPhotosCard from "@/components/NothingPhotosCard";
import { ClosedState, closeStore, dayFromToday, getClosedState, openStore } from "@/closed";
import { shortDate } from "@/utang";
import Header from "@/components/Header";
import Input from "@/components/Input";
import ListRow from "@/components/ListRow";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import { getSetting, setSetting } from "@/db";
import {
  allowNotifications,
  CLOSE_TIMES,
  DEFAULT_CLOSE_HOUR,
  DEFAULT_LOW_HOUR,
  LOW_TIMES,
  Notifications,
  planReminders,
} from "@/notify";
import { scanOk, setScanSoundOn } from "@/feedback";
import { LanguageSetting, LANGUAGES } from "@/i18n";
import { fonts, parsePeso, TextSize } from "@/theme";
import { Theme, ThemeSetting, useStyles, useTheme } from "@/useTheme";
import { snapNeedsDevBuild } from "@/snap";
import { hasWalletAccess, openWalletAccessSettings, walletWatchAvailable } from "@/walletWatch";

// The choices, as lists, so the screen can draw one row per choice.
// The words are translation KEYS (the screen turns them into words with t()).
// What Home shows under the tiles (setting "home_products")
type HomeProducts = "all" | "quick" | "hidden";
const HOME_PRODUCT_CHOICES: {
  value: HomeProducts;
  title: "settings.homeProductsAll" | "settings.homeProductsQuick" | "settings.homeProductsHidden";
  subtitle: "settings.homeProductsAllHint" | "settings.homeProductsQuickHint" | "settings.homeProductsHiddenHint";
  icon: IconName;
}[] = [
  { value: "all", title: "settings.homeProductsAll", subtitle: "settings.homeProductsAllHint", icon: "grid-outline" },
  { value: "quick", title: "settings.homeProductsQuick", subtitle: "settings.homeProductsQuickHint", icon: "star-outline" },
  { value: "hidden", title: "settings.homeProductsHidden", subtitle: "settings.homeProductsHiddenHint", icon: "search-outline" },
];

const THEME_CHOICES: {
  value: ThemeSetting;
  title: "settings.themeSystem" | "settings.themeLight" | "settings.themeDark";
  subtitle: "settings.themeSystemHint" | "settings.themeLightHint" | "settings.themeDarkHint";
  icon: IconName;
}[] = [
  { value: "system", title: "settings.themeSystem", subtitle: "settings.themeSystemHint", icon: "phone-portrait-outline" },
  { value: "light", title: "settings.themeLight", subtitle: "settings.themeLightHint", icon: "sunny-outline" },
  { value: "dark", title: "settings.themeDark", subtitle: "settings.themeDarkHint", icon: "moon-outline" },
];

const TEXT_SIZE_CHOICES: {
  value: TextSize;
  title: "settings.sizeSmall" | "settings.sizeNormal" | "settings.sizeLarge" | "settings.sizeXlarge";
}[] = [
  { value: "small", title: "settings.sizeSmall" },
  { value: "normal", title: "settings.sizeNormal" },
  { value: "large", title: "settings.sizeLarge" },
  { value: "xlarge", title: "settings.sizeXlarge" },
];

// This file is the route "/settings": how the app looks and which language.
// Changes show right away (every screen redraws) and are saved.
export default function SettingsScreen() {
  // The GCash helper: on when Sarry has notification access (checked again
  // when coming back from Android's settings)
  const [walletOn, setWalletOn] = useState(hasWalletAccess());
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setWalletOn(hasWalletAccess());
      }
    });
    return () => subscription.remove();
  }, []);

  const {
    colors,
    font,
    themeSetting,
    setThemeSetting,
    textSize,
    setTextSize,
    languageSetting,
    setLanguageSetting,
    simpleMode,
    setSimpleMode,
    sarryOn,
    setSarryOn,
  } = useTheme();
  // Turning Simple mode OFF needs the owner's PIN (if one is set)
  const { askPin, pinModal } = usePinGate();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  // The store's name (shown on Home and More); saved when you leave the box
  const [storeName, setStoreName] = useState("");
  // Today's sales goal, as typed ("" = no goal)
  const [goalText, setGoalText] = useState("");
  // Beep on a good scan (the vibration is always on)
  const [soundOn, setSoundOn] = useState(true);
  // Snap: sell by itself when Sarry is very sure (off by default)
  const [snapAuto, setSnapAuto] = useState(true);
  // How many "Not an item" photos there are (null = not known yet)
  const [nothingCount, setNothingCount] = useState<number | null>(null);
  // Snap: recognize items without tapping Snap (on unless turned off)
  const [handsFree, setHandsFree] = useState(true);
  const [snapDetails, setSnapDetails] = useState(false); // Sarry Dev: Snap details + Snap test
  // Reminders (phone notifications): which are on, and the closing hour
  const [remindLow, setRemindLow] = useState(false);
  const [remindClose, setRemindClose] = useState(false);
  const [remindBackup, setRemindBackup] = useState(false);
  const [remindWeekly, setRemindWeekly] = useState(false);
  const [closeHour, setCloseHour] = useState(DEFAULT_CLOSE_HOUR);
  const [lowHour, setLowHour] = useState(DEFAULT_LOW_HOUR);
  const [homeProducts, setHomeProducts] = useState<HomeProducts>("all");
  // Home sections you can hide (both shown unless switched off)
  const [showMoney, setShowMoney] = useState(true);
  const [showTiles, setShowTiles] = useState(true);
  // Sarado muna: is the store closed, and until when
  const [closedState, setClosedState] = useState<ClosedState>({ closed: false, until: null });
  const [notAllowed, setNotAllowed] = useState(false);
  // When the last automatic backup was made (UTC text, null = never)
  const [autoBackupAt, setAutoBackupAt] = useState<string | null>(null);

  useEffect(() => {
    getSetting(db, "store_name")
      .then((saved) => setStoreName(saved ?? ""))
      .catch((error) => console.log("Couldn't load the store name:", error));
    async function loadReminders() {
      setRemindLow((await getSetting(db, "notif_low")) === "1");
      setRemindClose((await getSetting(db, "notif_close")) === "1");
      setRemindBackup((await getSetting(db, "notif_backup")) === "1");
      setRemindWeekly((await getSetting(db, "notif_weekly")) === "1");
      const hour = Number(await getSetting(db, "notif_close_hour"));
      setCloseHour(CLOSE_TIMES.includes(hour) ? hour : DEFAULT_CLOSE_HOUR);
      const low = Number(await getSetting(db, "notif_low_hour"));
      setLowHour(LOW_TIMES.includes(low) ? low : DEFAULT_LOW_HOUR);
    }
    loadReminders().catch((error) => console.log("Couldn't load the reminders:", error));
    getClosedState(db)
      .then(setClosedState)
      .catch((error) => console.log("Couldn't load the closed state:", error));
    getSetting(db, "home_show_money")
      .then((saved) => setShowMoney(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Home choice:", error));
    getSetting(db, "home_show_tiles")
      .then((saved) => setShowTiles(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Home choice:", error));
    getSetting(db, "home_products")
      .then((saved) => setHomeProducts(saved === "quick" || saved === "hidden" ? saved : "all"))
      .catch((error) => console.log("Couldn't load the Home choice:", error));
    getSetting(db, "auto_backup_at")
      .then(setAutoBackupAt)
      .catch((error) => console.log("Couldn't load the backup time:", error));
    // "Snap sells items it knows": ON unless turned off (since 2026-10-29,
    // 810589d: only items with 3 right picks in a row sell by themselves).
    // Since 2026-11-05 it also needs "Not an item" photos (snap.ts resultFor).
    getSetting(db, "snap_sells_itself")
      .then((saved) => setSnapAuto(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getSetting(db, "snap_hands_free")
      .then((saved) => setHandsFree(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getSetting(db, "snap_details")
      .then((saved) => setSnapDetails(saved === "1"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getSetting(db, "scan_sound")
      .then((saved) => setSoundOn(saved !== "0"))
      .catch((error) => console.log("Couldn't load the scan sound:", error));
    getSetting(db, "daily_goal")
      .then((saved) => setGoalText(saved ?? ""))
      .catch((error) => console.log("Couldn't load the goal:", error));
  }, []);

  function toggleHandsFree(on: boolean) {
    setHandsFree(on);
    setSetting(db, "snap_hands_free", on ? "1" : "0").catch((error) =>
      console.log("Couldn't save the Snap choice:", error)
    );
  }

  function toggleSnapDetails(on: boolean) {
    setSnapDetails(on);
    setSetting(db, "snap_details", on ? "1" : "0").catch((error) =>
      console.log("Couldn't save the Snap choice:", error)
    );
  }

  function toggleSnapAuto(on: boolean) {
    setSnapAuto(on);
    setSetting(db, "snap_sells_itself", on ? "1" : "0").catch((error) =>
      console.log("Couldn't save the Snap choice:", error)
    );
  }

  function toggleSound(on: boolean) {
    setSoundOn(on);
    setScanSoundOn(on);
    if (on) {
      scanOk(); // let them hear it
    }
    setSetting(db, "scan_sound", on ? "1" : "0").catch((error) =>
      console.log("Couldn't save the scan sound:", error)
    );
  }

  // Turn one reminder on/off. Turning one ON asks Android for permission
  // (once); then all reminders are planned again.
  async function setReminder(key: "notif_low" | "notif_close" | "notif_backup" | "notif_weekly", on: boolean) {
    if (key === "notif_low") setRemindLow(on);
    if (key === "notif_close") setRemindClose(on);
    if (key === "notif_backup") setRemindBackup(on);
    if (key === "notif_weekly") setRemindWeekly(on);
    try {
      if (on) {
        const allowed = await allowNotifications();
        setNotAllowed(!allowed);
      }
      await setSetting(db, key, on ? "1" : "0");
      await planReminders(db);
    } catch (error) {
      console.log("Couldn't save the reminder:", error);
    }
  }

  // Sarado muna: close until a day (null = no end date), or open again.
  // Then plan the reminders again (none while closed).
  async function setClosed(until: string | null, open: boolean) {
    try {
      if (open) {
        await openStore(db);
      } else {
        await closeStore(db, until);
      }
      setClosedState(await getClosedState(db));
      await planReminders(db);
    } catch (error) {
      console.log("Couldn't change the closed state:", error);
    }
  }

  // The phone's share menu (SMS, Messenger…) with a polite "we're closed"
  function tellSuki(until: string | null) {
    const message =
      until !== null ? t("closed.message", { date: shortDate(until) }) : t("closed.messageNoEnd");
    Share.share({ message: message }).catch((error) => console.log("Couldn't share:", error));
  }

  // A reminder's time chip: save it, then plan the reminders again
  async function chooseHour(key: "notif_low_hour" | "notif_close_hour", hour: number) {
    if (key === "notif_low_hour") {
      setLowHour(hour);
    } else {
      setCloseHour(hour);
    }
    try {
      await setSetting(db, key, String(hour));
      await planReminders(db);
    } catch (error) {
      console.log("Couldn't save the hour:", error);
    }
  }

  // Empty, 0 or not a number → no goal (the bar on Home hides)
  function saveGoal() {
    const goal = parsePeso(goalText); // "1,000" works too
    let toSave: string | null = null;
    if (goalText.trim() !== "" && !Number.isNaN(goal) && goal > 0) {
      toSave = String(goal);
    } else {
      setGoalText("");
    }
    setSetting(db, "daily_goal", toSave).catch((error) => console.log("Couldn't save the goal:", error));
  }

  function saveStoreName() {
    const clean = storeName.trim();
    setSetting(db, "store_name", clean === "" ? null : clean).catch((error) =>
      console.log("Couldn't save the store name:", error)
    );
  }
  const { t } = useTranslation();

  // A ✓ on the chosen row
  function check(chosen: boolean) {
    return chosen ? (
      <Icon name="check-circle" size={font(24)} color={colors.green} />
    ) : (
      <Icon name="radio-button-unchecked" size={font(24)} color={colors.border} />
    );
  }

  // "Same as the phone" + the 3 languages
  const languageChoices: { value: LanguageSetting; title: string }[] = [
    { value: "system", title: t("settings.languageSystem") },
  ];
  for (const language of LANGUAGES) {
    languageChoices.push({ value: language.value, title: language.name });
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header title={t("settings.store")} />
      <Card>
        <Input
          label={t("settings.storeName")}
          placeholder={t("settings.storeNamePlaceholder")}
          value={storeName}
          onChangeText={setStoreName}
          onBlur={saveStoreName}
          onSubmitEditing={saveStoreName}
          returnKeyType="done"
        />
        <Text style={styles.note}>{t("settings.storeNameHint")}</Text>
        <Input
          label={t("settings.dailyGoal")}
          prefix="₱"
          placeholder="2000"
          keyboardType="number-pad"
          value={goalText}
          onChangeText={setGoalText}
          onBlur={saveGoal}
          onSubmitEditing={saveGoal}
          returnKeyType="done"
          containerStyle={styles.goalInput}
        />
        <Text style={styles.note}>{t("settings.dailyGoalHint")}</Text>
      </Card>

      <Header title={t("closed.title")} />
      <Card>
        <Text style={styles.note}>{t("closed.hint")}</Text>
        {closedState.closed ? (
          <View style={styles.closedBox}>
            <Text style={styles.switchTitle}>
              {closedState.until !== null ? t("closed.closedUntil", { date: shortDate(closedState.until) }) : t("closed.closedNoEnd")}
            </Text>
            <View style={styles.hourRow}>
              <Pressable style={[styles.hourChip, styles.hourChipOn]} onPress={() => setClosed(null, true)} accessibilityRole="button">
                <Text style={[styles.hourText, styles.hourTextOn]}>{t("closed.openNow")}</Text>
              </Pressable>
              <Pressable style={styles.hourChip} onPress={() => tellSuki(closedState.until)} accessibilityRole="button">
                <Text style={styles.hourText}>{t("closed.tellSuki")}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.closedBox}>
            <Text style={styles.note}>{t("closed.closeFor")}</Text>
            <View style={styles.hourRow}>
              {(
                [
                  { label: t("closed.today"), days: 0 },
                  { label: t("closed.tomorrow"), days: 1 },
                  { label: t("closed.days3"), days: 2 },
                  { label: t("closed.week"), days: 6 },
                  { label: t("closed.noEnd"), days: -1 },
                ] as const
              ).map((choice) => (
                <Pressable
                  key={choice.days}
                  style={styles.hourChip}
                  onPress={() => setClosed(choice.days < 0 ? null : dayFromToday(choice.days), false)}
                  accessibilityRole="button"
                >
                  <Text style={styles.hourText}>{choice.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </Card>

      <Header title={t("settings.homeProductsTitle")} />
      <Card>
        {/* Two sections that can be switched off, for a shorter Home */}
        {(
          [
            { key: "home_show_money", title: t("settings.homeShowMoney"), hint: t("settings.homeShowMoneyHint"), on: showMoney, set: setShowMoney },
            { key: "home_show_tiles", title: t("settings.homeShowTiles"), hint: t("settings.homeShowTilesHint"), on: showTiles, set: setShowTiles },
          ] as const
        ).map((item) => (
          <View key={item.key} style={[styles.switchRow, styles.reminderRow]}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>{item.title}</Text>
              <Text style={styles.note}>{item.hint}</Text>
            </View>
            <Switch
              value={item.on}
              onValueChange={(on) => {
                item.set(on);
                setSetting(db, item.key, on ? "1" : "0").catch((error) => console.log("Couldn't save the Home choice:", error));
              }}
              trackColor={{ false: colors.border, true: colors.green }}
              thumbColor={colors.white}
              accessibilityLabel={item.title}
            />
          </View>
        ))}
        <Text style={[styles.note, styles.homeProductsLabel]}>{t("settings.homeProductsLabel")}</Text>
        {HOME_PRODUCT_CHOICES.map((choice, index) => (
          <ListRow
            key={choice.value}
            icon={choice.icon}
            tone="green"
            title={t(choice.title)}
            subtitle={t(choice.subtitle)}
            right={check(homeProducts === choice.value)}
            onPress={() => {
              setHomeProducts(choice.value);
              setSetting(db, "home_products", choice.value).catch((error) =>
                console.log("Couldn't save the Home choice:", error)
              );
            }}
            last={index === HOME_PRODUCT_CHOICES.length - 1}
          />
        ))}
      </Card>

      <Header title={t("settings.simpleTitle")} />
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("settings.simpleMode")}</Text>
            <Text style={styles.note}>{t("settings.simpleHint")}</Text>
          </View>
          <Switch
            value={simpleMode}
            onValueChange={(on) => {
              if (on) {
                setSimpleMode(true);
              } else {
                // askPin runs this right away when no PIN is set
                askPin(() => setSimpleMode(false));
              }
            }}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("settings.simpleMode")}
          />
        </View>
      </Card>

      <Header title={t("settings.remindersTitle")} />
      <Card>
        <Text style={styles.note}>{t("settings.remindersHint")}</Text>
        {/* Expo Go (testing): notifications aren't loaded there */}
        {Notifications === null ? <Text style={styles.note}>{t("settings.remindExpoGo")}</Text> : null}
        {notAllowed && Notifications !== null ? <Text style={[styles.note, { color: colors.red }]}>{t("settings.remindNotAllowed")}</Text> : null}
        {(
          [
            { key: "notif_low", label: t("settings.remindLow"), on: remindLow },
            { key: "notif_close", label: t("settings.remindClose"), on: remindClose },
            { key: "notif_backup", label: t("settings.remindBackup"), on: remindBackup },
            { key: "notif_weekly", label: t("settings.remindWeekly"), on: remindWeekly },
          ] as const
        ).map((item) => (
          <View key={item.key}>
            <View style={[styles.switchRow, styles.reminderRow]}>
              <Text style={[styles.switchTitle, styles.switchText]}>{item.label}</Text>
              <Switch
                value={item.on}
                onValueChange={(on) => setReminder(item.key, on)}
                trackColor={{ false: colors.border, true: colors.green }}
                thumbColor={colors.white}
                accessibilityLabel={item.label}
              />
            </View>
            {/* When it's on: pick the time (low stock 6–10 AM, close the day 6–9 PM) */}
            {(item.key === "notif_low" || item.key === "notif_close") && item.on ? (
              <View style={styles.hourRow}>
                {(item.key === "notif_low" ? LOW_TIMES : CLOSE_TIMES).map((hour) => {
                  const chosen = (item.key === "notif_low" ? lowHour : closeHour) === hour;
                  return (
                    <Pressable
                      key={hour}
                      style={[styles.hourChip, chosen ? styles.hourChipOn : null]}
                      onPress={() => chooseHour(item.key === "notif_low" ? "notif_low_hour" : "notif_close_hour", hour)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: chosen }}
                    >
                      <Text style={[styles.hourText, chosen ? styles.hourTextOn : null]}>
                        {hour < 12 ? `${hour} AM` : `${hour - 12} PM`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        ))}
      </Card>

      <Header title={t("settings.sarryTitle")} />
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("settings.sarryOn")}</Text>
            <Text style={styles.note}>{t("settings.sarryHint")}</Text>
          </View>
          <Switch
            value={sarryOn}
            onValueChange={setSarryOn}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("settings.sarryOn")}
          />
        </View>
      </Card>

      <Header title={t("settings.scanning")} />
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("settings.scanSound")}</Text>
            <Text style={styles.note}>{t("settings.scanSoundHint")}</Text>
          </View>
          <Switch
            value={soundOn}
            onValueChange={toggleSound}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("settings.scanSound")}
          />
        </View>
        {/* Snap choices: only where Snap can run (not Expo Go) */}
        {snapNeedsDevBuild() ? null : (
          <View style={[styles.switchRow, styles.switchRowGap]}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>{t("settings.handsFree")}</Text>
              <Text style={styles.note}>{t("settings.handsFreeHint")}</Text>
            </View>
            <Switch
              value={handsFree}
              onValueChange={toggleHandsFree}
              trackColor={{ false: colors.border, true: colors.green }}
              thumbColor={colors.white}
              accessibilityLabel={t("settings.handsFree")}
            />
          </View>
        )}
        {snapNeedsDevBuild() ? null : (
          <View style={[styles.switchRow, styles.switchRowGap]}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>{t("settings.snapAuto")}</Text>
              <Text style={styles.note}>{t("settings.snapAutoHint")}</Text>
              {/* On, but nothing to compare a hand or the counter with yet:
                  Snap keeps asking until there's a "Not an item" photo */}
              {snapAuto && nothingCount === 0 ? (
                <Text style={[styles.note, { color: colors.orange }]}>{t("settings.snapAutoNeedsNothing")}</Text>
              ) : null}
            </View>
            <Switch
              value={snapAuto}
              onValueChange={toggleSnapAuto}
              trackColor={{ false: colors.border, true: colors.green }}
              thumbColor={colors.white}
              accessibilityLabel={t("settings.snapAuto")}
            />
          </View>
        )}
        {/* For testing Snap: Sarry Dev only (__DEV__ is false in the real app) */}
        {!__DEV__ || snapNeedsDevBuild() ? null : (
          <View style={[styles.switchRow, styles.switchRowGap]}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>{t("settings.snapDetails")}</Text>
              <Text style={styles.note}>{t("settings.snapDetailsHint")}</Text>
            </View>
            <Switch
              value={snapDetails}
              onValueChange={toggleSnapDetails}
              trackColor={{ false: colors.border, true: colors.green }}
              thumbColor={colors.white}
              accessibilityLabel={t("settings.snapDetails")}
            />
          </View>
        )}
      </Card>
      {/* What Snap should ignore (empty counter, hand, face): every user can
          reach it here (it used to be only in Snap test, a Sarry Dev screen) */}
      {snapNeedsDevBuild() ? null : <NothingPhotosCard style={styles.nothingCard} onCount={setNothingCount} />}

      <Header title={t("settings.theme")} />
      <Card>
        {THEME_CHOICES.map((choice, index) => (
          <ListRow
            key={choice.value}
            icon={choice.icon}
            tone="green"
            title={t(choice.title)}
            subtitle={t(choice.subtitle)}
            right={check(themeSetting === choice.value)}
            onPress={() => setThemeSetting(choice.value)}
            last={index === THEME_CHOICES.length - 1}
          />
        ))}
      </Card>

      <Header title={t("settings.textSize")} />
      <Card>
        {TEXT_SIZE_CHOICES.map((choice, index) => (
          <ListRow
            key={choice.value}
            icon="text-outline"
            tone="blue"
            title={t(choice.title)}
            right={check(textSize === choice.value)}
            onPress={() => setTextSize(choice.value)}
            last={index === TEXT_SIZE_CHOICES.length - 1}
          />
        ))}
      </Card>

      <Header title={t("settings.language")} />
      <Card>
        {languageChoices.map((choice, index) => (
          <ListRow
            key={choice.value}
            icon="language-outline"
            tone="purple"
            title={choice.title}
            // Tagalog and Bisaya aren't translated yet (src/i18n/tl.ts, ceb.ts
            // are empty): say so, instead of a choice that shows English
            subtitle={choice.value === "tl" || choice.value === "ceb" ? t("settings.languageSoon") : undefined}
            right={check(languageSetting === choice.value)}
            onPress={() => setLanguageSetting(choice.value)}
            last={index === languageChoices.length - 1}
          />
        ))}
      </Card>
      <View style={styles.noteRow}>
        <Icon name="info-outline" size={font(16)} color={colors.textMuted} />
        <Text style={styles.note}>{t("settings.translationNote")}</Text>
      </View>

      <Header title={t("settings.backup")} />
      <Card>
        <ListRow
          icon="cloud-done-outline"
          tone="green"
          title={t("settings.backup")}
          subtitle={
            autoBackupAt !== null
              ? t("settings.lastAutoBackup", {
                  when: new Date(autoBackupAt).toLocaleString("en-PH", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  }),
                })
              : t("settings.noAutoBackup")
          }
          onPress={() => router.push("/backup")}
          last
        />
      </Card>

      <Header title={t("settings.security")} />
      <Card>
        <ListRow
          icon="lock-closed-outline"
          tone="purple"
          title={t("settings.security")}
          subtitle={t("settings.securityHint")}
          onPress={() => router.push("/security")}
        />
        <ListRow
          icon="school-outline"
          tone="green"
          title={t("settings.setupGuide")}
          subtitle={t("settings.setupGuideHint")}
          onPress={() => router.push("/welcome")}
        />
        <ListRow
          icon="map-outline"
          tone="green"
          title={t("tour.again")}
          subtitle={t("tour.againHint")}
          onPress={() => {
            // Home shows the tour when "tour_done" isn't "1"
            setSetting(db, "tour_done", "0")
              .then(() => router.navigate("/"))
              .catch((error) => console.log("Couldn't restart the tour:", error));
          }}
          last={!walletWatchAvailable()}
        />
        {/* The GCash helper (real builds only): says whether it's on and what
            it needs; tapping opens Android's Notification access page */}
        {walletWatchAvailable() ? (
          <ListRow
            icon="phone-portrait-outline"
            tone="blue"
            title={t("wallet.settingsTitle")}
            subtitle={walletOn ? t("wallet.settingsOn") : t("wallet.settingsOff")}
            onPress={openWalletAccessSettings}
            last
          />
        ) : null}
      </Card>

      {/* A sample, so you can see the size before leaving this screen */}
      <Header title={t("settings.preview")} />
      <Card>
        <Text style={styles.sampleLabel}>{t("settings.previewLabel")}</Text>
        <Money value={1250.5} size={30} color={colors.green} />
        <Text style={styles.sampleText}>{t("settings.previewText")}</Text>
      </Card>
      {pinModal}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    nothingCard: {
      marginTop: 10,
    },
    reminderRow: {
      marginTop: 10,
    },
    homeProductsLabel: {
      marginTop: 10,
    },
    closedBox: {
      gap: 6,
      marginTop: 8,
    },
    hourRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
      marginTop: 6,
    },
    hourChip: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    hourChipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    hourText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    hourTextOn: {
      color: colors.white,
    },
    switchRowGap: {
      marginTop: 14,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    switchText: {
      flex: 1,
    },
    switchTitle: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    goalInput: {
      marginTop: 14,
    },
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    sampleLabel: {
      fontSize: font(14),
      color: colors.textMuted,
    },
    sampleText: {
      fontSize: font(16),
      color: colors.text,
      marginTop: 6,
    },
    noteRow: {
      flexDirection: "row",
      gap: 6,
      marginHorizontal: 4,
      marginBottom: 4,
    },
    note: {
      flex: 1,
      fontSize: font(13),
      color: colors.textMuted,
    },
  });
}
