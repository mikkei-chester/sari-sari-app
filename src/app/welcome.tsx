import { Href, router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import Input from "@/components/Input";
import Logo from "@/components/Logo";
import Mascot from "@/components/Mascot";
import { getSetting, setSetting } from "@/db";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// FIRST-TIME SETUP: 2 short steps the first time Sarry opens (Home sends you
// here), and again from Settings → Setup guide.
//   0 Welcome: store name, what you need (Simple mode or everything), what
//     happens to your data · 1 Add what you sell (scan, common items, later)
// Since 2026-11-02 (was 4 steps + language + PIN): do first, read less. The
// language and the PIN are still in Settings and in "Finish setting up Sarry".
// Skip works on every step. Finishing (or skipping) saves "setup_done" = 1,
// so it doesn't come back by itself.
const STEP_COUNT = 2;

export default function WelcomeScreen() {
  const { colors, font, simpleMode, setSimpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState("");

  // Fill in the store name if there already is one (opened from Settings)
  useEffect(() => {
    getSetting(db, "store_name")
      .then((saved) => setStoreName(saved ?? ""))
      .catch((error) => console.log("Couldn't load the store name:", error));
  }, []);

  // Done (or Skip): save what was typed, remember that setup is done, then
  // go back to Home, or straight on to `next` (Add item, Essentials).
  // router.replace = this screen is swapped for the next one, so Back from
  // there goes to Home, not here again.
  async function finish(next?: Href) {
    try {
      const clean = storeName.trim();
      if (clean !== "") {
        await setSetting(db, "store_name", clean);
      }
      await setSetting(db, "setup_done", "1");
      // Later / Skip = no first item yet. Tell Home to offer the tour once,
      // even though the store is empty (Home clears this after asking).
      // When Add item / Essentials follow, the tour is offered after the
      // first product as before.
      if (next === undefined) {
        await setSetting(db, "tour_offer_pending", "1");
      }
    } catch (error) {
      console.log("Couldn't save the setup:", error);
    }
    if (next !== undefined) {
      router.replace(next);
    } else {
      router.back();
    }
  }

  // "What do you need?": Just selling = Simple mode on (hides reports,
  // puhunan, tubo), Everything = off. Changes at once, like in Settings.
  const needs: { simple: boolean; title: string; text: string }[] = [
    { simple: true, title: t("welcome.simpleTitle"), text: t("welcome.simpleText") },
    { simple: false, title: t("welcome.fullTitle"), text: t("welcome.fullText") },
  ];

  // The 3 "how selling works" lines, under the buttons on step 2
  const tips: { icon: CartoonIconName; title: string; text: string }[] = [
    { icon: "scan", title: t("welcome.tipScanTitle"), text: t("welcome.tipScanText") },
    { icon: "sell", title: t("welcome.tipTapTitle"), text: t("welcome.tipTapText") },
    { icon: "utang", title: t("welcome.tipUtangTitle"), text: t("welcome.tipUtangText") },
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      {/* Skip, top right, on every step */}
      <View style={styles.topRow}>
        <Logo size={20} />
        <Pressable onPress={() => finish()} hitSlop={10} accessibilityRole="button">
          <Text style={styles.skip}>{t("welcome.skip")}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* key={step}: a new step is a new view, so it slides in again */}
        <Animated.View key={step} entering={FadeInRight.duration(250)}>
          {step === 0 ? (
            <View>
              {/* Sarry waves hello (she stays still: no looping animations on her) */}
              <Mascot pose="hello" size={120} talk style={styles.mascot} />
              <Text style={styles.title}>{t("welcome.helloTitle")}</Text>
              <Input
                label={t("settings.storeName")}
                placeholder={t("settings.storeNamePlaceholder")}
                value={storeName}
                onChangeText={setStoreName}
                returnKeyType="done"
              />

              {/* What do you need? (Simple mode) */}
              <Text style={styles.sectionTitle}>{t("welcome.needsTitle")}</Text>
              {needs.map((choice) => {
                const chosen = simpleMode === choice.simple;
                return (
                  <Pressable
                    key={choice.title}
                    style={[styles.choice, chosen ? styles.choiceOn : null]}
                    onPress={() => setSimpleMode(choice.simple)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: chosen }}
                  >
                    <View style={styles.flex1}>
                      <Text style={styles.choiceText}>{choice.title}</Text>
                      <Text style={styles.choiceSub}>{choice.text}</Text>
                    </View>
                    <Icon
                      name={chosen ? "check-circle" : "radio-button-unchecked"}
                      size={font(22)}
                      color={chosen ? colors.green : colors.border}
                    />
                  </Pressable>
                );
              })}
              <Text style={styles.note}>{t("welcome.needsNote")}</Text>

              {/* Plain about the data: where it lives, and what that means */}
              <View style={styles.dataBox}>
                <SarryIcon name="backup" size={font(28)} />
                <Text style={[styles.dataText, styles.flex1]}>{t("welcome.dataText")}</Text>
              </View>
              {/* One plain line: Sarry is a list, not a BIR receipt machine */}
              <Text style={styles.note}>{t("disclaimer.firstRun")}</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <View>
              <Mascot pose="happy" size={100} style={styles.mascot} />
              <Text style={styles.title}>{t("welcome.addTitle")}</Text>
              <Text style={styles.text}>{t("welcome.addText")}</Text>
              {/* The first item: scan it, or pick from the common list */}
              <Button
                title={t("welcome.scanFirst")}
                cartoon="scan"
                color="green"
                size="big"
                onPress={() => finish("/add")}
              />
              <Button
                title={t("welcome.pickCommon")}
                cartoon="essentials"
                color="green"
                outline
                style={styles.haveBackup}
                onPress={() => finish("/essentials")}
              />

              <Text style={styles.sectionTitle}>{t("welcome.howTitle")}</Text>
              {tips.map((tip) => (
                <View key={tip.title} style={styles.tip}>
                  <View style={styles.tipIcon}>
                    <SarryIcon name={tip.icon} size={font(26)} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.tipTitle}>{tip.title}</Text>
                    <Text style={styles.tipText}>{tip.text}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      {/* A new or reset phone: bring the store back from a backup file. Down
          here it's always in view; inside the page it was below the screen. */}
      {step === 0 ? (
        <Button
          title={t("welcome.haveBackup")}
          cartoon="backup"
          color="blue"
          outline
          style={styles.haveBackup}
          onPress={() => router.push("/backup")}
        />
      ) : null}

      {/* Dots (where am I) + Back / Next */}
      <View style={styles.dots}>
        {[0, 1].map((index) => (
          <View key={index} style={[styles.dot, index === step ? styles.dotOn : null]} />
        ))}
      </View>
      <View style={styles.buttonRow}>
        {step > 0 ? (
          <Button
            title={t("welcome.back")}
            color="grey"
            outline
            style={styles.flex1}
            onPress={() => setStep(step - 1)}
          />
        ) : null}
        <Button
          title={step === STEP_COUNT - 1 ? t("welcome.later") : t("welcome.next")}
          color={step === STEP_COUNT - 1 ? "grey" : "green"}
          outline={step === STEP_COUNT - 1}
          style={styles.flex2}
          onPress={() => (step < STEP_COUNT - 1 ? setStep(step + 1) : finish())}
        />
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      paddingHorizontal: 20,
      backgroundColor: colors.background,
    },
    haveBackup: {
      marginTop: 12,
    },
    flex1: {
      flex: 1,
    },
    flex2: {
      flex: 2,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    skip: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    content: {
      paddingTop: 24,
      paddingBottom: 16,
    },
    mascot: {
      alignSelf: "center",
      marginBottom: 8,
    },
    title: {
      fontSize: font(24),
      fontFamily: fonts.title,
      color: colors.text,
      marginBottom: 8,
    },
    text: {
      fontSize: font(15),
      lineHeight: font(22),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 20,
    },
    choice: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: 52,
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      marginBottom: 8,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderColor: colors.card,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    choiceOn: {
      borderColor: colors.green,
    },
    choiceText: {
      fontSize: font(16),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    choiceSub: {
      fontSize: font(13),
      lineHeight: font(18),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    sectionTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
      marginTop: 24,
      marginBottom: 10,
    },
    note: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    // Where the data lives: plain words on a soft tile
    dataBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      marginTop: 20,
      borderRadius: radius.medium,
      backgroundColor: colors.blueBg,
    },
    dataText: {
      fontSize: font(14),
      lineHeight: font(20),
      fontFamily: fonts.body,
      color: colors.text,
    },
    tip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 14,
      marginTop: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    tipIcon: {
      width: 48,
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    tipTitle: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    tipText: {
      fontSize: font(14),
      lineHeight: font(20),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    dots: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginVertical: 14,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.border,
    },
    dotOn: {
      width: 22,
      backgroundColor: colors.green,
    },
    buttonRow: {
      flexDirection: "row",
      gap: 10,
    },
  });
}
