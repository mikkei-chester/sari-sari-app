import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";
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
import { LanguageSetting, LANGUAGES } from "@/i18n";
import { hasPin } from "@/lock";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// FIRST-TIME SETUP: 4 short steps the first time Sarry opens (Home sends you
// here), and again from Settings → Setup guide.
//   0 Welcome + store name · 1 Language · 2 PIN (optional) · 3 How to sell
// Skip works on every step. Finishing (or skipping) saves "setup_done" = 1,
// so it doesn't come back by itself.
const STEP_COUNT = 4;

export default function WelcomeScreen() {
  const { colors, font, languageSetting, setLanguageSetting } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState("");
  const [pinSet, setPinSet] = useState(false);

  // Fill in the store name if there already is one (opened from Settings)
  useEffect(() => {
    getSetting(db, "store_name")
      .then((saved) => setStoreName(saved ?? ""))
      .catch((error) => console.log("Couldn't load the store name:", error));
  }, []);

  // Check the PIN every time we come back here (after Lock & PIN)
  useFocusEffect(
    useCallback(() => {
      hasPin()
        .then(setPinSet)
        .catch(() => setPinSet(false));
    }, [])
  );

  // Done (or Skip): save what was typed, remember that setup is done, go back
  async function finish() {
    try {
      const clean = storeName.trim();
      if (clean !== "") {
        await setSetting(db, "store_name", clean);
      }
      await setSetting(db, "setup_done", "1");
    } catch (error) {
      console.log("Couldn't save the setup:", error);
    }
    router.back();
  }

  function next() {
    if (step < STEP_COUNT - 1) {
      setStep(step + 1);
    } else {
      finish();
    }
  }

  // "Same as the phone" + the 3 languages
  const languageChoices: { value: LanguageSetting; title: string }[] = [
    { value: "system", title: t("settings.languageSystem") },
  ];
  for (const language of LANGUAGES) {
    languageChoices.push({ value: language.value, title: language.name });
  }

  // The 3 "how to sell" cards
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
        <Pressable onPress={finish} hitSlop={10} accessibilityRole="button">
          <Text style={styles.skip}>{t("welcome.skip")}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* key={step}: a new step is a new view, so it slides in again */}
        <Animated.View key={step} entering={FadeInRight.duration(250)}>
          {step === 0 ? (
            <View>
              {/* Sarry waves hello (she stays still: no looping animations on her) */}
              <Mascot pose="hello" size={150} talk style={styles.mascot} />
              <Text style={styles.title}>{t("welcome.helloTitle")}</Text>
              <Text style={styles.text}>{t("welcome.helloText")}</Text>
              <Input
                label={t("settings.storeName")}
                placeholder={t("settings.storeNamePlaceholder")}
                value={storeName}
                onChangeText={setStoreName}
                returnKeyType="next"
                onSubmitEditing={next}
              />
              {/* A new or reset phone: bring the store back from a backup file */}
              <Button
                title={t("welcome.haveBackup")}
                cartoon="backup"
                color="blue"
                outline
                style={styles.haveBackup}
                onPress={() => router.push("/backup")}
              />
            </View>
          ) : null}

          {step === 1 ? (
            <View>
              <View style={styles.bigIcon}>
                <SarryIcon name="language" size={font(44)} />
              </View>
              <Text style={styles.title}>{t("welcome.languageTitle")}</Text>
              <Text style={styles.text}>{t("settings.translationNote")}</Text>
              {languageChoices.map((choice) => {
                const chosen = languageSetting === choice.value;
                return (
                  <Pressable
                    key={choice.value}
                    style={[styles.choice, chosen ? styles.choiceOn : null]}
                    onPress={() => setLanguageSetting(choice.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: chosen }}
                  >
                    <Text style={styles.choiceText}>{choice.title}</Text>
                    <Icon
                      name={chosen ? "check-circle" : "radio-button-unchecked"}
                      size={font(22)}
                      color={chosen ? colors.green : colors.border}
                    />
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {step === 2 ? (
            <View>
              <View style={styles.bigIcon}>
                <SarryIcon name="pin-lock" size={font(44)} />
              </View>
              <Text style={styles.title}>{t("welcome.pinTitle")}</Text>
              <Text style={styles.text}>{t("welcome.pinText")}</Text>
              {pinSet ? (
                <View style={styles.pinDone}>
                  <Icon name="check-circle" size={font(22)} color={colors.green} />
                  <Text style={styles.pinDoneText}>{t("welcome.pinDone")}</Text>
                </View>
              ) : (
                // Lock & PIN does the real work (PIN twice + recovery code);
                // coming back here shows "PIN is set"
                <Button
                  title={t("welcome.pinButton")}
                  cartoon="pin-lock"
                  color="purple"
                  outline
                  onPress={() => router.push("/security")}
                />
              )}
            </View>
          ) : null}

          {step === 3 ? (
            <View>
              <Mascot pose="happy" size={100} style={styles.mascot} />
              <Text style={styles.title}>{t("welcome.howTitle")}</Text>
              {tips.map((tip) => (
                <View key={tip.title} style={styles.tip}>
                  <View style={styles.tipIcon}>
                    <SarryIcon name={tip.icon} size={font(30)} />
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

      {/* Dots (where am I) + Back / Next */}
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((index) => (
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
          title={
            step === STEP_COUNT - 1
              ? t("welcome.start")
              : step === 2 && !pinSet
                ? t("welcome.notNow")
                : t("welcome.next")
          }
          color="green"
          style={styles.flex2}
          onPress={next}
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
    bigIcon: {
      width: 80,
      height: 80,
      borderRadius: 24,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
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
      paddingHorizontal: 16,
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
    pinDone: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 14,
      borderRadius: radius.medium,
      backgroundColor: colors.greenBg,
    },
    pinDoneText: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.green,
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
