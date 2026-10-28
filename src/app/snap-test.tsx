import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import { getAllSnapPhotos } from "@/db";
import { sarryAlert } from "@/dialog";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { embedPhoto, loadSnapModel, similarity, snapNeedsDevBuild } from "@/snap";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One Snap photo, read by the model
type Embedded = {
  productId: number;
  productName: string;
  embedding: Float32Array;
};

// One product's line in the results
type ProductResult = {
  name: string;
  photos: number;
  same: number | null; // how alike its own photos are (null = only 1 photo)
  closestOther: number | null; // the most alike photo of ANOTHER product
  closestOtherName: string;
};

// The accuracy test's result
type Accuracy = {
  tested: number; // photos that could be tested (their product has 2+ photos)
  right: number; // ... where the right product came out first
  mistakes: string[]; // e.g. "Egg photo 2 → Bread (0.31)"
};

// A guess for "Try a snap"
type Guess = {
  name: string;
  score: number;
};

// This file is the route "/snap-test" (More → Snap test): checks that the
// Snap model runs on this phone, and how well it tells the products apart.
// Nothing here is saved; it's only a test before the real Snap button.
export default function SnapTestScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [busy, setBusy] = useState(false);
  const [timing, setTiming] = useState<string | null>(null);
  const [embedded, setEmbedded] = useState<Embedded[]>([]);
  const [results, setResults] = useState<ProductResult[]>([]);
  const [accuracy, setAccuracy] = useState<Accuracy | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);

  // Read every Snap photo with the model, then compare them all
  async function runTest() {
    setBusy(true);
    setGuesses([]);
    try {
      // Date.now() before and after = how many milliseconds it took
      const loadStart = Date.now();
      await loadSnapModel();
      const loadMs = Date.now() - loadStart;

      const photos = await getAllSnapPhotos(db);
      const list: Embedded[] = [];
      const readStart = Date.now();
      for (const photo of photos) {
        const embedding = await embedPhoto(photoUri(photo.file));
        list.push({ productId: photo.productId, productName: photo.productName, embedding: embedding });
      }
      const perPhotoMs = photos.length > 0 ? Math.round((Date.now() - readStart) / photos.length) : 0;

      setEmbedded(list);
      setResults(compareAll(list));
      setAccuracy(testAccuracy(list));
      setTiming(t("snapTest.timing", { load: loadMs, count: photos.length, each: perPhotoMs }));
    } catch (error) {
      sarryAlert(t("snapTest.failed"), String(error));
    }
    setBusy(false);
  }

  // Take a new photo, compare it with every Snap photo, show the best 3 products
  async function trySnap() {
    let file: string | null = null;
    try {
      file = await takeProductPhoto();
      if (file === null) {
        return; // cancelled
      }
      setBusy(true);
      const snap = await embedPhoto(photoUri(file));
      // Each product's score = its MOST alike photo
      const best: Record<number, Guess> = {};
      for (const item of embedded) {
        const score = similarity(snap, item.embedding);
        const current = best[item.productId];
        if (current === undefined || score > current.score) {
          best[item.productId] = { name: item.productName, score: score };
        }
      }
      // Object.values = the Guess objects as a list; sort biggest first
      const sorted = Object.values(best).sort((a, b) => b.score - a.score);
      setGuesses(sorted.slice(0, 3));
    } catch (error) {
      sarryAlert(t("snapTest.failed"), String(error));
    }
    if (file !== null) {
      deletePhotoFile(file); // the test photo isn't kept
    }
    setBusy(false);
  }

  if (snapNeedsDevBuild()) {
    return (
      <View style={styles.screen}>
        <Text style={styles.text}>{t("snapTest.needsDevBuild")}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.text}>{t("snapTest.intro")}</Text>
      <Button
        title={busy ? t("snapTest.working") : t("snapTest.run")}
        mIcon="play-arrow"
        color="blue"
        disabled={busy}
        onPress={runTest}
      />
      {timing !== null ? <Text style={styles.timing}>{timing}</Text> : null}

      {/* The accuracy test: one honest number + what gets mixed up */}
      {accuracy !== null && accuracy.tested > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.title}>{t("snapTest.accuracyTitle")}</Text>
          <Text style={styles.big}>
            {t("snapTest.accuracy", {
              right: accuracy.right,
              tested: accuracy.tested,
              percent: Math.round((accuracy.right / accuracy.tested) * 100),
            })}
          </Text>
          <Text style={styles.small}>{t("snapTest.accuracyHint")}</Text>
          {accuracy.mistakes.map((mistake) => (
            <Text key={mistake} style={[styles.small, { color: colors.red }]}>
              {mistake}
            </Text>
          ))}
        </Card>
      ) : null}

      {results.length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.title}>{t("snapTest.howAlike")}</Text>
          <Text style={styles.small}>{t("snapTest.howAlikeHint")}</Text>
          {results.map((result) => {
            // Good = its own photos are more alike than the closest other product
            const good = result.same !== null && result.closestOther !== null && result.same > result.closestOther;
            return (
              <View key={result.name} style={styles.row}>
                <Text style={styles.rowName}>
                  {result.name} ({result.photos})
                </Text>
                <Text style={[styles.small, { color: good ? colors.green : colors.textSoft }]}>
                  {t("snapTest.rowScores", {
                    same: result.same !== null ? result.same.toFixed(2) : "—",
                    other: result.closestOther !== null ? result.closestOther.toFixed(2) : "—",
                    otherName: result.closestOtherName,
                  })}
                </Text>
              </View>
            );
          })}
        </Card>
      ) : null}

      {embedded.length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.title}>{t("snapTest.tryTitle")}</Text>
          <Text style={styles.small}>{t("snapTest.tryHint")}</Text>
          <Button title={t("snapTest.try")} mIcon="photo-camera" color="green" disabled={busy} onPress={trySnap} />
          {guesses.map((guess, index) => (
            <Text key={guess.name} style={styles.guess}>
              {index + 1}. {guess.name} · {guess.score.toFixed(2)}
            </Text>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

// "Leave one out": hide one photo, and see if the OTHER photos still pick
// its product as number 1 (each product's score = its most alike photo,
// like Snap does). Repeat for every photo. Only photos whose product has
// another photo can be tested.
function testAccuracy(list: Embedded[]): Accuracy {
  let tested = 0;
  let right = 0;
  const mistakes: string[] = [];
  // How many photos each product has, and a counter for "photo 2" labels
  const photoCount: Record<number, number> = {};
  for (const item of list) {
    photoCount[item.productId] = (photoCount[item.productId] ?? 0) + 1;
  }
  const seen: Record<number, number> = {};

  for (let i = 0; i < list.length; i++) {
    const hidden = list[i];
    seen[hidden.productId] = (seen[hidden.productId] ?? 0) + 1;
    if (photoCount[hidden.productId] < 2) {
      continue; // nothing left to compare it with
    }
    // Each product's best score against the hidden photo, without itself
    const best: Record<number, { name: string; score: number }> = {};
    for (let j = 0; j < list.length; j++) {
      if (j === i) {
        continue;
      }
      const score = similarity(hidden.embedding, list[j].embedding);
      const current = best[list[j].productId];
      if (current === undefined || score > current.score) {
        best[list[j].productId] = { name: list[j].productName, score: score };
      }
    }
    let winnerId = -1;
    let winnerScore = -1;
    for (const id of Object.keys(best)) {
      if (best[Number(id)].score > winnerScore) {
        winnerScore = best[Number(id)].score;
        winnerId = Number(id);
      }
    }
    tested = tested + 1;
    if (winnerId === hidden.productId) {
      right = right + 1;
    } else {
      mistakes.push(
        `${hidden.productName} photo ${seen[hidden.productId]} → ${best[winnerId].name} (${winnerScore.toFixed(2)})`
      );
    }
  }
  return { tested: tested, right: right, mistakes: mistakes };
}

// For each product: the average likeness of its own photos (pair by pair),
// and its single most alike photo from any other product.
function compareAll(list: Embedded[]): ProductResult[] {
  // Group the photos by product: { 12: [a, b, c], 15: [d] }
  const groups: Record<number, Embedded[]> = {};
  for (const item of list) {
    if (groups[item.productId] === undefined) {
      groups[item.productId] = [];
    }
    groups[item.productId].push(item);
  }

  const results: ProductResult[] = [];
  for (const own of Object.values(groups)) {
    // Own photos, every pair once (i with every j after it)
    let sameTotal = 0;
    let samePairs = 0;
    for (let i = 0; i < own.length; i++) {
      for (let j = i + 1; j < own.length; j++) {
        sameTotal = sameTotal + similarity(own[i].embedding, own[j].embedding);
        samePairs = samePairs + 1;
      }
    }
    // The most alike photo of another product
    let closestOther: number | null = null;
    let closestOtherName = "";
    for (const mine of own) {
      for (const other of list) {
        if (other.productId === mine.productId) {
          continue;
        }
        const score = similarity(mine.embedding, other.embedding);
        if (closestOther === null || score > closestOther) {
          closestOther = score;
          closestOtherName = other.productName;
        }
      }
    }
    results.push({
      name: own[0].productName,
      photos: own.length,
      same: samePairs > 0 ? sameTotal / samePairs : null,
      closestOther: closestOther,
      closestOtherName: closestOtherName,
    });
  }
  return results;
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 12,
      paddingBottom: 32,
      gap: 10,
    },
    text: {
      fontSize: font(14),
      color: colors.textSoft,
    },
    timing: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.text,
    },
    card: {
      gap: 6,
    },
    big: {
      fontSize: font(22),
      fontWeight: "bold",
      color: colors.green,
    },
    title: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
    },
    small: {
      fontSize: font(13),
      color: colors.textSoft,
    },
    row: {
      paddingVertical: 6,
      borderTopWidth: 1,
      borderTopColor: colors.greyBg,
    },
    rowName: {
      fontSize: font(14),
      fontWeight: "bold",
      color: colors.text,
    },
    guess: {
      fontSize: font(15),
      color: colors.text,
      marginTop: 4,
    },
  });
}
