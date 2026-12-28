import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import NothingPhotosCard from "@/components/NothingPhotosCard";
import SnapCheckupCard from "@/components/SnapCheckupCard";
import { getSetting, setSetting } from "@/db";
import { snapNeedsDevBuild } from "@/snap";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/snap-settings" (Settings → Snap): the Snap switches
// and the "Not an item" photos. They used to sit in the long Settings page.
export default function SnapSettingsScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [handsFree, setHandsFree] = useState(true);
  const [snapDetails, setSnapDetails] = useState(false); // Sarry Dev: Snap details + Snap test

  useEffect(() => {
    getSetting(db, "snap_hands_free")
      .then((saved) => setHandsFree(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    getSetting(db, "snap_details")
      .then((saved) => setSnapDetails(saved === "1"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
  }, []);

  // One small helper: show the new value at once, then save it
  function save(key: string, setter: (on: boolean) => void, on: boolean) {
    setter(on);
    setSetting(db, key, on ? "1" : "0").catch((error) => console.log("Couldn't save the Snap choice:", error));
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t("settings.handsFree")}</Text>
            <Text style={styles.note}>{t("settings.handsFreeHint")}</Text>
          </View>
          <Switch
            value={handsFree}
            onValueChange={(on) => save("snap_hands_free", setHandsFree, on)}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("settings.handsFree")}
          />
        </View>

        <View style={[styles.switchRow, styles.switchRowGap]}>
          <View style={styles.switchText}>
            {/* No switch since 1.11: Snap never sells by itself (src/snapSelling.ts) */}
            <Text style={styles.switchTitle}>{t("settings.snapAsks")}</Text>
            <Text style={styles.note}>{t("settings.snapAsksHint")}</Text>
          </View>
        </View>

        {/* For testing Snap: Sarry Dev only (__DEV__ is false in the real app) */}
        {!__DEV__ ? null : (
          <View style={[styles.switchRow, styles.switchRowGap]}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>{t("settings.snapDetails")}</Text>
              <Text style={styles.note}>{t("settings.snapDetailsHint")}</Text>
            </View>
            <Switch
              value={snapDetails}
              onValueChange={(on) => save("snap_details", setSnapDetails, on)}
              trackColor={{ false: colors.border, true: colors.green }}
              thumbColor={colors.white}
              accessibilityLabel={t("settings.snapDetails")}
            />
          </View>
        )}
      </Card>

      {/* The game: show tricky sides, teach Snap when it's wrong */}
      {snapNeedsDevBuild() ? null : (
        <Card style={styles.nothingCard}>
          <Text style={styles.switchTitle}>{t("titles.trainSnap")}</Text>
          <Text style={styles.note}>{t("trainSnap.cardHint")}</Text>
          <Button
            title={t("trainSnap.open")}
            color="green"
            style={styles.playButton}
            onPress={() => router.push("/train-snap")}
          />
        </Card>
      )}

      {/* What Snap should ignore (empty counter, hand, face) */}
      {snapNeedsDevBuild() ? null : <NothingPhotosCard style={styles.nothingCard} />}

      {/* Snap check-up: the photo coach for every item at once (step 7, part 1) */}
      {snapNeedsDevBuild() ? null : <SnapCheckupCard style={styles.nothingCard} />}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    playButton: {
      marginTop: 12,
    },
    switchRowGap: {
      marginTop: 14,
    },
    switchText: {
      flex: 1,
    },
    switchTitle: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    note: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    nothingCard: {
      marginTop: 10,
    },
  });
}
