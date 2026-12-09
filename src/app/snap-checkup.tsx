import { useSQLiteContext } from "expo-sqlite";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import { getAllProducts, getNothingPhotos, getSnapPhotoCounts, SNAP_MIN } from "@/db";
import { localDateText } from "@/dates";
import { sarryAlert } from "@/dialog";
import { scanOk } from "@/feedback";
import { LiveScanner } from "@/liveCamera";
import {
  addCapturedNothingPhoto,
  BUSY_SPREAD,
  CaptureStatus,
  DARK_LIGHT,
  findTopForLook,
  frameLight,
  LiveFrame,
  loadCheckupScore,
  NOTHING_MAX,
  saveCapturedBox,
  saveCheckupScore,
  SnapCheckupScore,
  SnapPhotoGuide,
  SnapResult,
} from "@/snap";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { shortDate } from "@/utang";

// The steps of the check-up, in order. A union of words: `step` is always
// exactly ONE of these, and TypeScript stops a typo like "conter".
type Step = "tips" | "counter" | "hand" | "items" | "stranger" | "result";

// What Snap said for one item
type ItemResult =
  | { kind: "right" } // named it, and sure
  | { kind: "unsure" } // named it first, but not sure
  | { kind: "missed" } // said "No item seen"
  | { kind: "mixed"; otherName: string }; // named another item first

type ItemRow = { productId: number; name: string; result: ItemResult };

// Problems first in the result list
const ORDER = { mixed: 0, missed: 1, unsure: 2, right: 3 };

// The status line under the camera: the guide's statuses plus "dark"
type ViewStatus = CaptureStatus | "dark";

// Snap check-up, part 2 (Snap that calibrates itself, step 7): a guided
// minute in front of the camera. The empty counter and a hand are saved as
// "Not an item" photos; then each item is shown once and Snap guesses
// (nothing is sold, learned or changed); then something the store doesn't
// sell, to check Snap ignores it. The score is saved for next time.
export default function SnapCheckupScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [step, setStep] = useState<Step>("tips");
  const [loaded, setLoaded] = useState(false);
  // The items to check: every one with at least SNAP_MIN Snap photos
  const [items, setItems] = useState<{ id: number; name: string }[]>([]);
  const [index, setIndex] = useState(0); // which item is being shown
  const [rows, setRows] = useState<ItemRow[]>([]);
  // The stranger test: null = not done / skipped, else what Snap did
  const [stranger, setStranger] = useState<{ ignored: boolean; name: string } | null>(null);
  const [nothingCount, setNothingCount] = useState(0);
  const [lastScore, setLastScore] = useState<SnapCheckupScore | null>(null);
  const [status, setStatus] = useState<ViewStatus>("empty");
  const [busyView, setBusyView] = useState(false); // the empty counter has lots in view
  const [note, setNote] = useState(""); // what Snap said about the item before

  // A fresh guide for every camera step (see goTo)
  const guideRef = useRef(new SnapPhotoGuide(false));
  // true while one frame is being handled, so two can't overlap
  const workingRef = useRef(false);

  useEffect(() => {
    async function load() {
      try {
        const [products, counts, nothingPhotos, score] = await Promise.all([
          getAllProducts(db),
          getSnapPhotoCounts(db),
          getNothingPhotos(db),
          loadCheckupScore(db),
        ]);
        const ready = products.filter((product) => (counts[product.id] ?? 0) >= SNAP_MIN);
        setItems(ready.map((product) => ({ id: product.id, name: product.name })));
        setNothingCount(nothingPhotos.length);
        setLastScore(score);
      } catch (error) {
        console.log("Couldn't load the Snap check-up:", error);
      }
      setLoaded(true);
    }
    load();
  }, []);

  // Move to a step. Each camera step starts with a new guide:
  // the counter step takes the view as it is; the others wait for
  // something to come into the box first.
  function goTo(next: Step) {
    guideRef.current = new SnapPhotoGuide(next !== "counter");
    setStatus("empty");
    setBusyView(false);
    setStep(next);
  }

  // After the last item (or Finish now): the stranger test
  function afterItems() {
    goTo("stranger");
  }

  // Save the score and show it
  async function finish(strangerResult: { ignored: boolean; name: string } | null, finalRows: ItemRow[]) {
    const score: SnapCheckupScore = {
      date: localDateText(new Date()),
      right: finalRows.filter((row) => row.result.kind === "right").length,
      total: finalRows.length,
      ignored: strangerResult === null ? null : strangerResult.ignored,
    };
    try {
      await saveCheckupScore(db, score);
    } catch (error) {
      console.log("Couldn't save the Snap check-up score:", error);
    }
    setStranger(strangerResult);
    goTo("result");
  }

  // What Snap's guess means for the item being shown
  function judgeItem(result: SnapResult, productId: number): ItemResult {
    if (result.nothing || result.choices.length === 0) {
      return { kind: "missed" };
    }
    const top = result.choices[0];
    if (top.product.id !== productId) {
      return { kind: "mixed", otherName: top.product.name };
    }
    return result.sure ? { kind: "right" } : { kind: "unsure" };
  }

  async function handleFrame(frame: LiveFrame) {
    const onCamera = step === "counter" || step === "hand" || step === "items" || step === "stranger";
    if (!onCamera || workingRef.current) {
      return;
    }
    workingRef.current = true;
    try {
      const checked = await guideRef.current.check(frame);
      const numbers = frameLight(checked.look);
      const dark = numbers !== null && numbers.light < DARK_LIGHT;
      setBusyView(step === "counter" && numbers !== null && numbers.spread > BUSY_SPREAD);

      // Not ready yet: say why. Too dark wins (unless "Take it now" was tapped).
      if (checked.status !== "take" || (dark && !frame.manual)) {
        setStatus(dark ? "dark" : checked.status);
        workingRef.current = false;
        return;
      }

      if (step === "counter" || step === "hand") {
        // Save it as a "Not an item" photo (only while there's room)
        if (nothingCount < NOTHING_MAX) {
          await addCapturedNothingPhoto(db, saveCapturedBox(checked.look));
          setNothingCount(nothingCount + 1);
        }
        scanOk();
        if (step === "counter") {
          goTo("hand");
        } else if (items.length === 0) {
          afterItems(); // no items to check: straight to the stranger test
        } else {
          goTo("items");
        }
      } else if (step === "items") {
        const item = items[index];
        const result = await findTopForLook(db, checked.look);
        const row: ItemRow = { productId: item.id, name: item.name, result: judgeItem(result, item.id) };
        const nextRows = [...rows, row];
        setRows(nextRows);
        setNote(describeItem(row.result).text);
        scanOk();
        if (index + 1 < items.length) {
          setIndex(index + 1);
          goTo("items"); // a new guide: waits for the next item to come in
        } else {
          afterItems();
        }
      } else if (step === "stranger") {
        const result = await findTopForLook(db, checked.look);
        // Not sure (or "No item seen") = Snap would never sell it by itself
        const ignored = result.nothing || !result.sure || result.choices.length === 0;
        const name = result.choices.length > 0 ? result.choices[0].product.name : "";
        scanOk();
        await finish({ ignored: ignored, name: name }, rows);
      }
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
    workingRef.current = false;
  }

  // Skip the item being shown (it isn't counted)
  function skipItem() {
    if (index + 1 < items.length) {
      setIndex(index + 1);
      goTo("items");
    } else {
      afterItems();
    }
  }

  // "Check again" from the result: only the items and the stranger test
  // (the counter and hand photos are already saved)
  function checkAgain() {
    setRows([]);
    setIndex(0);
    setNote("");
    setStranger(null);
    if (items.length === 0) {
      goTo("stranger");
    } else {
      goTo("items");
    }
  }

  // The words and color for one item's result
  function describeItem(result: ItemResult): { text: string; color: string } {
    if (result.kind === "right") {
      return { text: t("snapGuide.right"), color: colors.green };
    }
    if (result.kind === "unsure") {
      return { text: t("snapGuide.unsure"), color: colors.orange };
    }
    if (result.kind === "missed") {
      return { text: t("snapGuide.missed"), color: colors.orange };
    }
    return { text: t("snapGuide.mixed", { name: result.otherName }), color: colors.red };
  }

  // The line under the camera
  function statusText(): string {
    if (status === "dark") {
      return t("snapGuide.dark");
    }
    if (status === "blurry") {
      return t("snapCapture.blurry");
    }
    if (status === "hold" || status === "take") {
      return t("snapCapture.hold");
    }
    // "empty" (and "same", which the check-up never uses): waiting for the view
    if (step === "counter") {
      return t("snapGuide.waitCounter");
    }
    if (step === "hand") {
      return t("snapGuide.waitHand");
    }
    if (step === "stranger") {
      return t("snapGuide.waitStranger");
    }
    return t("snapGuide.waitItem");
  }

  // ─── No live camera (Expo Go, an old Sarry Dev build) ───
  if (LiveScanner === null) {
    return (
      <View style={styles.page}>
        <Card>
          <Text style={styles.body}>{t("snapTest.needsDevBuild")}</Text>
        </Card>
      </View>
    );
  }

  // ─── Before: tips + Start ───
  if (step === "tips") {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Card>
          <Text style={styles.title}>{t("snapGuide.tipsTitle")}</Text>
          <Text style={styles.body}>{t("snapGuide.tipSpot")}</Text>
          <Text style={styles.body}>{t("snapGuide.tipLight")}</Text>
          <Text style={styles.body}>{t("snapGuide.tipCounter")}</Text>
          {loaded ? (
            <Text style={styles.muted}>
              {items.length === 0
                ? t("snapGuide.noItems", { min: SNAP_MIN })
                : t("snapGuide.itemCount", { count: items.length })}
            </Text>
          ) : null}
          {lastScore !== null ? (
            <Text style={styles.muted}>
              {t("snapGuide.lastTime", { date: shortDate(lastScore.date), right: lastScore.right, total: lastScore.total })}
            </Text>
          ) : null}
          <View style={styles.buttonRow}>
            <Button title={t("snapGuide.start")} color="green" onPress={() => goTo("counter")} />
          </View>
        </Card>
      </ScrollView>
    );
  }

  // ─── After: the score ───
  if (step === "result") {
    const right = rows.filter((row) => row.result.kind === "right").length;
    const sorted = [...rows].sort((a, b) => ORDER[a.result.kind] - ORDER[b.result.kind]);
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Card>
          <Text style={styles.score}>
            {rows.length === 0 ? t("snapGuide.noneChecked") : t("snapGuide.score", { right: right, total: rows.length })}
          </Text>
          {stranger === null ? null : (
            <Text style={[styles.body, { color: stranger.ignored ? colors.green : colors.red }]}>
              {stranger.ignored ? t("snapGuide.strangerIgnored") : t("snapGuide.strangerPicked", { name: stranger.name })}
            </Text>
          )}
          {lastScore !== null ? (
            <Text style={styles.muted}>
              {t("snapGuide.lastTime", { date: shortDate(lastScore.date), right: lastScore.right, total: lastScore.total })}
            </Text>
          ) : null}
          {sorted.map((row) => {
            const shown = describeItem(row.result);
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
                  <Text style={[styles.muted, { color: shown.color }]}>{shown.text}</Text>
                </View>
              </Pressable>
            );
          })}
          <View style={styles.buttonRow}>
            <Button title={t("snapGuide.again")} color="green" outline={true} onPress={checkAgain} />
            <Button title={t("snapCapture.finish")} color="green" onPress={() => router.back()} />
          </View>
        </Card>
      </ScrollView>
    );
  }

  // ─── The camera steps: counter, hand, items, stranger ───
  let stepNumber = 1;
  let instruction = t("snapGuide.showCounter");
  if (step === "hand") {
    stepNumber = 2;
    instruction = t("snapGuide.showHand");
  } else if (step === "items") {
    stepNumber = 3;
    instruction = t("snapGuide.showItem", { name: items[index]?.name ?? "" });
  } else if (step === "stranger") {
    stepNumber = 4;
    instruction = t("snapGuide.showStranger");
  }
  const going = status === "hold" || status === "take";

  return (
    <View style={styles.cameraPage}>
      <Text style={styles.count}>
        {step === "items"
          ? t("snapGuide.itemOf", { step: stepNumber, number: index + 1, total: items.length })
          : t("snapGuide.stepOf", { step: stepNumber })}
      </Text>
      <Text style={styles.instruction}>{instruction}</Text>

      <View style={styles.camera}>
        <LiveScanner
          onScanned={() => {}}
          onFrame={handleFrame}
          handsFree={true}
          paused={false}
          pillLabel={t("snapCapture.takeNow")}
        />
      </View>

      <Text style={[styles.status, going ? null : styles.statusWaiting]}>{statusText()}</Text>
      {busyView ? <Text style={styles.warning}>{t("snapGuide.busy")}</Text> : null}
      {step === "items" && note !== "" ? <Text style={styles.muted}>{t("snapGuide.before", { result: note })}</Text> : null}

      <View style={styles.buttonRow}>
        {step === "items" ? (
          <>
            <Button title={t("snapGuide.skip")} color="grey" outline={true} onPress={skipItem} />
            <Button title={t("snapGuide.finishNow")} color="grey" outline={true} onPress={afterItems} />
          </>
        ) : (
          <Button
            title={t("snapGuide.skip")}
            color="grey"
            outline={true}
            onPress={() => {
              if (step === "counter") {
                goTo("hand");
              } else if (step === "hand") {
                if (items.length === 0) {
                  afterItems();
                } else {
                  goTo("items");
                }
              } else {
                finish(null, rows);
              }
            }}
          />
        )}
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    page: {
      padding: 16,
      paddingBottom: 40,
    },
    cameraPage: {
      flex: 1,
      padding: 16,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: font(17),
      fontFamily: fonts.title,
      color: colors.text,
      marginBottom: 8,
    },
    body: {
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.text,
      marginBottom: 6,
    },
    muted: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 4,
    },
    score: {
      fontSize: font(22),
      fontFamily: fonts.title,
      color: colors.text,
      marginBottom: 6,
    },
    buttonRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 14,
    },
    count: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    instruction: {
      marginTop: 4,
      marginBottom: 12,
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
    },
    camera: {
      flex: 1,
      borderRadius: radius.large,
      overflow: "hidden",
    },
    status: {
      marginTop: 10,
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.green,
      textAlign: "center",
    },
    statusWaiting: {
      color: colors.textSoft,
    },
    warning: {
      marginTop: 4,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.orange,
      textAlign: "center",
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
