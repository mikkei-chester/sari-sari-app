import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import { getAllSnapPhotos } from "@/db";
import { sarryAlert } from "@/dialog";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import {
  averageLook,
  currentTuning,
  DEFAULT_TUNING,
  embedPhoto,
  loadSnapModel,
  loadSnapTuning,
  MIN_NOTHING_PHOTOS,
  productScore,
  saveSnapTuning,
  similarity,
  SnapTrustReport,
  snapTrustReport,
  SnapTuning,
  snapNeedsDevBuild,
} from "@/snap";
import { fonts } from "@/theme";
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

// One hidden photo in the accuracy test: the score its own product got,
// and the best score of any OTHER product (the closest wrong one)
type TestedPhoto = {
  right: number;
  wrong: number;
};

// The accuracy test's result, for one way of scoring
type Accuracy = {
  tested: number; // photos that could be tested (their product has 2+ photos)
  right: number; // ... where the right product came out first
  mistakes: string[]; // e.g. "Egg photo 2 → Bread (0.31)"
  photos: TestedPhoto[]; // every tested photo's two scores (for Calibrate)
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
  // Best photo only, and mixed with each product's average look
  const [accuracy, setAccuracy] = useState<Accuracy | null>(null);
  const [mixedAccuracy, setMixedAccuracy] = useState<Accuracy | null>(null);
  // The numbers Snap uses now, and the ones Calibrate worked out
  const [tuningNow, setTuningNow] = useState<SnapTuning>(currentTuning());
  const [suggested, setSuggested] = useState<SnapTuning | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  // The photo trust check (doubtful / broken photos) and the "Not an item"
  // margin Calibrate worked out (null = not enough "Not an item" photos)
  const [trust, setTrust] = useState<SnapTrustReport | null>(null);
  const [nothingCheck, setNothingCheck] = useState<NothingCheck | null>(null);

  // Read every Snap photo with the model, then compare them all
  async function runTest() {
    setBusy(true);
    setGuesses([]);
    try {
      // Date.now() before and after = how many milliseconds it took
      const loadStart = Date.now();
      await loadSnapModel();
      await loadSnapTuning(db);
      setTuningNow(currentTuning());
      const loadMs = Date.now() - loadStart;

      // The trust check: learned photos that look more like another item
      // or like "Not an item" are left out of matching, so Calibrate leaves
      // them out too (it should tune on the photos Snap really uses)
      const report = await snapTrustReport(db);
      setTrust(report);
      const leftOut = new Set<number>();
      for (const check of report.photos) {
        if (check.learned && check.doubt !== "none") {
          leftOut.add(check.photoId);
        }
      }

      const allPhotos = await getAllSnapPhotos(db);
      const photos = allPhotos.filter((photo) => !leftOut.has(photo.id));
      const list: Embedded[] = [];
      const readStart = Date.now();
      for (const photo of photos) {
        const embedding = await embedPhoto(photoUri(photo.file));
        list.push({ productId: photo.productId, productName: photo.productName, embedding: embedding });
      }
      const perPhotoMs = photos.length > 0 ? Math.round((Date.now() - readStart) / photos.length) : 0;

      setEmbedded(list);
      setResults(compareAll(list));
      const plain = testAccuracy(list, false);
      const mixed = testAccuracy(list, true);
      setAccuracy(plain);
      setMixedAccuracy(mixed);
      // Calibrate with whichever way of scoring got more right
      const better = mixed.right > plain.right ? mixed : plain;
      const useMixed = mixed.right > plain.right;
      const check = checkNothing(list, report.nothing, useMixed);
      setNothingCheck(check);
      setSuggested(better.tested >= 4 ? calibrate(better.photos, useMixed, currentTuning(), check) : null);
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
          {mixedAccuracy !== null ? (
            <Text style={styles.small}>
              {t("snapTest.mixed", {
                right: mixedAccuracy.right,
                tested: mixedAccuracy.tested,
                percent: Math.round((mixedAccuracy.right / mixedAccuracy.tested) * 100),
              })}
            </Text>
          ) : null}
          {accuracy.mistakes.map((mistake) => (
            <Text key={mistake} style={[styles.small, { color: colors.red }]}>
              {mistake}
            </Text>
          ))}
        </Card>
      ) : null}

      {/* Photo trust: which photos Snap doubts, and the "Not an item" margin */}
      {trust !== null ? (
        <Card style={styles.card}>
          <Text style={styles.title}>{t("snapTest.trustTitle")}</Text>
          <Text style={styles.small}>
            {t("snapTest.trustCounts", {
              learned: trust.learnedLeftOut,
              own: trust.ownToCheck,
              broken: trust.broken,
            })}
          </Text>
          <Text style={styles.small}>
            {nothingCheck !== null
              ? t("snapTest.nothingCheck", {
                  closest: nothingCheck.closestNothingLead.toFixed(2),
                  lead: nothingCheck.suggested.toFixed(2),
                  blocked: nothingCheck.blocked,
                  tested: nothingCheck.tested,
                })
              : t("snapTest.nothingNeedMore", { count: MIN_NOTHING_PHOTOS })}
          </Text>
        </Card>
      ) : null}

      {/* Calibrate: the cut-off numbers worked out from these photos */}
      {accuracy !== null ? (
        <Card style={styles.card}>
          <Text style={styles.title}>{t("snapTest.calibrateTitle")}</Text>
          <Text style={styles.small}>{t("snapTest.tuningNow", tuningWords(tuningNow))}</Text>
          {suggested !== null ? (
            <>
              <Text style={styles.timing}>{t("snapTest.tuningSuggested", tuningWords(suggested))}</Text>
              <Text style={styles.small}>{t("snapTest.calibrateHint")}</Text>
              <Button
                title={t("snapTest.useThese")}
                mIcon="tune"
                color="green"
                onPress={async () => {
                  await saveSnapTuning(db, suggested);
                  setTuningNow(currentTuning());
                }}
              />
            </>
          ) : (
            <Text style={styles.small}>{t("snapTest.calibrateNeedMore")}</Text>
          )}
          <Button
            title={t("snapTest.backToDefaults")}
            color="grey"
            outline
            size="small"
            onPress={async () => {
              await saveSnapTuning(db, null);
              setTuningNow(currentTuning());
            }}
          />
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
          <Button title={t("snapTest.try")} cartoon="camera" color="green" disabled={busy} onPress={trySnap} />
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
// its product as number 1, scored like Snap does (best photo, or mixed with
// each product's average look). Repeat for every photo. Only photos whose
// product has another photo can be tested.
function testAccuracy(list: Embedded[], mixAverage: boolean): Accuracy {
  let tested = 0;
  let right = 0;
  const mistakes: string[] = [];
  const photos: TestedPhoto[] = [];
  // How many photos each product has, and a counter for "photo 2" labels
  const photoCount: Record<number, number> = {};
  const names: Record<number, string> = {};
  for (const item of list) {
    photoCount[item.productId] = (photoCount[item.productId] ?? 0) + 1;
    names[item.productId] = item.productName;
  }
  const seen: Record<number, number> = {};

  for (let i = 0; i < list.length; i++) {
    const hidden = list[i];
    seen[hidden.productId] = (seen[hidden.productId] ?? 0) + 1;
    if (photoCount[hidden.productId] < 2) {
      continue; // nothing left to compare it with
    }
    // Every product's photos, without the hidden one
    const byProduct: Record<number, Float32Array[]> = {};
    for (let j = 0; j < list.length; j++) {
      if (j === i) {
        continue;
      }
      if (byProduct[list[j].productId] === undefined) {
        byProduct[list[j].productId] = [];
      }
      byProduct[list[j].productId].push(list[j].embedding);
    }
    // Its own product's score, and the best wrong product's
    let ownScore = -1;
    let wrongScore = -1;
    let wrongId = -1;
    for (const id of Object.keys(byProduct)) {
      const own = byProduct[Number(id)];
      const average = mixAverage ? averageLook(own) : null;
      const score = productScore(hidden.embedding, own, average);
      if (Number(id) === hidden.productId) {
        ownScore = score;
      } else if (score > wrongScore) {
        wrongScore = score;
        wrongId = Number(id);
      }
    }
    tested = tested + 1;
    photos.push({ right: ownScore, wrong: wrongScore });
    if (ownScore > wrongScore) {
      right = right + 1;
    } else {
      mistakes.push(
        `${hidden.productName} photo ${seen[hidden.productId]} → ${names[wrongId]} (${wrongScore.toFixed(2)})`
      );
    }
  }
  return { tested: tested, right: right, mistakes: mistakes, photos: photos };
}

// Work out Snap's cut-off numbers from the tested photos.
// - sure: try every line from 0.15 to 0.80. Above the line, a photo whose
//   right product won counts +1, one whose WRONG product won counts −3 (a
//   wrong sale is worse than asking). The line with the best total wins.
// - autoLead: bigger than the biggest lead a wrong product ever had, so a
//   "clear winner" was never wrong in these photos.
// - autoScore: a bit above the sure line.
// - nothingLead: from checkNothing (below) when there are enough "Not an
//   item" photos, else kept as it is (`now`).
// - tapLead, knownLead: NOT worked out here, kept as they are (`now`). The
//   Sarry Dev readout under the camera is the place to tune them.
function calibrate(photos: TestedPhoto[], mixAverage: boolean, now: SnapTuning, nothing: NothingCheck | null): SnapTuning {
  let bestLine = DEFAULT_TUNING.sure;
  let bestTotal = -Infinity;
  for (let line = 0.15; line <= 0.8; line = line + 0.01) {
    let total = 0;
    for (const photo of photos) {
      const top = Math.max(photo.right, photo.wrong);
      if (top >= line) {
        total = total + (photo.right > photo.wrong ? 1 : -3);
      }
    }
    if (total > bestTotal) {
      bestTotal = total;
      bestLine = line;
    }
  }
  let worstWrongLead = 0;
  for (const photo of photos) {
    if (photo.wrong > photo.right) {
      worstWrongLead = Math.max(worstWrongLead, photo.wrong - photo.right);
    }
  }
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const sure = round2(Math.max(0.2, bestLine));
  return {
    sure: sure,
    autoScore: round2(Math.min(0.8, sure + 0.1)),
    autoLead: round2(Math.min(0.3, Math.max(0.08, worstWrongLead + 0.03))),
    mixAverage: mixAverage,
    nothingLead: nothing !== null ? nothing.suggested : now.nothingLead,
    tapLead: now.tapLead,
    knownLead: now.knownLead,
  };
}

// What checkNothing found out about the "Not an item" margin
type NothingCheck = {
  closestNothingLead: number; // how far ahead of "Not an item" a product got on a nothing view (the worst one)
  suggested: number; // the margin to use: a bit more than that
  blocked: number; // real item photos this margin would wrongly call "Not an item"
  tested: number; // real item photos checked
};

// The "Not an item" margin, worked out from the store's own photos:
// - Each "Not an item" photo (the empty counter, a hand, a face) is hidden
//   in turn and scored like a snap: its best product, and the OTHER "Not an
//   item" photos. If a product came out ahead, the margin must be bigger
//   than that lead, or that view could be sold. The worst one decides.
// - The suggested margin = that worst lead + 0.02 (a little safety), kept
//   between 0.02 and 0.15 (first guesses, 2026-11-11).
// - Then every real item photo is checked: how many would now be called
//   "Not an item"? The screen shows it, so a too-big margin is seen.
// Needs at least MIN_NOTHING_PHOTOS photos (hiding one must leave one).
function checkNothing(list: Embedded[], nothing: Float32Array[], mixAverage: boolean): NothingCheck | null {
  if (nothing.length < MIN_NOTHING_PHOTOS || list.length === 0) {
    return null;
  }
  // Every product's photos (and average look), like Snap scores them
  const byProduct: Record<number, Float32Array[]> = {};
  for (const item of list) {
    if (byProduct[item.productId] === undefined) {
      byProduct[item.productId] = [];
    }
    byProduct[item.productId].push(item.embedding);
  }
  const averages: Record<number, Float32Array | null> = {};
  for (const id of Object.keys(byProduct)) {
    averages[Number(id)] = mixAverage ? averageLook(byProduct[Number(id)]) : null;
  }
  function bestProductScore(view: Float32Array): number {
    let best = -1;
    for (const id of Object.keys(byProduct)) {
      best = Math.max(best, productScore(view, byProduct[Number(id)], averages[Number(id)]));
    }
    return best;
  }

  // 1. Hide each "Not an item" photo: how far ahead did a product get?
  let closestNothingLead = 0;
  for (let i = 0; i < nothing.length; i++) {
    const others = nothing.filter((_, j) => j !== i);
    const nothingScore = productScore(nothing[i], others, null);
    const lead = bestProductScore(nothing[i]) - nothingScore;
    closestNothingLead = Math.max(closestNothingLead, lead);
  }
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const suggested = round2(Math.min(0.15, Math.max(0.02, closestNothingLead + 0.02)));

  // 2. Real item photos: how many would that margin wrongly block?
  // (each photo is scored against its own product's OTHER photos)
  let blocked = 0;
  let tested = 0;
  for (let i = 0; i < list.length; i++) {
    const own = list.filter((item, j) => j !== i && item.productId === list[i].productId).map((item) => item.embedding);
    if (own.length === 0) {
      continue; // its product's only photo: nothing to compare with
    }
    tested = tested + 1;
    const ownScore = productScore(list[i].embedding, own, mixAverage ? averageLook(own) : null);
    const nothingScore = productScore(list[i].embedding, nothing, null);
    if (ownScore < nothingScore + suggested) {
      blocked = blocked + 1;
    }
  }
  return { closestNothingLead: round2(closestNothingLead), suggested: suggested, blocked: blocked, tested: tested };
}

// The numbers as words for the screen
function tuningWords(tuning: SnapTuning) {
  return {
    sure: tuning.sure.toFixed(2),
    score: tuning.autoScore.toFixed(2),
    lead: tuning.autoLead.toFixed(2),
    way: tuning.mixAverage ? "mixed" : "best photo",
    nothing: tuning.nothingLead.toFixed(2),
    tap: tuning.tapLead.toFixed(2),
    known: tuning.knownLead.toFixed(2),
  };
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
      fontFamily: fonts.label,
      color: colors.text,
    },
    card: {
      gap: 6,
    },
    big: {
      fontSize: font(22),
      fontFamily: fonts.title,
      color: colors.green,
    },
    title: {
      fontSize: font(16),
      fontFamily: fonts.label,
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
      fontFamily: fonts.label,
      color: colors.text,
    },
    guess: {
      fontSize: font(15),
      color: colors.text,
      marginTop: 4,
    },
  });
}
