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
import { MIN_NOTHING_PHOTOS, snapNeedsDevBuild } from "@/snap";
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
  const [snapAuto, setSnapAuto] = useState(true);
  const [snapDetails, setSnapDetails] = useState(false); // Sarry Dev: Snap details + Snap test
  // How many "Not an item" photos there are (null = not counted yet)
  const [nothingCount, setNothingCount] = useState<number | null>(null);

  useEffect(() => {
    getSetting(db, "snap_hands_free")
      .then((saved) => setHandsFree(saved !== "0"))
      .catch((error) => console.log("Couldn't load the Snap choice:", error));
    // "Snap sells items it knows": ON unless turned off. It also needs "Not an item" photos.
    getSetting(db, "snap_sells_itself")
      .then((saved) => setSnapAuto(saved !== "0"))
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
            <Text style={styles.switchTitle}>{t("settings.snapAuto")}</Text>
            <Text style={styles.note}>{t("settings.snapAutoHint")}</Text>
            {/* On, but too few photos to compare a hand or the counter with:
                Snap keeps asking until there are MIN_NOTHING_PHOTOS "Not an
                item" photos. Hidden while not counted yet (null). */}
            {snapAuto && nothingCount !== null && nothingCount < MIN_NOTHING_PHOTOS ? (
              <Text style={[styles.note, { color: colors.orange }]}>
                {t("settings.snapAutoNeedsNothing", { min: MIN_NOTHING_PHOTOS })}
              </Text>
            ) : null}
          </View>
          <Switch
            value={snapAuto}
            onValueChange={(on) => save("snap_sells_itself", setSnapAuto, on)}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("settings.snapAuto")}
          />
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
      {snapNeedsDevBuild() ? null : <NothingPhotosCard style={styles.nothingCard} onCount={setNothingCount} />}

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
