import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion, ZoomIn } from "react-native-reanimated";

import Button from "@/components/Button";
import Card from "@/components/Card";
import Icon from "@/components/Icon";
import ProgressBar from "@/components/ProgressBar";
import SarryIcon from "@/components/SarryIcon";
import SarrySays from "@/components/SarrySays";
import StreakBadge from "@/components/StreakBadge";
import { previewStreakCelebration } from "@/celebrate";
import { setDayClosed } from "@/closed";
import { localDateText } from "@/dates";
import { sarryError } from "@/dialog";
import { getStreakDetails, nextMilestone, STREAK_MILESTONES, StreakDetails } from "@/streak";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Three on top, two below: five in one row were too small to make out
const BADGES_PER_ROW = 3;

// The streak number rolls up from 0 when the page opens (like Money's
// countUp). With the phone's "Remove animations" on, it shows at once.
function useCountUp(target: number): number {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? target : 0);
  const shownRef = useRef(reduceMotion ? target : 0);

  useEffect(() => {
    if (reduceMotion) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    const from = shownRef.current;
    const startTime = Date.now();
    let frame = 0;
    // One step per screen refresh, for 600 ms: fast first, gentle at the end
    function step() {
      const progress = Math.min(1, (Date.now() - startTime) / 600);
      const eased = 1 - (1 - progress) * (1 - progress);
      const now = Math.round(from + (target - from) * eased);
      shownRef.current = now;
      setShown(now);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, reduceMotion]);

  return shown;
}

// This file is the route "/streak" (tap the flame on Home, or More): how the
// streak is going, the month as a calendar, and the badges earned. Tap a past
// day without sales to mark the store closed that day, so a forgotten
// Sarado muna doesn't break the streak.
export default function StreakScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [details, setDetails] = useState<StreakDetails | null>(null);
  const [badgeSize, setBadgeSize] = useState(56);
  // Sarry Dev: which badge the preview button plays next (a place in the list)
  const [previewIndex, setPreviewIndex] = useState(0);
  // Hooks must run on every draw, even while loading, so this sits up here
  const shownStreak = useCountUp(details !== null ? details.current : 0);
  // The month on show: any day in it (the 1st)
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  async function load() {
    try {
      setDetails(await getStreakDetails(db));
    } catch (error) {
      console.log("Couldn't load the streak:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  if (details === null) {
    return null; // a moment while it loads
  }

  async function toggleClosed(day: string, closed: boolean) {
    try {
      await setDayClosed(db, day, closed);
      await load();
    } catch (error) {
      sarryError(error);
    }
  }

  // Each tap plays the next badge: 3, 7, 30, 100, 365, then 3 again.
  // `%` is the remainder, so the place goes back to 0 after the last one.
  function playPreview() {
    previewStreakCelebration(STREAK_MILESTONES[previewIndex]);
    setPreviewIndex((previewIndex + 1) % STREAK_MILESTONES.length);
  }

  // Move by whole months. Not past this month, nor before the first sale.
  function moveMonth(by: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  }
  const today = localDateText(new Date());
  const now = new Date();
  const isThisMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const monthStartText = localDateText(month);
  const hasEarlier = details.firstSaleDay !== null && details.firstSaleDay < monthStartText;

  // The calendar's cells: empty ones up to the month's first weekday, then the days
  const cells: (number | null)[] = [];
  for (let i = 0; i < month.getDay(); i++) {
    cells.push(null);
  }
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(day);
  }

  const next = nextMilestone(details.current);
  // The first badge not earned yet (badges come from the best streak, so this
  // can be further on than "next"). undefined = all earned.
  const nextBadge = STREAK_MILESTONES.find((milestone) => milestone > details.best);
  const weekdays = t("streakPage.weekdays").split(",");

  // The last 7 days, oldest first, ending today (the row in the top card)
  const lastWeek: Date[] = [];
  for (let back = 6; back >= 0; back--) {
    lastWeek.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back));
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <SarrySays
        pose={details.current >= 2 ? "celebrate" : "happy"}
        size={72}
        text={details.current >= 2 ? t("streakPage.sayGoing") : t("streakPage.sayStart")}
      />

      {/* How it's going */}
      <Card style={styles.hero}>
        <View style={styles.heroRow}>
          <SarryIcon name="streak" size={font(40)} />
          <Text style={styles.heroNumber}>{t("streakPage.days", { count: shownStreak })}</Text>
        </View>
        <Text style={styles.best}>{t("streakPage.best", { count: details.best })}</Text>

        {/* This week: one pill per day, filled when there was a sale.
            The fills pop in one after another (ZoomIn, 200 ms, no bounce). */}
        <View style={styles.week}>
          {lastWeek.map((date, index) => {
            const text = localDateText(date);
            const sold = details.saleDays.has(text);
            const closed = !sold && details.closedDays.has(text);
            return (
              <View key={text} style={[styles.weekPill, closed ? styles.dayClosed : null, text === today ? styles.dayToday : null]}>
                {sold ? (
                  <Animated.View
                    entering={ZoomIn.delay(150 + index * 60).duration(200)}
                    style={[StyleSheet.absoluteFill, styles.weekFill]}
                  />
                ) : null}
                <Text style={[styles.weekLetter, sold ? styles.dayTextSold : null]}>{weekdays[date.getDay()]}</Text>
                <Text style={[styles.weekNumber, sold ? styles.dayTextSold : null]}>{date.getDate()}</Text>
              </View>
            );
          })}
        </View>
        {next !== null ? (
          <View style={styles.progress}>
            <ProgressBar value={details.current / next} color={colors.green} track={colors.greyBg} height={8} />
            <Text style={styles.progressText}>{t("streakPage.toNext", { count: next - details.current, next: next })}</Text>
          </View>
        ) : null}
      </Card>

      {/* The month */}
      <Card>
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => moveMonth(-1)}
            disabled={!hasEarlier}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("streakPage.previousMonth")}
            style={hasEarlier ? null : styles.hidden}
          >
            <Icon name="chevron-left" size={font(24)} color={colors.text} />
          </Pressable>
          <Text style={styles.monthTitle}>{month.toLocaleDateString("en-PH", { month: "long", year: "numeric" })}</Text>
          <Pressable
            onPress={() => moveMonth(1)}
            disabled={isThisMonth}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("streakPage.nextMonth")}
            style={isThisMonth ? styles.hidden : null}
          >
            <Icon name="chevron-right" size={font(24)} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.grid}>
          {weekdays.map((letter, index) => (
            <View key={index} style={styles.cell}>
              <Text style={styles.weekday}>{letter}</Text>
            </View>
          ))}
          {cells.map((day, index) => {
            if (day === null) {
              return <View key={`empty-${index}`} style={styles.cell} />;
            }
            const text = localDateText(new Date(month.getFullYear(), month.getMonth(), day));
            const sold = details.saleDays.has(text);
            const closed = details.closedDays.has(text);
            const isToday = text === today;
            // Only a past day without sales can be marked closed
            const canMark = !sold && text < today;
            let state = t("streakPage.stateNone");
            if (sold) {
              state = t("streakPage.stateSold");
            } else if (closed) {
              state = t("streakPage.stateClosed");
            }
            return (
              <View key={text} style={styles.cell}>
                <Pressable
                  style={[
                    styles.day,
                    closed && !sold ? styles.dayClosed : null,
                    isToday ? styles.dayToday : null,
                  ]}
                  disabled={!canMark}
                  onPress={() => toggleClosed(text, !closed)}
                  hitSlop={2}
                  accessibilityRole={canMark ? "button" : "text"}
                  accessibilityLabel={`${day}: ${state}`}
                >
                  {/* The green fill pops in, day after day, when the month shows */}
                  {sold ? (
                    <Animated.View
                      entering={ZoomIn.delay(day * 15).duration(180)}
                      style={[StyleSheet.absoluteFill, styles.daySold, styles.dayFill]}
                    />
                  ) : null}
                  <Text style={[styles.dayText, sold ? styles.dayTextSold : null, text > today ? styles.dayTextFuture : null]}>
                    {day}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={styles.legend}>
          <View style={[styles.legendDot, styles.daySold]} />
          <Text style={styles.legendText}>{t("streakPage.stateSold")}</Text>
          <View style={[styles.legendDot, styles.dayClosed]} />
          <Text style={styles.legendText}>{t("streakPage.stateClosed")}</Text>
        </View>
        <Text style={styles.hint}>{t("streakPage.markHint")}</Text>
      </Card>

      {/* The badges: earned for good, even if a streak ends later */}
      <Card>
        <Text style={styles.cardTitle}>{t("streakPage.badges")}</Text>
        <View
          style={styles.badges}
          onLayout={(event) => {
            const columnWidth = event.nativeEvent.layout.width / BADGES_PER_ROW;
            setBadgeSize(Math.min(columnWidth, 96));
          }}
        >
          {STREAK_MILESTONES.map((milestone) => {
            const earned = details.best >= milestone;
            const isNext = milestone === nextBadge;
            // What to say under the next one: how many more store days
            const daysLeft = t("streakPage.moreDays", { count: milestone - details.current });
            let state = earned ? t("streakPage.earned") : t("streakPage.notYet");
            if (isNext) {
              state = `${state}, ${daysLeft}`;
            }
            return (
              <View
                key={milestone}
                style={styles.badge}
                accessible
                accessibilityLabel={`${t("streakPage.days", { count: milestone })}: ${state}`}
              >
                <StreakBadge milestone={milestone} earned={earned} size={badgeSize} />
                <Text style={[styles.badgeText, !earned && styles.badgeTextOff, isNext && styles.badgeTextNext]}>
                  {isNext ? daysLeft : t("streakPage.daysWord")}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Text style={styles.about}>{t("streakPage.about")}</Text>

      {/* __DEV__ is true in Sarry Dev and Expo Go, false in the real app */}
      {__DEV__ ? (
        <Button
          title={t("streakPage.devPlay", { days: STREAK_MILESTONES[previewIndex] })}
          onPress={playPreview}
          color="grey"
          outline
        />
      ) : null}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: 32,
      gap: 12,
    },
    hero: {
      alignItems: "center",
    },
    heroRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    heroNumber: {
      fontSize: font(32),
      fontFamily: fonts.money,
      color: colors.text,
    },
    best: {
      marginTop: 2,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    week: {
      alignSelf: "stretch",
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 3,
      marginTop: 14,
    },
    weekPill: {
      width: font(38),
      flexShrink: 1, // Extra large: 7 pills get narrower instead of leaving the card
      paddingVertical: 8,
      borderRadius: font(19),
      alignItems: "center",
      backgroundColor: colors.greyBg,
      overflow: "hidden", // keeps the green fill inside the round ends
    },
    weekFill: {
      backgroundColor: colors.green,
    },
    weekLetter: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    weekNumber: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    progress: {
      alignSelf: "stretch",
      marginTop: 12,
    },
    progressText: {
      marginTop: 6,
      textAlign: "center",
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    monthRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    hidden: {
      opacity: 0,
    },
    monthTitle: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
    },
    cell: {
      width: `${100 / 7}%`,
      alignItems: "center",
      paddingVertical: 3,
    },
    weekday: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    day: {
      width: font(34),
      height: font(34),
      borderRadius: font(17),
      alignItems: "center",
      justifyContent: "center",
    },
    daySold: {
      backgroundColor: colors.green,
    },
    // The fill sits behind the day's number, in the same circle
    dayFill: {
      borderRadius: font(17),
    },
    // Closed: a ring, so it isn't told by color alone
    dayClosed: {
      borderWidth: 1.5,
      borderColor: colors.textMuted,
      borderStyle: "dashed",
    },
    dayToday: {
      borderWidth: 2,
      borderColor: colors.text,
    },
    dayText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    dayTextSold: {
      color: colors.white,
    },
    dayTextFuture: {
      color: colors.textMuted,
    },
    legend: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 10,
    },
    legendDot: {
      width: 14,
      height: 14,
      borderRadius: 7,
    },
    legendText: {
      marginRight: 10,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    hint: {
      marginTop: 6,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    cardTitle: {
      marginBottom: 10,
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
    },
    badges: {
      flexDirection: "row",
      flexWrap: "wrap", // a new row when one is full
      justifyContent: "center", // the two on the second row sit in the middle
      rowGap: 12,
    },
    badge: {
      width: `${100 / BADGES_PER_ROW}%`,
      alignItems: "center",
    },
    badgeText: {
      marginTop: 4,
      textAlign: "center",
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.text,
    },
    badgeTextOff: {
      color: colors.textMuted,
    },
    badgeTextNext: {
      color: colors.green,
    },
    about: {
      paddingHorizontal: 4,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
  });
}
