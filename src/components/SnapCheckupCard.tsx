import { useSQLiteContext } from "expo-sqlite";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import { getAllProducts, getSnapPhotoCounts } from "@/db";
import { adviseSnapPhotos, loadCheckupScore, SnapCheckupScore } from "@/snap";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { shortDate } from "@/utang";

// What the check-up found for one item.
// The `|` means "one of these": a row is good, OR mixed up with another
// item (then it also has that item's name), OR like the empty counter, OR has
// too few photos to check.
type CheckResult =
  | { kind: "good" }
  | { kind: "looksLike"; otherName: string }
  | { kind: "likeNothing" }
  | { kind: "few" };

type CheckRow = {
  productId: number;
  name: string;
  result: CheckResult;
};

// Problems first, good ones last
const ORDER = { likeNothing: 0, looksLike: 1, few: 2, good: 3 };

// Snap check-up, part 1 (Snap that calibrates itself, step 7).
// Runs the photo coach (adviseSnapPhotos in snap.ts) on EVERY item with Snap
// photos and lists what it says. It only shows advice: it never changes when
// Snap sells. Needs the Snap model, so Sarry Dev / APK only (not Expo Go).
export default function SnapCheckupCard(props: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [rows, setRows] = useState<CheckRow[] | null>(null); // null = not run yet
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  // The last guided check-up's score (null = never run)
  const [lastScore, setLastScore] = useState<SnapCheckupScore | null>(null);

  // Read it each time Settings → Snap shows, so it's fresh after a check-up
  useFocusEffect(
    useCallback(() => {
      loadCheckupScore(db)
        .then(setLastScore)
        .catch((error) => console.log("Couldn't load the Snap check-up score:", error));
    }, [])
  );

  async function runCheckup() {
    setChecking(true);
    setRows(null);
    try {
      // Read both lists at the same time (Promise.all waits for both)
      const [products, counts] = await Promise.all([getAllProducts(db), getSnapPhotoCounts(db)]);
      const withPhotos = products.filter((product) => (counts[product.id] ?? 0) > 0);
      // A product's name by its id, for "mixes it up with Salt"
      const names: Record<number, string> = {};
      for (const product of products) {
        names[product.id] = product.name;
      }
      setTotal(withPhotos.length);
      setDone(0);

      const found: CheckRow[] = [];
      // One item at a time (not Promise.all): each check is heavy math, and
      // doing them one by one lets the screen show "Checking 3 of 20".
      for (let i = 0; i < withPhotos.length; i++) {
        const product = withPhotos[i];
        const advice = await adviseSnapPhotos(db, product.id);
        let result: CheckResult;
        if (advice === null) {
          result = { kind: "few" };
        } else if (advice.kind === "looksLike") {
          result = { kind: "looksLike", otherName: names[advice.productId] ?? "?" };
        } else {
          result = { kind: advice.kind };
        }
        found.push({ productId: product.id, name: product.name, result: result });
        setDone(i + 1);
        // Give the screen a moment to redraw the counter before the next item.
        // setTimeout(..., 0) puts the rest of this loop at the back of the
        // line, so React gets its turn first.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      found.sort((a, b) => ORDER[a.result.kind] - ORDER[b.result.kind]);
      setRows(found);
    } catch (error) {
      console.log("Couldn't run the Snap check-up:", error);
      setRows([]);
    }
    setChecking(false);
  }

  // The words and color for one row
  function describe(result: CheckResult): { text: string; color: string } {
    if (result.kind === "good") {
      return { text: t("snapCheckup.good"), color: colors.green };
    }
    if (result.kind === "looksLike") {
      return { text: t("snapCheckup.looksLike", { name: result.otherName }), color: colors.orange };
    }
    if (result.kind === "likeNothing") {
      return { text: t("snapCheckup.likeNothing"), color: colors.red };
    }
    return { text: t("snapCheckup.few"), color: colors.textMuted };
  }

  let goodCount = 0;
  if (rows !== null) {
    goodCount = rows.filter((row) => row.result.kind === "good").length;
  }

  return (
    <Card style={props.style}>
      <Text style={styles.title}>{t("snapCheckup.title")}</Text>
      <Text style={styles.small}>{t("snapCheckup.hint")}</Text>

      {/* Part 2: the guided check-up at the counter, with a score */}
      <View style={styles.guided}>
        <Text style={styles.small}>{t("snapCheckup.guidedHint")}</Text>
        {lastScore !== null ? (
          <>
            <Text style={styles.lastScore}>
              {t("snapCheckup.lastTime", {
                date: shortDate(lastScore.date),
                right: lastScore.right,
                total: lastScore.total,
              })}
            </Text>
            {lastScore.ignored === null ? null : (
              <Text style={[styles.small, { color: lastScore.ignored ? colors.green : colors.red }]}>
                {lastScore.ignored ? t("snapCheckup.lastIgnored") : t("snapCheckup.lastNotIgnored")}
              </Text>
            )}
          </>
        ) : null}
        <View style={styles.buttonRow}>
          <Button
            title={t("snapCheckup.guided")}
            color="green"
            size="small"
            onPress={() => router.push("/snap-checkup")}
          />
        </View>
      </View>

      {checking ? (
        <Text style={styles.progress}>{t("snapCheckup.checking", { done: done, total: total })}</Text>
      ) : (
        <View style={styles.buttonRow}>
          <Button
            title={rows === null ? t("snapCheckup.run") : t("snapCheckup.runAgain")}
            color="green"
            outline={true}
            size="small"
            onPress={runCheckup}
          />
        </View>
      )}

      {rows !== null && !checking ? (
        <View style={styles.list}>
          {rows.length === 0 ? (
            <Text style={styles.small}>{t("snapCheckup.none")}</Text>
          ) : (
            <Text style={styles.summary}>{t("snapCheckup.summary", { good: goodCount, total: rows.length })}</Text>
          )}
          {rows.map((row) => {
            const shown = describe(row.result);
            return (
              <Pressable
                key={row.productId}
                style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
                onPress={() => router.push({ pathname: "/product/[id]", params: { id: row.productId } })}
                accessibilityRole="button"
                accessibilityLabel={row.name + ", " + shown.text}
              >
                <View style={[styles.dot, { backgroundColor: shown.color }]} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>{row.name}</Text>
                  <Text style={[styles.small, { color: shown.color }]}>{shown.text}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    title: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
      marginBottom: 6,
    },
    small: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    progress: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      marginTop: 12,
    },
    guided: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    lastScore: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      marginTop: 6,
    },
    buttonRow: {
      flexDirection: "row",
      marginTop: 12,
    },
    list: {
      marginTop: 12,
    },
    summary: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      marginBottom: 4,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    pressed: {
      opacity: 0.7,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    rowText: {
      flex: 1,
    },
    name: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
  });
}
