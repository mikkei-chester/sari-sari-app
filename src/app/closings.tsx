import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { dayTitle } from "@/dates";
import { DrawerCount, getClosingHistory } from "@/db";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/closings": every closed day, short / over / matches.
export default function ClosingsScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [closings, setClosings] = useState<DrawerCount[]>([]);

  async function loadClosings() {
    try {
      const loaded = await getClosingHistory(db);
      setClosings(loaded);
    } catch (error) {
      console.log("Couldn't load closings:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadClosings();
    }, [])
  );

  // Add up all the short and over amounts
  let totalShort = 0;
  let totalOver = 0;
  for (const closing of closings) {
    if (closing.difference < 0) {
      totalShort = totalShort - closing.difference; // difference is negative
    } else {
      totalOver = totalOver + closing.difference;
    }
  }

  return (
    <View style={styles.screen}>
      {/* Only what's really there: a red "Short: ₱0.00" looked like a problem */}
      {closings.length > 0 ? (
        <View style={styles.totals}>
          {totalShort > 0 ? (
            <Text style={styles.totalShort}>{t("closings.totalShort", { amount: formatPeso(totalShort) })}</Text>
          ) : null}
          {totalOver > 0 ? (
            <Text style={styles.totalOver}>{t("closings.totalOver", { amount: formatPeso(totalOver) })}</Text>
          ) : null}
          {totalShort === 0 && totalOver === 0 ? <Text style={styles.totalOver}>{t("closings.allMatched")}</Text> : null}
        </View>
      ) : null}

      <FlatList
        data={closings}
        keyExtractor={(item) => item.countedAt}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {t("closings.empty")}
          </Text>
        }
        renderItem={({ item }) => {
          let result = t("report.closedMatches");
          let resultStyle = styles.ok;
          if (item.difference < 0) {
            result = t("report.closedShort", { amount: formatPeso(-item.difference) });
            resultStyle = styles.short;
          } else if (item.difference > 0) {
            result = t("report.closedOver", { amount: formatPeso(item.difference) });
          }

          return (
            <View style={styles.row}>
              <View style={styles.rowText}>
                {/* "2026-10-18 20:05:00" → date and time */}
                <Text style={styles.day}>{dayTitle(item.countedAt)}</Text>
                <Text style={styles.detail}>
                  {t("closings.detail", {
                    time: item.countedAt.slice(11, 16),
                    expected: formatPeso(item.expected),
                    counted: formatPeso(item.counted - item.startingChange),
                  })}
                </Text>
              </View>
              <Text style={resultStyle}>{result}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 16,
    },
    totals: {
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.yellowBg,
      marginBottom: 8,
    },
    totalShort: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.red,
    },
    totalOver: {
      fontSize: font(14),
      color: colors.textSoft,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      marginBottom: 8,
      ...cardShadow,
    },
    rowText: {
      flex: 1,
    },
    day: {
      color: colors.text, // dark mode: never the default black
      fontSize: font(16),
      fontFamily: fonts.label,
    },
    detail: {
      fontSize: font(12),
      color: colors.textMuted,
    },
    ok: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.green,
    },
    short: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.red,
    },
    empty: {
      fontSize: font(16),
      textAlign: "center",
      marginTop: 40,
      color: colors.textSoft,
    },
  });
}
