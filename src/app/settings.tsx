import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Pressable, ScrollView, Share, StyleSheet, Switch, Text, View } from "react-native";

import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Button, { IconName } from "@/components/Button";
import Card from "@/components/Card";
import { ClosedState, closeStore, dayFromToday, getClosedState, openStore } from "@/closed";
import { shortDate } from "@/utang";
import Header from "@/components/Header";
import Input from "@/components/Input";
import ListRow from "@/components/ListRow";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import Sheet from "@/components/Sheet";
import StorePicture from "@/components/StorePicture";
import ThemePicture from "@/components/ThemePicture";
import { getSetting, setSetting } from "@/db";
import { ONLINE_NAMES_KEY } from "@/onlineName";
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
import { saveInBackground } from "@/pendingSave";
import { LanguageSetting, LANGUAGES } from "@/i18n";
import { fonts, lightColors, parsePeso, radius, TextSize } from "@/theme";
import { Theme, ThemeSetting, useStyles, useTheme } from "@/useTheme";
import { snapNeedsDevBuild } from "@/snap";
import { hasWalletAccess, openWalletAccessSettings, walletWatchAvailable } from "@/walletWatch";
import { updateSarryWidget } from "@/widget/widget";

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
}[] = [
  { value: "system", title: "settings.themeSystem", subtitle: "settings.themeSystemHint" },
  { value: "light", title: "settings.themeLight", subtitle: "settings.themeLightHint" },
  { value: "dark", title: "settings.themeDark", subtitle: "settings.themeDarkHint" },
];

// sample: how big the price on the tile is. Always the same 4 sizes, whatever
// text size is on now, and a bit exaggerated so the difference is easy to see.
const TEXT_SIZE_CHOICES: {
  value: TextSize;
  title: "settings.sizeSmall" | "settings.sizeNormal" | "settings.sizeLarge" | "settings.sizeXlarge";
  sample: number;
}[] = [
  { value: "small", title: "settings.sizeSmall", sample: 15 },
  { value: "normal", title: "settings.sizeNormal", sample: 19 },
  { value: "large", title: "settings.sizeLarge", sample: 23 },
  { value: "xlarge", title: "settings.sizeXlarge", sample: 27 },
];

// The last closed day to choose, as calendar pages (days from today)
const CLOSE_DAYS: { days: number; title: "closed.today" | "closed.tomorrowShort" | "closed.days3" | "closed.week" }[] = [
  { days: 0, title: "closed.today" },
  { days: 1, title: "closed.tomorrowShort" },
  { days: 2, title: "closed.days3" },
  { days: 6, title: "closed.week" },
];

// One tile of the Look section: a picture on top, the word under it. The
// tiles of a row share the width equally (flex: 1), so nothing wraps and
// nothing hides. The chosen tile has a green border, a light green fill and
// a small tick (never color alone). Tap = choose it.
function LookTile(props: {
  label: string;
  hint?: string; // read by a screen reader after the label
  chosen: boolean;
  onPress: () => void;
  children: ReactNode; // the picture
}) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      style={[styles.lookTile, props.chosen ? styles.lookTileOn : null]}
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.hint !== undefined ? `${props.label}. ${props.hint}` : props.label}
      accessibilityState={{ selected: props.chosen }}
    >
      {props.children}
      <Text
        style={[styles.lookTileText, props.chosen ? styles.lookTileTextOn : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {props.label}
      </Text>
      {props.chosen ? (
        <View style={styles.lookTick}>
          <Icon name="check" size={font(12)} color={colors.white} />
        </View>
      ) : null}
    </Pressable>
  );
}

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
  // What was typed in those two boxes but not saved yet (null = nothing).
  // A ref, so the code that runs when you leave the screen sees the newest text.
  const unsavedName = useRef<string | null>(null);
  const unsavedGoal = useRef<string | null>(null);
  // Beep on a good scan (the vibration is always on)
  const [soundOn, setSoundOn] = useState(true);
  // Snap: sell by itself when Sarry is very sure (off by default)
  // How many "Not an item" photos there are (null = not known yet)
  // Snap: recognize items without tapping Snap (on unless turned off)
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
  // The Utang widget shows who owes the most by name (off unless turned on)
  const [widgetNames, setWidgetNames] = useState(false);
  // Find a scanned item's name on the internet (src/onlineName.ts)
  const [onlineNames, setOnlineNames] = useState(false);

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
    getSetting(db, ONLINE_NAMES_KEY)
      .then((value) => setOnlineNames(value === "1"))
      .catch((error) => console.log("Couldn't load the online names switch:", error));
    getSetting(db, "widget_show_names")
      .then((saved) => setWidgetNames(saved === "1"))
      .catch((error) => console.log("Couldn't load the widget choice:", error));
    getSetting(db, "scan_sound")
      .then((saved) => setSoundOn(saved !== "0"))
      .catch((error) => console.log("Couldn't load the scan sound:", error));
    getSetting(db, "daily_goal")
      .then((saved) => setGoalText(saved ?? ""))
      .catch((error) => console.log("Couldn't load the goal:", error));
  }, []);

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

  // Names on the Utang widget: save, then redraw the widgets right away
  function toggleOnlineNames(on: boolean) {
    setOnlineNames(on);
    setSetting(db, ONLINE_NAMES_KEY, on ? "1" : "0").catch((error) =>
      console.log("Couldn't save the online names switch:", error)
    );
  }

  async function toggleWidgetNames(on: boolean) {
    setWidgetNames(on);
    try {
      await setSetting(db, "widget_show_names", on ? "1" : "0");
      await updateSarryWidget(db);
    } catch (error) {
      console.log("Couldn't save the widget choice:", error);
    }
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
    const typed = unsavedGoal.current;
    if (typed === null) {
      return; // nothing new to save
    }
    unsavedGoal.current = null;
    const goal = parsePeso(typed); // "1,000" works too
    let toSave: string | null = null;
    if (typed.trim() !== "" && !Number.isNaN(goal) && goal > 0) {
      toSave = String(goal);
    } else {
      setGoalText("");
    }
    saveInBackground(() => setSetting(db, "daily_goal", toSave));
  }

  function saveStoreName() {
    const typed = unsavedName.current;
    if (typed === null) {
      return; // nothing new to save
    }
    unsavedName.current = null;
    const clean = typed.trim();
    saveInBackground(() => setSetting(db, "store_name", clean === "" ? null : clean));
  }

  // Android's Back can close this screen while the cursor is still in a box.
  // Then onBlur never runs, so save here too. The function we RETURN runs when
  // you leave the screen, just before the next screen loads its data.
  useFocusEffect(
    useCallback(() => {
      return () => {
        saveStoreName();
        saveGoal();
      };
    }, [])
  );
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

  // Is the language sheet open?
  const [languageOpen, setLanguageOpen] = useState(false);

  // The words beside the store's picture
  let closedTitle = t("closed.isOpen");
  if (closedState.closed) {
    closedTitle =
      closedState.until !== null ? t("closed.closedUntil", { date: shortDate(closedState.until) }) : t("closed.closedNoEnd");
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header title={t("settings.store")} />
      <Card>
        <Input
          label={t("settings.storeName")}
          placeholder={t("settings.storeNamePlaceholder")}
          value={storeName}
          onChangeText={(text) => {
            setStoreName(text);
            unsavedName.current = text;
          }}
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
          onChangeText={(text) => {
            setGoalText(text);
            unsavedGoal.current = text;
          }}
          onBlur={saveGoal}
          onSubmitEditing={saveGoal}
          returnKeyType="done"
          containerStyle={styles.goalInput}
        />
        <Text style={styles.note}>{t("settings.dailyGoalHint")}</Text>
      </Card>

      {/* Sarado muna: the store's picture says open or closed. Open: tap a
          calendar page (the last closed day). Closed: open again, tell the suki. */}
      <Header title={t("closed.title")} />
      <Card>
        <View style={styles.storeRow}>
          <StorePicture
            closed={closedState.closed}
            sign={closedState.closed ? t("closed.signClosed") : t("closed.signOpen")}
            width={124}
          />
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{closedTitle}</Text>
            <Text style={styles.storeNote}>{closedState.closed ? t("closed.bannerSub") : t("closed.pick")}</Text>
          </View>
        </View>
        {closedState.closed ? (
          <View style={styles.closedButtons}>
            <Button title={t("closed.openNow")} color="green" onPress={() => setClosed(null, true)} />
            <Button title={t("closed.tellSuki")} color="green" outline onPress={() => tellSuki(closedState.until)} />
          </View>
        ) : (
          <>
            <View style={styles.dayRow}>
              {CLOSE_DAYS.map((choice) => {
                const lastDay = dayFromToday(choice.days); // "2026-12-21"
                const date = new Date(lastDay + "T00:00:00");
                return (
                  <Pressable
                    key={choice.days}
                    style={({ pressed }) => [styles.dayPage, pressed ? styles.pressed : null]}
                    onPress={() => setClosed(lastDay, false)}
                    accessibilityRole="button"
                    accessibilityLabel={t("closed.closeUntil", { date: shortDate(lastDay) })}
                  >
                    <View style={styles.dayTop}>
                      <Text style={styles.dayWeekday}>
                        {date.toLocaleDateString("en-PH", { weekday: "short" }).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.dayNumber}>{date.getDate()}</Text>
                    <Text style={styles.dayLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                      {t(choice.title)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              style={({ pressed }) => [styles.noEndButton, pressed ? styles.pressed : null]}
              onPress={() => setClosed(null, false)}
              accessibilityRole="button"
            >
              <SarryIcon name="home" size={font(22)} />
              <Text style={styles.noEndText}>{t("closed.noEnd")}</Text>
            </Pressable>
          </>
        )}
      </Card>

      {/* Look: theme, text size (each choice is a picture of itself, with a sample right under) and language */}
      <Header title={t("settings.look")} />
      <Card>
        <Text style={styles.lookLabel}>{t("settings.theme")}</Text>
        <View style={styles.lookRow}>
          {THEME_CHOICES.map((choice) => (
            <LookTile
              key={choice.value}
              label={t(choice.title)}
              hint={t(choice.subtitle)}
              chosen={themeSetting === choice.value}
              onPress={() => setThemeSetting(choice.value)}
            >
              <ThemePicture theme={choice.value} />
            </LookTile>
          ))}
        </View>
        {/* The words that explain the chosen one */}
        {THEME_CHOICES.filter((choice) => choice.value === themeSetting).map((choice) => (
          <Text key={choice.value} style={[styles.note, styles.lookNote]}>{t(choice.subtitle)}</Text>
        ))}

        <Text style={[styles.lookLabel, styles.lookGap]}>{t("settings.textSize")}</Text>
        <View style={styles.lookRow}>
          {TEXT_SIZE_CHOICES.map((choice) => (
            <LookTile
              key={choice.value}
              label={t(choice.title)}
              chosen={textSize === choice.value}
              onPress={() => setTextSize(choice.value)}
            >
              <View style={styles.lookPicture}>
                <Text style={[styles.sizeSample, { fontSize: choice.sample }]}>₱20</Text>
              </View>
            </LookTile>
          ))}
        </View>
        {/* A sample, so you can see the size right where you choose it */}
        <View style={styles.sampleBox}>
          <SarryIcon name="cat-drinks" size={font(32)} />
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("settings.previewText")}</Text>
            <Text style={styles.storeNote}>{t("settings.previewLabel")}</Text>
          </View>
          <Money value={20} size={20} color={colors.green} />
        </View>

        {/* One row: Tagalog and Bisaya aren't translated yet, so a whole list
            here would be too much. Tap = the list in a sheet. */}
        <View style={styles.languageRow}>
          <ListRow
            icon="language-outline"
            tone="green"
            title={t("settings.language")}
            subtitle={languageChoices.find((choice) => choice.value === languageSetting)?.title}
            onPress={() => setLanguageOpen(true)}
            last
          />
        </View>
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

      <Header title={t("settings.scanning")} />
      <Card>
        <View style={styles.switchRow}>
          {/* Sarry's barcode-scanner cartoon, the same round space as the Snap row's */}
          <View style={styles.soundIcon}>
            <SarryIcon name="scan" size={font(26)} />
          </View>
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
        {/* Off until the owner turns it on: it's the only thing Sarry sends out */}
        <View style={[styles.switchRow, styles.switchRowGap]}>
          <View style={styles.soundIcon}>
            <SarryIcon name="add-product" size={font(26)} />
          </View>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("onlineName.setting")}</Text>
            <Text style={styles.note}>{t("onlineName.settingHint")}</Text>
          </View>
          <Switch
            value={onlineNames}
            onValueChange={toggleOnlineNames}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("onlineName.setting")}
          />
        </View>
        {/* The Snap switches and "Not an item" photos live on their own screen
            (only where Snap can run, not Expo Go) */}
        {snapNeedsDevBuild() ? null : (
          <View style={styles.switchRowGap}>
            <ListRow
              icon="camera-outline"
              tone="green"
              title={t("settings.snapRow")}
              subtitle={t("settings.snapRowHint")}
              onPress={() => router.push("/snap-settings")}
              last
            />
          </View>
        )}
      </Card>

      <Header title={t("settings.safetyData")} />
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
        />
        <ListRow
          icon="lock-closed-outline"
          tone="purple"
          title={t("settings.security")}
          subtitle={t("settings.securityHint")}
          onPress={() => router.push("/security")}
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
        {/* Names on the Utang widget (off = only the total shows) */}
        <View style={[styles.switchRow, styles.widgetNamesRow]}>
          <View style={styles.soundIcon}>
            <SarryIcon name="utang" size={font(26)} />
          </View>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("settings.widgetNames")}</Text>
            <Text style={styles.note}>{t("settings.widgetNamesHint")}</Text>
          </View>
          <Switch
            value={widgetNames}
            onValueChange={toggleWidgetNames}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("settings.widgetNames")}
          />
        </View>
      </Card>

      <Header title={t("settings.help")} />
      <Card>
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
          last
        />
      </Card>

      {/* About Sarry: what it is and isn't (not a BIR POS, no official
          receipts, data only on this phone, not connected to GCash / Maya).
          It moved here from the bottom of More. */}
      <Header title={t("disclaimer.aboutTitle")} />
      <Card>
        <Text style={styles.aboutText}>{t("disclaimer.about")}</Text>
        <Text style={[styles.aboutText, styles.aboutGap]}>{t("disclaimer.aboutData")}</Text>
        {/* Their license (ODbL) asks for this credit */}
        <Text style={[styles.aboutText, styles.aboutGap]}>{t("onlineName.credit")}</Text>
      </Card>
      {/* Which version this phone has (from app.json), e.g. "Sarry 1.6.0" */}
      <Text style={styles.version}>{t("more.version", { version: Constants.expoConfig?.version ?? "?" })}</Text>
      {pinModal}

      <Sheet visible={languageOpen} title={t("settings.language")} onClose={() => setLanguageOpen(false)}>
        {languageChoices.map((choice, index) => (
          <ListRow
            key={choice.value}
            title={choice.title}
            right={check(languageSetting === choice.value)}
            onPress={() => {
              setLanguageSetting(choice.value);
              setLanguageOpen(false);
            }}
            last={index === languageChoices.length - 1}
          />
        ))}
        {/* src/i18n/tl.ts and ceb.ts are still empty: say so */}
        <View style={[styles.noteRow, styles.lookNote]}>
          <Icon name="info-outline" size={font(16)} color={colors.textMuted} />
          <Text style={styles.note}>{t("settings.translationNote")}</Text>
        </View>
      </Sheet>
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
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
      marginBottom: 8,
      textAlign: "center",
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    reminderRow: {
      marginTop: 10,
    },
    homeProductsLabel: {
      marginTop: 10,
    },
    // ── Sarado muna ──
    storeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    storeNote: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    closedButtons: {
      gap: 8,
      marginTop: 14,
    },
    dayRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 14,
    },
    // A calendar page: a red top with the weekday, the day, and what it means
    dayPage: {
      flex: 1,
      alignItems: "center",
      paddingBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
      overflow: "hidden", // the red top gets the rounded corners too
    },
    dayTop: {
      alignSelf: "stretch",
      alignItems: "center",
      paddingVertical: 3,
      // The light red in dark mode too: white words are too faint on the dark set's red
      backgroundColor: lightColors.red,
    },
    dayWeekday: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.white,
    },
    dayNumber: {
      fontSize: font(21),
      fontFamily: fonts.title,
      color: colors.text,
      marginTop: 2,
    },
    dayLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
      paddingHorizontal: 3,
    },
    noEndButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 48,
      marginTop: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    noEndText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    pressed: {
      opacity: 0.6,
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
    // ── Look ──
    lookLabel: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    lookGap: {
      marginTop: 16,
    },
    lookNote: {
      marginTop: 6,
    },
    // The tiles of the Look section (theme, text size): equal widths in one row
    lookRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 8,
    },
    lookTile: {
      flex: 1,
      alignItems: "center",
      gap: 6,
      padding: 5,
      paddingBottom: 8,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    lookTileOn: {
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
    },
    // A fixed-height box for the sample price (so the words line up)
    lookPicture: {
      height: 42,
      alignItems: "center",
      justifyContent: "center",
    },
    sizeSample: {
      fontFamily: fonts.money,
      color: colors.text,
    },
    lookTileText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    lookTileTextOn: {
      fontFamily: fonts.title, // bold + the tick: green words are too faint on this tint
    },
    // The small green tick in the corner of the chosen tile
    lookTick: {
      position: "absolute",
      top: -6, // on the corner, so it doesn't cover the picture
      right: -5,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
    },
    languageRow: {
      marginTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    sampleBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 12,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    soundIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    switchRowGap: {
      marginTop: 14,
    },
    // The widget-names switch under the Safety rows
    widgetNamesRow: {
      marginTop: 14,
      marginBottom: 12,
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
