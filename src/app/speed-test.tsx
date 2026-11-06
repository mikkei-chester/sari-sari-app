import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import Hourglass from "@/components/motion/loaders/Hourglass";
import { addTestProducts, countTestProducts, removeTestProducts } from "@/db";
import { sarryAlert } from "@/dialog";
import { clearSpeedLog, getSpeedSummary, SpeedSummary } from "@/speedLog";
import { fonts } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// How many products the "real-size store" test adds
const TEST_COUNT = 500;

// The name of each measured thing. `as const` keeps the exact key names,
// which t() checks against en.ts.
const KIND_WORDS = {
  home: "speedTest.home",
  more: "speedTest.more",
  report: "speedTest.report",
  insights: "speedTest.insights",
  homeSale: "speedTest.homeSale",
  snapTap: "speedTest.snapTap",
} as const;

// This file is the route "/speed-test" (More → For troubleshooting → Speed
// test): how long Home, a sale and a Snap took on this phone
// (src/speedLog.ts). In Sarry Dev it can also add 500 test products, to see
// how the app feels with a real-size store.
export default function SpeedTestScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [summary, setSummary] = useState<SpeedSummary[]>([]);
  const [testCount, setTestCount] = useState(0);
  const [working, setWorking] = useState(false);

  async function load() {
    setSummary(getSpeedSummary());
    if (__DEV__) {
      try {
        setTestCount(await countTestProducts(db));
      } catch (error) {
        console.log("Couldn't count the test products:", error);
      }
    }
  }

  // Fresh numbers every time the screen shows (after using Home etc.)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  function clear() {
    clearSpeedLog();
    setSummary([]);
  }

  async function addTest() {
    setWorking(true);
    const started = Date.now();
    try {
      await addTestProducts(db, TEST_COUNT);
      sarryAlert(t("speedTest.added", { count: TEST_COUNT }), t("speedTest.addedText", { ms: Date.now() - started }));
    } catch (error) {
      sarryAlert(t("speedTest.couldntAdd"), String(error));
    }
    setWorking(false);
    load();
  }

  async function removeTest() {
    setWorking(true);
    try {
      await removeTestProducts(db);
    } catch (error) {
      sarryAlert(t("speedTest.couldntRemove"), String(error));
    }
    setWorking(false);
    load();
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.intro}>{t("speedTest.intro")}</Text>

      {/* 1. The results: one card, a thin line between the rows */}
      {summary.length === 0 ? (
        <EmptyState icon="speedometer-outline" title={t("speedTest.emptyTitle")} message={t("speedTest.empty")} />
      ) : (
        <Card>
          <View style={styles.resultsHeader}>
            <Text style={styles.cardTitle}>{t("speedTest.resultsTitle")}</Text>
            <Button title={t("speedTest.clear")} mIcon="delete" color="grey" outline size="small" onPress={clear} />
          </View>
          {summary.map((line, index) => (
            <View key={line.kind} style={[styles.row, index > 0 ? styles.rowLine : null]}>
              <View style={styles.flex1}>
                <Text style={styles.kind}>{t(KIND_WORDS[line.kind])}</Text>
                <Text style={styles.details}>
                  {t("speedTest.details", { count: line.count, average: line.average, slowest: line.slowest })}
                </Text>
              </View>
              <Text style={styles.ms}>{t("speedTest.ms", { ms: line.last })}</Text>
            </View>
          ))}
        </Card>
      )}

      {/* 2. Dev tools, last. Sarry Dev only (__DEV__ is false in the real
          app): never put test products in the real store */}
      {__DEV__ ? (
        <View style={styles.devSection}>
          <Text style={styles.section}>{t("speedTest.devTitle")}</Text>
          <Card>
            <Text style={styles.cardTitle}>{t("speedTest.storeTitle")}</Text>
            <Text style={styles.note}>{t("speedTest.storeText", { count: TEST_COUNT })}</Text>
            <Text style={styles.count}>{t("speedTest.testCount", { count: testCount })}</Text>
            <View style={styles.buttons}>
              <Button
                title={t("speedTest.add", { count: TEST_COUNT })}
                mIcon="add"
                color="blue"
                style={styles.flex1}
                disabled={working}
                onPress={addTest}
              />
              <Button
                title={t("speedTest.remove")}
                mIcon="delete"
                color="red"
                outline
                style={styles.flex1}
                disabled={working || testCount === 0}
                onPress={removeTest}
              />
            </View>
            {/* The hourglass runs only while the database is busy */}
            {working ? (
              <View style={styles.workingRow}>
                <Hourglass size={24} />
                <Text style={styles.note}>{t("speedTest.working")}</Text>
              </View>
            ) : null}
          </Card>
        </View>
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
    intro: {
      fontSize: font(13),
      color: colors.textSoft,
    },
    resultsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 10,
    },
    rowLine: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    flex1: {
      flex: 1,
    },
    kind: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    details: {
      marginTop: 2,
      fontSize: font(12),
      color: colors.textMuted,
    },
    ms: {
      fontSize: font(17),
      fontFamily: fonts.money,
      color: colors.text,
    },
    devSection: {
      marginTop: 12,
      gap: 8,
    },
    section: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    cardTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    note: {
      fontSize: font(13),
      color: colors.textSoft,
      marginTop: 4,
    },
    count: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
      marginTop: 6,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    workingRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 12,
    },
  });
}
