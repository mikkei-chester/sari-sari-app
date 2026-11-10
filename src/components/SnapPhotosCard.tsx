import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import SnapCapture from "@/components/SnapCapture";
import {
  addSnapPhoto,
  deleteSnapPhoto,
  getLearnedSnapPhotos,
  getProductById,
  getSnapPhotos,
  getSnapTrust,
  SNAP_MAX,
  SNAP_MIN,
  SnapPhoto,
} from "@/db";
import { sarryAlert } from "@/dialog";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { LiveScanner } from "@/liveCamera";
import {
  addCapturedPhoto,
  adviseSnapPhotos,
  CapturedPhoto,
  EARN_PICKS,
  forgetLearnedPhotos,
  PhotoAdvice,
  saveSnapEmbedding,
  snapNeedsDevBuild,
  MIN_NOTHING_PHOTOS,
} from "@/snap";
import { fonts, radius } from "@/theme";
import { showUndo } from "@/undo";
import { Theme, useStyles, useTheme } from "@/useTheme";

type SnapPhotosCardProps = {
  // A saved product: photos are saved right away (product screen, Edit)
  productId: number | null;
  // A NEW product (Add): it has no id yet, so the photos wait here (file
  // names) and the Add screen saves them together with the product
  pending?: string[];
  onPendingChange?: (files: string[]) => void;
  style?: StyleProp<ViewStyle>;
};

// "Photos for Snap (2 of 5)": the reference photos Snap recognizes an item
// by. Used on the product screen, in Edit Product and in Add Product.
export default function SnapPhotosCard(props: SnapPhotosCardProps) {
  // The photos Snap learned stay folded: they're long, and rarely needed
  const [learnedOpen, setLearnedOpen] = useState(false);
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const productId = props.productId;
  // A saved product's photos (from the database)
  const [saved, setSaved] = useState<SnapPhoto[]>([]);
  // The photos Snap kept after sales: shown too, so a bad one (a hand, a
  // face) can be seen and removed
  const [learned, setLearned] = useState<SnapPhoto[]>([]);
  const learnedCount = learned.length;
  // Right picks in a row (EARN_PICKS = Snap sells it by itself)
  const [rightPicks, setRightPicks] = useState(0);
  // The photo coach: are the photos good, or what to fix (null = nothing to say)
  const [advice, setAdvice] = useState<PhotoAdvice | null>(null);
  const [lookAlikeName, setLookAlikeName] = useState("");

  async function load() {
    if (productId === null) {
      return;
    }
    try {
      setSaved(await getSnapPhotos(db, productId));
      setLearned(await getLearnedSnapPhotos(db, productId));
      setRightPicks(await getSnapTrust(db, productId));
    } catch (error) {
      console.log("Couldn't load the Snap photos:", error);
    }
    checkPhotos(productId); // no await: the card shows first, the advice after
  }

  // The photo coach (src/snap.ts). Needs the Snap model, so not in Expo Go.
  async function checkPhotos(id: number) {
    if (snapNeedsDevBuild()) {
      return;
    }
    try {
      const next = await adviseSnapPhotos(db, id);
      if (next !== null && next.kind === "looksLike") {
        const other = await getProductById(db, next.productId);
        setLookAlikeName(other !== null ? other.name : "");
      }
      setAdvice(next);
    } catch (error) {
      console.log("Couldn't check the Snap photos:", error);
    }
  }

  // The coach's sentence (empty = nothing to say)
  let adviceText = "";
  if (advice !== null && advice.kind === "good" && saved.length >= SNAP_MIN) {
    adviceText = t("snap.coachGood");
  } else if (advice !== null && advice.kind === "looksLike") {
    adviceText = t("snap.coachLooksLike", { name: lookAlikeName });
  } else if (advice !== null && advice.kind === "likeNothing") {
    adviceText = t("snap.coachNothing");
  }
  const adviceGood = advice !== null && advice.kind === "good";

  useEffect(() => {
    load();
  }, [productId]);

  // What the card shows: { key, file } for both kinds
  const shown =
    productId !== null
      ? saved.map((photo) => ({ key: String(photo.id), file: photo.file }))
      : (props.pending ?? []).map((file) => ({ key: file, file: file }));

  // The guided camera (live camera builds only)
  const [captureOpen, setCaptureOpen] = useState(false);
  // The newest waiting list (Add): several photos can be taken before the
  // Add screen passes the new list back in
  const pendingRef = useRef<string[]>(props.pending ?? []);
  pendingRef.current = props.pending ?? [];

  // One guided photo was taken: keep it
  async function handleCaptured(photo: CapturedPhoto) {
    if (productId === null) {
      const next = [...pendingRef.current, photo.file];
      pendingRef.current = next;
      props.onPendingChange?.(next);
      return;
    }
    await addCapturedPhoto(db, productId, photo);
    await load();
  }

  // Add photos: the guided camera if this build has the live camera,
  // else the phone's own camera (one picture)
  async function add() {
    if (LiveScanner !== null) {
      setCaptureOpen(true);
      return;
    }
    try {
      const file = await takeProductPhoto();
      if (file === null) {
        return; // cancelled
      }
      if (productId === null) {
        props.onPendingChange?.([...(props.pending ?? []), file]);
        return;
      }
      const photoId = await addSnapPhoto(db, productId, file);
      await load();
      // Sarry Dev / real app: read the photo with the Snap model now, in the
      // background (no await). In Expo Go it's read the first time Snap runs.
      if (!snapNeedsDevBuild()) {
        saveSnapEmbedding(db, photoId, file).catch((error) => {
          console.log("Couldn't read the Snap photo:", error);
        });
      }
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  // Tap a photo: remove it (a saved one with Undo; a waiting one just goes)
  async function remove(key: string, file: string) {
    if (productId === null) {
      props.onPendingChange?.((props.pending ?? []).filter((name) => name !== file));
      deletePhotoFile(file);
      return;
    }
    try {
      await deleteSnapPhoto(db, Number(key));
      await load();
      showUndo(t("snap.removed"), async () => {
        await addSnapPhoto(db, productId, file);
        await load();
      });
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  // Tap a learned photo: remove it (with Undo, like my own photos)
  async function removeLearned(photo: SnapPhoto) {
    if (productId === null) {
      return;
    }
    try {
      await deleteSnapPhoto(db, photo.id);
      await load();
      showUndo(t("snap.removed"), async () => {
        await addSnapPhoto(db, productId, photo.file, true);
        await load();
      });
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  // "Forget learned photos": Snap may have learned from a wrong snap (a
  // hand, a face, another item). Ask first: the files are deleted for good.
  function askForget() {
    if (productId === null) {
      return;
    }
    sarryAlert(t("snap.forgetTitle"), t("snap.forgetMessage", { count: learnedCount }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("snap.forget"),
        style: "destructive",
        onPress: async () => {
          try {
            await forgetLearnedPhotos(db, productId);
            await load();
          } catch (error) {
            sarryAlert(t("snap.couldntSave"), String(error));
          }
        },
      },
    ]);
  }

  return (
    <Card style={props.style}>
      <SnapCapture
        visible={captureOpen}
        startCount={shown.length}
        onCaptured={handleCaptured}
        onClose={() => setCaptureOpen(false)}
      />
      {/* Counts toward the 3 Snap needs (what the camera stops at), not the
          5 it can hold, so "2 of 5" never looks unfinished after a full round */}
      <Text style={styles.title}>
        {shown.length < SNAP_MIN
          ? t("snap.titleFew", { count: shown.length, min: SNAP_MIN })
          : t("snap.titleReady", { count: shown.length, max: SNAP_MAX })}
      </Text>
      <Text style={styles.small}>
        {shown.length < SNAP_MIN ? t("snap.hintFew", { min: SNAP_MIN }) : t("snap.hintEnough")}
      </Text>
      <View style={styles.row}>
        {shown.map((photo) => (
          <Pressable
            key={photo.key}
            onPress={() => remove(photo.key, photo.file)}
            accessibilityRole="button"
            accessibilityLabel={t("snap.remove")}
          >
            <Image source={{ uri: photoUri(photo.file) }} style={styles.thumb} />
          </Pressable>
        ))}
        {shown.length < SNAP_MAX ? (
          <Pressable
            style={({ pressed }) => [styles.thumb, styles.addTile, pressed ? styles.pressed : null]}
            onPress={add}
            accessibilityRole="button"
            accessibilityLabel={t("snap.add")}
          >
            <SarryIcon name="camera" size={font(24)} />
            <Text style={styles.addText}>{t("snap.add")}</Text>
          </Pressable>
        ) : null}
      </View>
      {shown.length > 0 ? <Text style={styles.small}>{t("snap.tapToRemove")}</Text> : null}
      {/* The photo coach: good, or what to fix */}
      {productId !== null && adviceText !== "" ? (
        <View style={[styles.coach, adviceGood ? styles.coachGood : styles.coachFix]}>
          <Icon
            name={adviceGood ? "check-circle" : "lightbulb"}
            size={font(18)}
            color={adviceGood ? colors.green : colors.text}
          />
          <Text style={styles.coachText}>{adviceText}</Text>
        </View>
      ) : null}
      {productId !== null && shown.length > 0 ? (
        <Text style={styles.small}>
          {rightPicks >= EARN_PICKS ? t("snap.knows", { min: MIN_NOTHING_PHOTOS }) : t("snap.asks", { count: rightPicks, needed: EARN_PICKS })}
        </Text>
      ) : null}
      {learnedCount > 0 ? (
        <>
          <Pressable
            style={styles.learnedRow}
            onPress={() => setLearnedOpen(!learnedOpen)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ expanded: learnedOpen }}
          >
            <Text style={styles.small}>{t("snap.learned", { count: learnedCount })}</Text>
            <Text style={styles.learnedLink}>{learnedOpen ? t("snap.hideLearned") : t("snap.seeLearned")}</Text>
          </Pressable>
          {learnedOpen ? (
            <>
          <View style={styles.row}>
            {learned.map((photo) => (
              <Pressable
                key={photo.id}
                onPress={() => removeLearned(photo)}
                accessibilityRole="button"
                accessibilityLabel={t("snap.remove")}
              >
                <Image source={{ uri: photoUri(photo.file) }} style={styles.thumbSmall} />
              </Pressable>
            ))}
          </View>
          <Text style={styles.small}>{t("snap.learnedHint")}</Text>
          <Button
            title={t("snap.forget")}
            color="grey"
            outline
            size="small"
            onPress={askForget}
            style={styles.forget}
          />
            </>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    learnedRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    learnedLink: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    coach: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginTop: 10,
      padding: 10,
      borderRadius: radius.medium,
    },
    coachGood: {
      backgroundColor: colors.greenBg,
    },
    coachFix: {
      backgroundColor: colors.yellowBg,
    },
    coachText: {
      flex: 1,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.text,
    },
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
      marginTop: 4,
    },
    row: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 10,
    },
    thumb: {
      width: 72,
      height: 72,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    thumbSmall: {
      width: 52,
      height: 52,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
    },
    addTile: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
    },
    pressed: {
      opacity: 0.7,
    },
    forget: {
      alignSelf: "flex-start",
      marginTop: 8,
    },
    addText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginTop: 2,
    },
  });
}
