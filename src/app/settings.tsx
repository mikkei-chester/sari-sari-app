import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import Button, { IconName } from "@/components/Button";
import Card from "@/components/Card";
import Header from "@/components/Header";
import Input from "@/components/Input";
import ListRow from "@/components/ListRow";
import Money from "@/components/Money";
import { usePinGate } from "@/components/PinGate";
import { getSetting, setSetting } from "@/db";
import { addTestProducts, removeTestProducts } from "@/devTools";
import { scanOk, setScanSoundOn } from "@/feedback";
import { LanguageSetting, LANGUAGES } from "@/i18n";
import { fonts, TextSize } from "@/theme";
import { Theme, ThemeSetting, useStyles, useTheme } from "@/useTheme";

// The choices, as lists, so the screen can draw one row per choice.
// The words are translation KEYS (the screen turns them into words with t()).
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
  title: "settings.sizeNormal" | "settings.sizeLarge" | "settings.sizeXlarge";
}[] = [
  { value: "normal", title: "settings.sizeNormal" },
  { value: "large", title: "settings.sizeLarge" },
  { value: "xlarge", title: "settings.sizeXlarge" },
];

// This file is the route "/settings": how the app looks and which language.
// Changes show right away (every screen redraws) and are saved.
export default function SettingsScreen() {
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
  // When the last automatic backup was made (UTC text, null = never)
  const [autoBackupAt, setAutoBackupAt] = useState<string | null>(null);

  useEffect(() => {
    getSetting(db, "store_name")
      .then((saved) => setStoreName(saved ?? ""))
      .catch((error) => console.log("Couldn't load the store name:", error));
    getSetting(db, "auto_backup_at")
      .then(setAutoBackupAt)
      .catch((error) => console.log("Couldn't load the backup time:", error));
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

  // Empty, 0 or not a number → no goal (the bar on Home hides)
  function saveGoal() {
    const goal = Number(goalText.trim());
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
      <Ionicons name="checkmark-circle" size={font(24)} color={colors.green} />
    ) : (
      <Ionicons name="ellipse-outline" size={font(24)} color={colors.border} />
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
      </Card>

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
            right={check(languageSetting === choice.value)}
            onPress={() => setLanguageSetting(choice.value)}
            last={index === languageChoices.length - 1}
          />
        ))}
      </Card>
      <View style={styles.noteRow}>
        <Ionicons name="information-circle-outline" size={font(16)} color={colors.textMuted} />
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
          last
        />
      </Card>

      {/* A sample, so you can see the size before leaving this screen */}
      <Header title={t("settings.preview")} />
      <Card>
        <Text style={styles.sampleLabel}>{t("settings.previewLabel")}</Text>
        <Money value={1250.5} size={30} color={colors.green} />
        <Text style={styles.sampleText}>{t("settings.previewText")}</Text>
      </Card>
      {/* TEMPORARY (release item 11): only while developing, never in the APK */}
      {__DEV__ ? (
        <>
          <Header title="Test data (dev only)" />
          <Card>
            <Text style={styles.note}>Adds fake products named "TEST …" to check speed. Remove them after.</Text>
            <Button
              title="Add 500 test products"
              color="blue"
              outline
              onPress={() => {
                addTestProducts(db, 500)
                  .then(() => Alert.alert("Added", "500 test products. Go to Home and scroll / search."))
                  .catch((error) => Alert.alert("Couldn't add", String(error)));
              }}
            />
            <Button
              title="Remove all test products"
              color="red"
              outline
              style={styles.goalInput}
              onPress={() => {
                removeTestProducts(db)
                  .then((count) => Alert.alert("Removed", `${count} test products and their sales are gone.`))
                  .catch((error) => Alert.alert("Couldn't remove", String(error)));
              }}
            />
          </Card>
        </>
      ) : null}
      {pinModal}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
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
