import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { DrawerCount, getClosingHistory } from "@/db";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/closings": every closed day, short / over / matches.
export default function ClosingsScreen() {
  const styles = useStyles(makeStyles);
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
      <View style={styles.totals}>
        <Text style={styles.totalShort}>Short in total: {formatPeso(totalShort)}</Text>
        <Text style={styles.totalOver}>Over in total: {formatPeso(totalOver)}</Text>
      </View>

      <FlatList
        data={closings}
        keyExtractor={(item) => item.countedAt}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No closed days yet. Use "Close the day" on the Today report.
          </Text>
        }
        renderItem={({ item }) => {
          let result = "matches";
          let resultStyle = styles.ok;
          if (item.difference < 0) {
            result = `${formatPeso((-item.difference))} short`;
            resultStyle = styles.short;
          } else if (item.difference > 0) {
            result = `${formatPeso(item.difference)} over`;
          }

          return (
            <View style={styles.row}>
              <View style={styles.rowText}>
                {/* "2026-10-18 20:05:00" → date and time */}
                <Text style={styles.day}>{item.countedAt.slice(0, 10)}</Text>
                <Text style={styles.detail}>
                  closed {item.countedAt.slice(11, 16)} · expected {formatPeso(item.expected)} ·
                  counted {formatPeso((item.counted - item.startingChange))}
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
