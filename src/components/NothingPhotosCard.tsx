import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import Card from "@/components/Card";
import SarryIcon from "@/components/SarryIcon";
import { addNothingPhoto, deleteNothingPhoto, getNothingPhotos, NothingPhoto } from "@/db";
import { sarryAlert } from "@/dialog";
import { photoUri, takeProductPhoto } from "@/photos";
import { MIN_NOTHING_PHOTOS, saveNothingEmbedding, snapNeedsDevBuild } from "@/snap";
import { fonts, radius } from "@/theme";
import { showUndo } from "@/undo";
import { Theme, useStyles, useTheme } from "@/useTheme";

// At most this many "Not an item" photos (more = slower Snap, little gain)
const NOTHING_MAX = 8;

// "Not an item": photos of what Snap should IGNORE (the empty counter, a
// hand, a face). A view that looks more like these than like any product
// is never sold. Same look as SnapPhotosCard.
// onCount: told how many photos there are after each change (Settings
// uses it: Snap only sells by itself once there are MIN_NOTHING_PHOTOS)
export default function NothingPhotosCard(props: { style?: StyleProp<ViewStyle>; onCount?: (count: number) => void }) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [photos, setPhotos] = useState<NothingPhoto[]>([]);

  async function load() {
    try {
      const saved = await getNothingPhotos(db);
      setPhotos(saved);
      props.onCount?.(saved.length);
    } catch (error) {
      console.log("Couldn't load the Not an item photos:", error);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Open the camera; keep the picture as one more "Not an item" photo
  async function add() {
    try {
      const file = await takeProductPhoto();
      if (file === null) {
        return; // cancelled
      }
      const photoId = await addNothingPhoto(db, file);
      await load();
      // Read it with the Snap model now, in the background (no await)
      if (!snapNeedsDevBuild()) {
        saveNothingEmbedding(db, photoId, file).catch((error) => {
          console.log("Couldn't read the Not an item photo:", error);
        });
      }
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  // Tap a photo: remove it, with Undo
  async function remove(photo: NothingPhoto) {
    try {
      await deleteNothingPhoto(db, photo.id);
      await load();
      showUndo(t("snap.removed"), async () => {
        await addNothingPhoto(db, photo.file);
        await load();
      });
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
  }

  return (
    <Card style={props.style}>
      <Text style={styles.title}>{t("snapNothing.title", { count: photos.length, max: NOTHING_MAX })}</Text>
      <Text style={styles.small}>{t("snapNothing.hint", { min: MIN_NOTHING_PHOTOS })}</Text>
      <View style={styles.row}>
        {photos.map((photo) => (
          <Pressable
            key={photo.id}
            onPress={() => remove(photo)}
            accessibilityRole="button"
            accessibilityLabel={t("snap.remove")}
          >
            <Image source={{ uri: photoUri(photo.file) }} style={styles.thumb} />
          </Pressable>
        ))}
        {photos.length < NOTHING_MAX ? (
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
      {photos.length > 0 ? <Text style={styles.small}>{t("snap.tapToRemove")}</Text> : null}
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
    addText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginTop: 2,
    },
  });
}
