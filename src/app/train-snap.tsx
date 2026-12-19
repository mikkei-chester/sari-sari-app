import { useSQLiteContext } from "expo-sqlite";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import Input from "@/components/Input";
import Mascot, { MascotPose } from "@/components/Mascot";
import ProgressBar from "@/components/ProgressBar";
import SideDots from "@/components/SideDots";
import SnapShelf from "@/components/SnapShelf";
import { addSnapDot, getAllProducts, getSnapDots, getSnapPhotoCounts, Product } from "@/db";
import { sarryAlert } from "@/dialog";
import { saleDone, scanOk } from "@/feedback";
import { isStoreCode } from "@/labels";
import { LiveScanner } from "@/liveCamera";
import { popIn } from "@/motion";
import { closeOutline, findOutline, openOutline } from "@/outline";
import {
  bytesToEmbedding,
  CameraLook,
  CaptureStatus,
  DARK_LIGHT,
  embeddingToBytes,
  findTopForLook,
  frameLight,
  LiveFrame,
  SHARP_MIN,
  similarity,
  SnapPhotoGuide,
  snapPreviewUri,
  SnapResult,
  teachSnap,
} from "@/snap";
import { cardShadow, fonts, radius } from "@/theme";
import { DOTS_FULL, isNewSide, pickRound } from "@/trainSnap";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One item in the game
type GameItem = {
  id: number;
  product: Product;
  photos: number; // Snap photos it has
  proven: Float32Array[]; // the sides Snap got right (their numbers)
  dots: number; // how many sides that is
};

// What happened with the side just shown:
//   right  → a new side proven, the item got a dot
//   same   → right, but this side was already proven
//   unsure → the right item, but Snap wasn't sure: worth teaching
//   wrong  → another item, or no item at all (said = null)
//   taught → you taught it this side
type Answer = {
  kind: "right" | "same" | "unsure" | "wrong" | "taught";
  said: string | null; // the other item Snap named (only for "wrong")
};

// What the camera waits for: a new item, another side of this one, or the
// same side once more (the picture was bad)
type WaitFor = "item" | "otherSide" | "retry";

type Screen = "home" | "camera" | "end";

// The answer is drawn first; the outline's work starts this much later (ms)
const OUTLINE_WAIT_MS = 100;

// The shelf gets a search box when it has more items than this (3 full rows)
const SEARCH_FROM = 9;

// "Train Snap" (/train-snap, from Snap settings): a short game. Sarry asks for
// an item, you show any side of it, Snap guesses. Right on a new side = a dot
// and a green frame around it; wrong = one tap teaches it that side.
//
// Rules that keep the dots honest:
//   - Snap guesses BEFORE it gets the picture to learn from
//   - the same side never counts twice
//   - dots never let Snap sell by itself (that's snap_trust, earned at the counter)
export default function TrainSnapScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // "Train this item" on a product's page gives its id: start with that one
  const params = useLocalSearchParams<{ item?: string }>();
  const onlyItem = params.item !== undefined ? Number(params.item) : null;
  const startedRef = useRef(false); // started with it already (only once)
  const insets = useSafeAreaInsets(); // Start stays above the phone's own buttons

  const [items, setItems] = useState<GameItem[] | null>(null); // null = still loading
  const [screen, setScreen] = useState<Screen>("home");
  const [round, setRound] = useState<number[]>([]); // the ids of this round's items
  const [index, setIndex] = useState(0); // which one is being shown
  const [status, setStatus] = useState<CaptureStatus | "dark">("empty");
  const [answer, setAnswer] = useState<Answer | null>(null); // null = waiting for the item
  const [seenUri, setSeenUri] = useState<string | null>(null); // the picture Snap looked at
  const [outline, setOutline] = useState<string | null>(null); // the line around the item in it
  const [provenCount, setProvenCount] = useState(0); // this round
  const [wrongCount, setWrongCount] = useState(0);
  const [taughtCount, setTaughtCount] = useState(0);
  const [shownCount, setShownCount] = useState(0); // items shown to the camera (0 = all skipped)
  const [search, setSearch] = useState(""); // the shelf's search box
  // The box itself updates at once; the shelf follows when there's time
  const deferredSearch = useDeferredValue(search);

  // Leaving the game gives the outline model's memory back
  useEffect(() => closeOutline, []);

  const guideRef = useRef(new SnapPhotoGuide());
  // true while one frame is being handled, so two can't overlap
  const workingRef = useRef(false);
  // The last guess and its view: to teach it, and to ask for another side
  const lastRef = useRef<{ result: SnapResult; look: CameraLook } | null>(null);

  // The sides taught in this round (their numbers)
  const taughtRef = useRef<Float32Array[]>([]);

  // Read the items each time this screen is shown: after holding an item and
  // adding photos on its page, the shelf must be right again
  useFocusEffect(
    useCallback(() => {
      async function load() {
        try {
          const [products, counts, saved] = await Promise.all([
            getAllProducts(db),
            getSnapPhotoCounts(db),
            getSnapDots(db),
          ]);
          const list: GameItem[] = [];
          for (const product of products) {
            const photos = counts[product.id] ?? 0;
            // Items with a factory barcode don't need Snap, unless they already have photos
            const noFactoryCode = product.barcode === null || product.barcode === "" || isStoreCode(product.barcode);
            if (!noFactoryCode && photos === 0 && product.id !== onlyItem) {
              continue;
            }
            const proven: Float32Array[] = [];
            for (const dot of saved) {
              const view = dot.productId === product.id ? bytesToEmbedding(dot.embedding) : null;
              if (view !== null) {
                proven.push(view);
              }
            }
            list.push({ id: product.id, product: product, photos: photos, proven: proven, dots: proven.length });
          }
          setItems(list);
          if (onlyItem !== null && !startedRef.current && list.some((item) => item.id === onlyItem)) {
            startedRef.current = true;
            startRound([onlyItem]);
          }
        } catch (error) {
          sarryAlert(t("trainSnap.couldntLoad"), String(error));
          setItems([]);
        }
      }
      load();
    }, [])
  );

  // Back during a round, or on its last screen, goes to the shelf first.
  // (Opened with "Train this item": Back goes to that item, as before.)
  // usePreventRemove(condition, callback) stops the screen from closing while
  // the condition is true and runs the callback instead.
  usePreventRemove(screen !== "home" && onlyItem === null, () => {
    guideRef.current = new SnapPhotoGuide(); // a picture still being checked is dropped
    setScreen("home");
  });

  const all = items ?? [];
  const trained = all.filter((item) => item.dots >= DOTS_FULL).length;
  const current = all.find((item) => item.id === round[index]);

  // Change one item in the list (a NEW list, so React draws it again)
  function updateItem(id: number, change: (item: GameItem) => GameItem) {
    setItems((before) => (before === null ? null : before.map((item) => (item.id === id ? change(item) : item))));
  }

  function waitFor(what: WaitFor) {
    // A new item has to come into the box first. For the same item it's
    // already there, so the guide doesn't wait for that.
    const guide = new SnapPhotoGuide(what === "item");
    if (what === "otherSide" && lastRef.current !== null) {
      guide.remember(lastRef.current.look); // not the same side again
    }
    guideRef.current = guide;
    lastRef.current = null;
    setAnswer(null);
    setSeenUri(null);
    setOutline(null);
    setStatus(what === "otherSide" ? "same" : "empty");
  }

  // "Try again": that picture was bad, so it doesn't count as Snap's mistake
  function tryAgain() {
    setShownCount((count) => count - 1);
    if (answer !== null && answer.kind === "wrong") {
      setWrongCount((count) => count - 1);
    }
    waitFor("retry");
  }

  function startRound(ids: number[]) {
    setRound(ids);
    setIndex(0);
    setProvenCount(0);
    setWrongCount(0);
    setTaughtCount(0);
    setShownCount(0);
    taughtRef.current = [];
    waitFor("item");
    setScreen("camera");
    openOutline(); // ready before the first answer
  }

  function nextItem() {
    if (index + 1 < round.length) {
      setIndex(index + 1);
      waitFor("item");
    } else {
      if (shownCount > 0) {
        saleDone(); // nothing to celebrate when every item was skipped
      }
      setScreen("end");
    }
  }

  // Snap's guess for the item Sarry asked for
  async function judge(item: GameItem, result: SnapResult, look: CameraLook): Promise<Answer> {
    if (result.nothing || result.choices.length === 0) {
      return { kind: "wrong", said: null }; // it saw no item
    }
    const top = result.choices[0].product;
    if (top.id !== item.id) {
      return { kind: "wrong", said: top.name };
    }
    if (!result.sure) {
      return { kind: "unsure", said: null };
    }
    const view = look.main.embedding;
    // A side taught in this round doesn't count yet either: Snap has just
    // seen that very picture, so it proves nothing
    const known = [...item.proven, ...taughtRef.current];
    if (item.dots >= DOTS_FULL || !isNewSide(view, known, similarity)) {
      return { kind: "same", said: null };
    }
    await addSnapDot(db, item.id, embeddingToBytes(view));
    updateItem(item.id, (before) => ({ ...before, proven: [...before.proven, view], dots: before.dots + 1 }));
    return { kind: "right", said: null };
  }

  async function handleFrame(frame: LiveFrame) {
    if (screen !== "camera" || answer !== null || current === undefined || workingRef.current) {
      return;
    }
    workingRef.current = true;
    const guide = guideRef.current;
    try {
      const checked = await guide.check(frame);
      const light = frameLight(checked.look);
      const dark = light !== null && light.light < DARK_LIGHT;
      const blurry = checked.look.main.sharpness < SHARP_MIN; // "Take it now" skips this check in the guide
      if (guide !== guideRef.current) {
        // Skipped or changed meanwhile: this frame belongs to the item before
      } else if (checked.status !== "take" || blurry || (dark && !frame.manual)) {
        setStatus(dark ? "dark" : blurry ? "blurry" : checked.status);
      } else {
        const result = await findTopForLook(db, checked.look);
        if (guide === guideRef.current) {
          const judged = await judge(current, result, checked.look);
          lastRef.current = { result: result, look: checked.look };
          setSeenUri(snapPreviewUri(result));
          if (judged.kind === "right") {
            setProvenCount((count) => count + 1);
          } else if (judged.kind === "wrong") {
            setWrongCount((count) => count + 1);
          }
          setShownCount((count) => count + 1);
          scanOk();
          setAnswer(judged);
          if (judged.kind === "right" || judged.kind === "same") {
            drawOutline(result, guide); // no await: the answer doesn't wait for it
          }
        }
      }
    } catch (error) {
      sarryAlert(t("trainSnap.couldntGuess"), String(error));
    }
    workingRef.current = false;
  }

  // Find the item's shape and draw the green line around it. Takes a moment,
  // so check that the same picture is still shown when it's done.
  async function drawOutline(result: SnapResult, guide: SnapPhotoGuide) {
    if (result.snap.pixels === undefined) {
      return;
    }
    // Let the answer show on the screen first (setTimeout as a Promise:
    // `await` continues once the time is over)
    await new Promise((resolve) => setTimeout(resolve, OUTLINE_WAIT_MS));
    if (guide !== guideRef.current) {
      return; // already at the next item: don't do the work for nothing
    }
    const path = await findOutline(result.snap.pixels);
    if (guide === guideRef.current) {
      setOutline(path);
    }
  }

  // "Teach Snap": save the picture as one of this item's Snap photos
  async function teach() {
    const last = lastRef.current;
    if (last === null || current === undefined || workingRef.current) {
      return; // a double tap saves one photo
    }
    workingRef.current = true;
    const photoId = await teachSnap(db, current.id, last.result);
    workingRef.current = false;
    if (photoId === null) {
      sarryAlert(t("trainSnap.couldntTeach"), t("trainSnap.couldntTeachHint", { name: current.product.name }));
      return;
    }
    updateItem(current.id, (before) => ({ ...before, photos: before.photos + 1 }));
    setTaughtCount((count) => count + 1);
    taughtRef.current.push(last.look.main.embedding);
    setAnswer({ kind: "taught", said: null });
  }

  // The line under the camera while it waits
  function statusText(): string {
    if (status === "dark") {
      return t("snapGuide.dark");
    }
    if (status === "blurry") {
      return t("snapCapture.blurry");
    }
    if (status === "same") {
      return t("trainSnap.turnIt");
    }
    if (status === "hold" || status === "take") {
      return t("snapCapture.hold");
    }
    return t("snapGuide.waitItem");
  }

  // The tag on the picture: what SNAP thinks it is. A "?" when it isn't sure
  // or was wrong. Only a right answer gets the green frame.
  function tagText(shown: Answer, item: GameItem): string {
    if (shown.kind === "wrong") {
      return shown.said === null ? t("trainSnap.tagNothing") : shown.said + "?";
    }
    return shown.kind === "unsure" ? item.product.name + "?" : item.product.name;
  }

  // The card after a guess: its words and which Sarry
  function answerWords(shown: Answer, item: GameItem): { title: string; text: string; pose: MascotPose } {
    const name = item.product.name;
    if (shown.kind === "right") {
      const full = item.dots >= DOTS_FULL;
      return {
        title: t("trainSnap.right", { name: name }),
        text: full ? t("trainSnap.rightFull") : t("trainSnap.rightMore", { count: DOTS_FULL - item.dots }),
        pose: full ? "celebrate" : "happy",
      };
    }
    if (shown.kind === "same") {
      return {
        title: t("trainSnap.right", { name: name }),
        text: item.dots >= DOTS_FULL ? t("trainSnap.alreadyFull") : t("trainSnap.sameSide"),
        pose: "happy",
      };
    }
    if (shown.kind === "unsure") {
      return { title: t("trainSnap.unsure", { name: name }), text: t("trainSnap.teachAsk", { name: name }), pose: "thinking" };
    }
    if (shown.kind === "taught") {
      return { title: t("trainSnap.taught"), text: t("trainSnap.taughtHint", { name: name }), pose: "happy" };
    }
    return {
      title: shown.said === null ? t("trainSnap.wrongNothing") : t("trainSnap.wrong", { name: shown.said }),
      text: t("trainSnap.teachAsk", { name: name }),
      pose: "investigating",
    };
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

  if (items === null) {
    return null; // loading takes a moment; the title bar is already there
  }

  // ─── Nothing to train ───
  if (items.length === 0) {
    return (
      <View style={styles.page}>
        <EmptyState icon="cube-outline" title={t("trainSnap.noItems")} message={t("trainSnap.noItemsHint")} mascot="thinking" />
      </View>
    );
  }

  // How many items are trained: on the first and the last screen
  const progress = (
    <Card>
      <Text style={styles.bigNumber}>{t("trainSnap.trained", { count: trained, total: items.length })}</Text>
      <ProgressBar value={trained / items.length} color={colors.green} track={colors.greenBg} height={10} />
    </Card>
  );

  // ─── Start: the shelf, and Start at the bottom ───
  if (screen === "home") {
    const wanted = deferredSearch.trim().toLowerCase();
    const found = wanted === "" ? items : items.filter((item) => item.product.name.toLowerCase().includes(wanted));
    return (
      <View style={styles.homePage}>
        <SnapShelf
          items={found}
          emptyText={t("trainSnap.noMatch", { search: deferredSearch.trim() })}
          header={
            <View style={styles.homeTop}>
              {progress}
              <Text style={styles.shelfHint}>{t("trainSnap.shelfHint")}</Text>
              {items.length > SEARCH_FROM ? (
                <Input
                  placeholder={t("trainSnap.search")}
                  accessibilityLabel={t("trainSnap.search")}
                  value={search}
                  onChangeText={setSearch}
                  returnKeyType="search"
                  containerStyle={styles.search}
                />
              ) : null}
            </View>
          }
          onTrain={(id) => startRound([id])}
          onOpen={(id) => router.push({ pathname: "/product/[id]", params: { id: id } })}
        />
        <View style={[styles.startBox, { paddingBottom: 12 + insets.bottom }]}>
          <View style={styles.startRow}>
            <Mascot pose="hello" size={72} />
            <View style={styles.flex1}>
              <Text style={styles.title}>{t("trainSnap.helpSnap")}</Text>
              <Text style={styles.body}>{t("trainSnap.how")}</Text>
            </View>
          </View>
          <Button
            title={t("trainSnap.start")}
            color="green"
            size="big"
            style={styles.startButton}
            onPress={() => startRound(pickRound(items).map((item) => item.id))}
          />
        </View>
      </View>
    );
  }

  // ─── The end of a round ───
  if (screen === "end") {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.center}>
          <Mascot pose={shownCount > 0 ? "celebrate" : "hello"} size={140} />
          <Text style={styles.title}>{shownCount > 0 ? t("trainSnap.done") : t("trainSnap.nothingShown")}</Text>
        </View>
        <Card>
          {shownCount > 0 ? (
            <>
              <Text style={styles.body}>{t("trainSnap.provenCount", { count: provenCount })}</Text>
              <Text style={styles.body}>{t("trainSnap.wrongCount", { count: wrongCount })}</Text>
              <Text style={styles.body}>{t("trainSnap.taughtCount", { count: taughtCount })}</Text>
            </>
          ) : (
            <Text style={styles.body}>{t("trainSnap.nothingShownHint")}</Text>
          )}
        </Card>
        <View style={styles.gap} />
        {progress}
        <View style={styles.buttonRow}>
          <Button title={t("trainSnap.close")} color="grey" outline style={styles.flex1} onPress={() => (onlyItem !== null ? router.back() : setScreen("home"))} />
          <Button
            title={t("trainSnap.again")}
            color="green"
            style={styles.flex1}
            onPress={() => startRound(pickRound(items).map((item) => item.id))}
          />
        </View>
      </ScrollView>
    );
  }

  // ─── The camera: show an item, then Snap's answer ───
  if (current === undefined) {
    return null; // can't happen: the round only has items from the list
  }
  const words = answer !== null ? answerWords(answer, current) : null;
  const canTeach = answer !== null && (answer.kind === "wrong" || answer.kind === "unsure");

  return (
    <View style={styles.cameraPage}>
      <View style={styles.topRow}>
        <Text style={styles.count}>{t("trainSnap.itemOf", { number: index + 1, total: round.length })}</Text>
        <SideDots dots={current.dots} />
      </View>
      <Text style={styles.instruction} numberOfLines={2}>
        {t("trainSnap.show", { name: current.product.name })}
      </Text>

      <View style={styles.camera}>
        {/* It keeps running under the answer, so the next item starts at once */}
        <LiveScanner
          onScanned={() => {}}
          onFrame={handleFrame}
          handsFree={true}
          paused={answer !== null}
          pillLabel={t("snapCapture.takeNow")}
          snapped={
            answer !== null && seenUri !== null
              ? { uri: seenUri, label: tagText(answer, current), known: answer.kind === "right" || answer.kind === "same", outline: outline }
              : null
          }
        />
      </View>

      {words === null ? (
        <>
          <Text style={[styles.status, status === "hold" || status === "take" ? null : styles.statusWaiting]}>
            {statusText()}
          </Text>
          <View style={styles.buttonRow}>
            <Button title={t("trainSnap.dontHave")} color="grey" outline style={styles.flex1} onPress={nextItem} />
          </View>
        </>
      ) : (
        <>
          <Animated.View entering={popIn} style={styles.answer}>
            <Card>
              <View style={styles.answerRow}>
                <View style={styles.flex1}>
                  <Text style={styles.title}>{words.title}</Text>
                  <Text style={styles.answerText}>{words.text}</Text>
                </View>
                <Mascot pose={words.pose} size={84} />
              </View>
            </Card>
          </Animated.View>
          <View style={styles.buttonRow}>
            {canTeach ? (
              <>
                <Button title={t("trainSnap.wrongPicture")} color="grey" outline style={styles.flex1} onPress={tryAgain} />
                <Button title={t("trainSnap.teach")} color="blue" style={styles.flex1} onPress={teach} />
              </>
            ) : (
              <>
                {current.dots < DOTS_FULL ? (
                  <Button title={t("trainSnap.otherSide")} color="blue" outline style={styles.flex1} onPress={() => waitFor("otherSide")} />
                ) : null}
                <Button title={t("trainSnap.next")} color="green" style={styles.flex1} onPress={nextItem} />
              </>
            )}
          </View>
        </>
      )}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    page: {
      padding: 16,
      paddingBottom: 40,
    },
    cameraPage: {
      flex: 1,
      padding: 16,
      backgroundColor: colors.background,
    },
    center: {
      alignItems: "center",
      marginVertical: 16,
    },
    gap: {
      height: 10,
    },
    bigNumber: {
      marginBottom: 10,
      fontSize: font(22),
      fontFamily: fonts.title,
      color: colors.green,
    },
    title: {
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.text,
    },
    body: {
      marginTop: 4,
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    homePage: {
      flex: 1,
      backgroundColor: colors.background,
    },
    homeTop: {
      marginBottom: 10,
    },
    shelfHint: {
      marginTop: 10,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    search: {
      marginTop: 10,
    },
    startBox: {
      padding: 16,
      paddingTop: 12,
      backgroundColor: colors.card,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
      ...cardShadow,
    },
    startRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    startButton: {
      marginTop: 10,
    },
    buttonRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 14,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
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
    answer: {
      marginTop: 12,
    },
    answerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    answerText: {
      marginTop: 4,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
  });
}
