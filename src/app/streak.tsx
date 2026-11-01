import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import Card from "@/components/Card";
import Icon from "@/components/Icon";
import ProgressBar from "@/components/ProgressBar";
import SarryIcon from "@/components/SarryIcon";
import SarrySays from "@/components/SarrySays";
import { setDayClosed } from "@/closed";
import { localDateText } from "@/dates";
import { sarryError } from "@/dialog";
import { getStreakDetails, nextMilestone, STREAK_MILESTONES, StreakDetails } from "@/streak";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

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
  const weekdays = t("streakPage.weekdays").split(",");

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
          <Text style={styles.heroNumber}>{t("streakPage.days", { count: details.current })}</Text>
        </View>
        <Text style={styles.best}>{t("streakPage.best", { count: details.best })}</Text>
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
                    sold ? styles.daySold : null,
                    isToday ? styles.dayToday : null,
                  ]}
                  disabled={!canMark}
                  onPress={() => toggleClosed(text, !closed)}
                  hitSlop={2}
                  accessibilityRole={canMark ? "button" : "text"}
                  accessibilityLabel={`${day}: ${state}`}
                >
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
        <View style={styles.badges}>
          {STREAK_MILESTONES.map((milestone) => {
            const earned = details.best >= milestone;
            return (
              <View
                key={milestone}
                style={styles.badge}
                accessible
                accessibilityLabel={`${t("streakPage.days", { count: milestone })}: ${
                  earned ? t("streakPage.earned") : t("streakPage.notYet")
                }`}
              >
                <View style={[styles.badgeIcon, { backgroundColor: earned ? colors.yellowBg : colors.greyBg }]}>
                  <SarryIcon name="streak" size={font(30)} off={!earned} />
                  {earned ? null : (
                    <View style={styles.badgeLock}>
                      <Icon name="lock" size={font(12)} color={colors.textMuted} />
                    </View>
                  )}
                </View>
                <Text style={[styles.badgeText, earned ? null : styles.badgeTextOff]} numberOfLines={1} adjustsFontSizeToFit>
                  {t("streakPage.days", { count: milestone })}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Text style={styles.about}>{t("streakPage.about")}</Text>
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
      flexWrap: "wrap",
      rowGap: 12,
    },
    badge: {
      width: "25%",
      alignItems: "center",
      paddingHorizontal: 2,
    },
    badgeIcon: {
      width: font(52),
      height: font(52),
      borderRadius: radius.medium,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeLock: {
      position: "absolute",
      right: 3,
      bottom: 3,
    },
    badgeText: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.text,
    },
    badgeTextOff: {
      color: colors.textMuted,
    },
    about: {
      paddingHorizontal: 4,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
  });
}
