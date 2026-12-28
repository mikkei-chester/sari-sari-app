import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import MoreRow from "@/components/MoreRow";
import { getSetting } from "@/db";
import { sarryAlert, sarryError } from "@/dialog";
import { shareErrorLog } from "@/errorLog";
import { openReport, thisPhone } from "@/openReport";
import { phoneLine } from "@/report";
import { snapNeedsDevBuild } from "@/snap";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// This file is the route "/help" ("Help & fixes"), opened from the bottom of
// More. It holds the tools that aren't about running the store: learning
// Sarry, and finding problems (error log, speed test, Snap test). They used
// to be two groups on More, which made More long.
export default function HelpScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  // Snap test: only in the Sarry Dev build (__DEV__ is false in the real APK;
  // Expo Go can't run Snap), and only when Settings → Scanning → Show Snap
  // details is on
  const [snapDetails, setSnapDetails] = useState(false);
  useEffect(() => {
    getSetting(db, "snap_details")
      .then((value) => setSnapDetails(value === "1"))
      .catch((error) => console.log("Couldn't read snap_details:", error));
  }, []);
  const showSnapTest = __DEV__ && !snapNeedsDevBuild() && snapDetails;

  // Report a problem: show what will be in the message, then let them choose.
  // The error log goes only if they tap it.
  function askReport() {
    sarryAlert(t("more.reportProblem"), t("more.reportText", { phone: phoneLine(thisPhone()) }), [
      { text: t("more.reportMessenger"), onPress: () => openReport("problem").catch(sarryError) },
      { text: t("more.reportLog"), onPress: () => shareErrorLog().catch(sarryError) },
      { text: t("common.cancel"), style: "cancel" },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.sectionCaps}>{t("more.learnGroup")}</Text>
      <View style={styles.card}>
        {/* The how-tos, the tour again and common questions */}
        <MoreRow
          cartoon="tour"
          title={t("more.learn")}
          description={t("more.learnDesc")}
          last
          onPress={() => router.push("/learn")}
        />
      </View>

      {/* Opens Messenger with the message started; nothing is sent by itself */}
      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.reportGroup")}</Text>
      <View style={styles.card}>
        <MoreRow
          cartoon="phone"
          title={t("more.reportProblem")}
          description={t("more.reportProblemDesc")}
          onPress={askReport}
        />
        <MoreRow
          cartoon="star"
          title={t("more.suggest")}
          description={t("more.suggestDesc")}
          last
          onPress={() => openReport("idea").catch(sarryError)}
        />
      </View>

      <Text style={[styles.sectionCaps, styles.groupGap]}>{t("more.troubleshootGroup")}</Text>
      <View style={styles.card}>
        {/* For testing in the store: problems the app wrote down */}
        <MoreRow
          cartoon="bug"
          title={t("more.errorLog")}
          description={t("more.errorLogDesc")}
          onPress={() => router.push("/error-log")}
        />
        {/* How fast it is on this phone (also in the real app) */}
        <MoreRow
          cartoon="speed"
          title={t("more.speedTest")}
          description={t("more.speedTestDesc")}
          last={!showSnapTest}
          onPress={() => router.push("/speed-test")}
        />
        {showSnapTest ? (
          <MoreRow
            cartoon="camera"
            title={t("more.snapTest")}
            description={t("more.snapTestDesc")}
            last
            onPress={() => router.push("/snap-test")}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: 32,
    },
    groupGap: {
      marginTop: 18,
    },
    sectionCaps: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 1,
      textTransform: "uppercase",
      color: colors.textSoft,
      marginBottom: 8,
      marginLeft: 2,
    },
    card: {
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
  });
}
