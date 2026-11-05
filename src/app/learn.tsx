import { Href, router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import Button from "@/components/Button";
import Chevron from "@/components/Chevron";
import { showTipAgain, ScreenTipId } from "@/components/ScreenTip";
import SarryIcon from "@/components/SarryIcon";
import { setSetting } from "@/db";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { listFade } from "@/motion";
import { cardShadow, fonts, radius, tabBarClearance } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/learn" (More → Learn Sarry): the place to come
// back to after the first-time tips and the tour are gone.
//   - How-tos grouped by job. "Show me" opens that screen and brings its
//     first-time tip back (if it has one).
//   - Replay the tour (Home shows it when "tour_done" isn't "1", like
//     Settings → Take the tour).
//   - Common questions that open and close.

// One how-to card (its words come from en.ts → learn)
type HowTo = {
  title: string;
  text: string;
  route: Href;
  tip?: ScreenTipId; // the screen's first-time tip, to show again
};

type Group = {
  title: string;
  icon: CartoonIconName;
  items: HowTo[];
  reports?: boolean; // money/report things: hidden in Simple mode
};

export default function LearnScreen() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { simpleMode } = useTheme();
  const styles = useStyles(makeStyles);

  const groups: Group[] = [
    {
      title: t("learn.sellingGroup"),
      icon: "sell",
      items: [
        { title: t("learn.sellTapTitle"), text: t("learn.sellTapText"), route: "/" },
        { title: t("learn.scanTitle"), text: t("learn.scanText"), route: "/sell", tip: "sell" },
      ],
    },
    {
      title: t("learn.utangGroup"),
      icon: "utang",
      items: [
        { title: t("learn.utangPutTitle"), text: t("learn.utangPutText"), route: "/customers", tip: "utang" },
        { title: t("learn.bayadTitle"), text: t("learn.bayadText"), route: "/customers" },
      ],
    },
    {
      title: t("learn.stockGroup"),
      icon: "restock",
      items: [
        { title: t("learn.restockTitle"), text: t("learn.restockText"), route: "/" },
        { title: t("learn.lowTitle"), text: t("learn.lowText"), route: "/low-stock", tip: "lowStock" },
      ],
    },
    {
      title: t("learn.closingGroup"),
      icon: "close-day",
      reports: true,
      items: [{ title: t("learn.closeTitle"), text: t("learn.closeText"), route: "/today", tip: "report" }],
    },
    {
      title: t("learn.safetyGroup"),
      icon: "backup",
      items: [
        { title: t("learn.backupTitle"), text: t("learn.backupText"), route: "/backup" },
        { title: t("learn.pinTitle"), text: t("learn.pinText"), route: "/security" },
      ],
    },
  ];
  // Simple mode hides the Report, so its how-to goes too
  const shownGroups = groups.filter((group) => !(simpleMode && group.reports === true));

  const questions = [
    { title: t("learn.qPinTitle"), text: t("learn.qPinText") },
    { title: t("learn.qPhoneTitle"), text: t("learn.qPhoneText") },
    { title: t("learn.qSnapTitle"), text: t("learn.qSnapText") },
    { title: t("learn.qGcashTitle"), text: t("learn.qGcashText") },
    { title: t("learn.qUndoTitle"), text: t("learn.qUndoText") },
  ];

  async function showMe(item: HowTo) {
    if (item.tip !== undefined) {
      try {
        await showTipAgain(db, item.tip);
      } catch (error) {
        console.log("Couldn't bring the tip back:", error);
      }
    }
    router.navigate(item.route);
  }

  function replayTour() {
    setSetting(db, "tour_done", "0")
      .then(() => router.navigate("/"))
      .catch((error) => console.log("Couldn't restart the tour:", error));
  }

  // A running count for listFade, so only the first screen's cards fade in
  let cardIndex = 0;

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.intro}>{t("learn.intro")}</Text>
      <Button
        title={t("learn.tour")}
        cartoon="tour"
        color="green"
        onPress={replayTour}
      />

      {shownGroups.map((group) => (
        <View key={group.title} style={styles.group}>
          <View style={styles.groupTitleRow}>
            <SarryIcon name={group.icon} size={22} />
            <Text style={styles.groupTitle}>{group.title}</Text>
          </View>
          {group.items.map((item) => {
            cardIndex = cardIndex + 1;
            return (
              <Animated.View key={item.title} entering={listFade(cardIndex)} style={styles.card}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardText}>{item.text}</Text>
                <Pressable
                  style={styles.showMe}
                  onPress={() => showMe(item)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`${t("learn.showMe")}: ${item.title}`}
                >
                  <Text style={styles.showMeText}>{t("learn.showMe")} ›</Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      ))}

      <View style={styles.group}>
        <Text style={[styles.groupTitle, styles.questionsTitle]}>{t("learn.questionsGroup")}</Text>
        <View style={styles.card}>
          {questions.map((question, i) => (
            <Question key={question.title} title={question.title} text={question.text} last={i === questions.length - 1} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

// A question that opens to show its answer (the ⌄ turns to ⌃)
function Question(props: { title: string; text: string; last: boolean }) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const [open, setOpen] = useState(false);
  return (
    <View style={props.last ? null : styles.questionLine}>
      <Pressable
        style={styles.questionRow}
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Text style={[styles.cardTitle, styles.flex1]}>{props.title}</Text>
        <Chevron open={open} size={font(22)} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <Animated.Text entering={FadeIn.duration(160)} style={[styles.cardText, styles.answer]}>
          {props.text}
        </Animated.Text>
      ) : null}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: tabBarClearance,
      gap: 12,
    },
    intro: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    group: {
      gap: 8,
      marginTop: 6,
    },
    groupTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    groupTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    questionsTitle: {
      marginBottom: 2,
    },
    card: {
      padding: 14,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    cardTitle: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    cardText: {
      marginTop: 4,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
      lineHeight: font(20),
    },
    showMe: {
      alignSelf: "flex-start",
      marginTop: 8,
      minHeight: 32,
      justifyContent: "center",
    },
    showMeText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    questionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 48,
    },
    questionLine: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    answer: {
      marginTop: 0,
      paddingBottom: 12,
    },
    flex1: {
      flex: 1,
    },
  });
}
