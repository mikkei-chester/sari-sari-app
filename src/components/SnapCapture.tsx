import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "@/components/Icon";
import Button from "@/components/Button";
import { SNAP_MAX, SNAP_MIN } from "@/db";
import { sarryAlert } from "@/dialog";
import { scanOk } from "@/feedback";
import { LiveScanner } from "@/liveCamera";
import { photoUri } from "@/photos";
import { CapturedPhoto, CaptureStatus, LiveFrame, saveCapturedBox, SnapPhotoGuide } from "@/snap";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { useQuickClose } from "@/useQuickClose";

type SnapCaptureProps = {
  visible: boolean;
  startCount: number; // Snap photos the item already has
  // A photo was taken and saved as a file: the card adds it to the item
  onCaptured: (photo: CapturedPhoto) => Promise<void>;
  onClose: () => void;
};

// What to show, photo by photo (1st, 2nd, 3rd, then again).
// `as const` keeps the exact key names, which t() checks against en.ts.
const STEPS = ["snapCapture.front", "snapCapture.side", "snapCapture.top"] as const;
// The line under the camera for each CaptureStatus
const STATUS_WORDS = {
  blurry: "snapCapture.blurry",
  empty: "snapCapture.empty",
  same: "snapCapture.same",
  hold: "snapCapture.hold",
  take: "snapCapture.take",
} as const;
// Stuck on "Put the item in the box" this long (ms) = the item was probably
// in the box from the start (the guide waits for the view to CHANGE), so the
// screen points at "Take it now"
const NUDGE_AFTER_MS = 3000;

// Guided Snap photos: a full-screen live camera with the box and one step
// at a time ("Show the front of the item"). The photo is taken by itself
// when the item is sharp and held still (SnapPhotoGuide in src/snap.ts);
// "Take it now" takes one at once. Only with the live camera (Sarry Dev,
// real app): without it, SnapPhotosCard keeps the phone's own camera.
// ([[Header glow and Snap answer card]], option A "Auto-snap with steps")
export default function SnapCapture(props: SnapCaptureProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  // A fresh guide every time the camera opens
  const guideRef = useRef(new SnapPhotoGuide());
  const savingRef = useRef(false);
  // Close hides the camera first, so it goes at once
  const { shown, close } = useQuickClose(props.visible, props.onClose);
  const [status, setStatus] = useState<CaptureStatus>("empty");
  const [taken, setTaken] = useState<string[]>([]); // file names, this time
  // The item's photo count WHEN THE CAMERA OPENED. props.startCount goes up
  // with every photo taken here (the card adds each one at once), so using
  // it directly counted each new photo twice: "All set" after 2 of 3.
  const [firstCount, setFirstCount] = useState(props.startCount);
  // When "Put the item in the box" started showing (0 = it isn't showing)
  const emptySinceRef = useRef(0);
  // true = show "Already in the box? Tap Take it now" and light up the pill
  const [nudge, setNudge] = useState(false);

  // How many to take this time: up to SNAP_MIN in all, or 1 more when the
  // item already has enough (never past SNAP_MAX)
  const room = SNAP_MAX - firstCount;
  const goal = Math.max(1, Math.min(room, SNAP_MIN - firstCount));
  const done = taken.length >= goal;

  useEffect(() => {
    if (props.visible) {
      guideRef.current = new SnapPhotoGuide();
      savingRef.current = false;
      setStatus("empty");
      setTaken([]);
      setFirstCount(props.startCount);
      emptySinceRef.current = 0;
      setNudge(false);
    }
    // Only when the camera opens: startCount changing while it's open
    // must not restart the count
  }, [props.visible]);

  // Watch how long it has been waiting for the item
  function noteStatus(next: CaptureStatus) {
    if (next === "empty") {
      if (emptySinceRef.current === 0) {
        emptySinceRef.current = Date.now();
      }
      setNudge(Date.now() - emptySinceRef.current >= NUDGE_AFTER_MS);
    } else {
      emptySinceRef.current = 0;
      setNudge(false);
    }
  }

  async function handleFrame(frame: LiveFrame) {
    if (savingRef.current || done) {
      return;
    }
    const checked = await guideRef.current.check(frame);
    if (checked.status !== "take") {
      setStatus(checked.status);
      noteStatus(checked.status);
      return;
    }
    savingRef.current = true;
    try {
      const photo = saveCapturedBox(checked.look);
      await props.onCaptured(photo);
      guideRef.current.remember(checked.look);
      scanOk(); // beep + buzz: got it
      setTaken((list) => [...list, photo.file]);
      setStatus("empty");
      noteStatus("hold"); // a photo was just taken: start the wait over
    } catch (error) {
      sarryAlert(t("snap.couldntSave"), String(error));
    }
    savingRef.current = false;
  }

  if (LiveScanner === null) {
    return null;
  }

  const number = firstCount + taken.length + 1; // the photo being taken now
  const stepKey = STEPS[(number - 1) % STEPS.length];

  return (
    <Modal visible={shown} animationType="slide" onRequestClose={close}>
      <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
        {/* Top: close, which photo, what to show */}
        <View style={styles.topRow}>
          <Pressable
            onPress={close}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            style={styles.close}
          >
            <Icon name="close" size={font(24)} color={colors.text} />
          </Pressable>
          <Text style={styles.count}>
            {done
              ? t("snapCapture.doneTitle")
              : t("snapCapture.photoOf", { number: number, total: firstCount + goal })}
          </Text>
        </View>
        <Text style={styles.step}>{done ? t("snapCapture.done") : t(stepKey)}</Text>

        {/* The live camera with the box */}
        <View style={styles.camera}>
          <LiveScanner
            onScanned={() => {}}
            onFrame={handleFrame}
            handsFree={true}
            paused={done}
            pillLabel={t("snapCapture.takeNow")}
            pillLit={nudge && !done}
          />
        </View>

        {/* What's happening, the photos taken, Done */}
        {/* Green only when it's going well; a problem like "blurry" isn't green */}
        {done ? null : (
          <Text style={[styles.status, status === "hold" || status === "take" || nudge ? null : styles.statusWaiting]}>
            {nudge ? t("snapCapture.nudge") : t(STATUS_WORDS[status])}
          </Text>
        )}
        <View style={styles.thumbs}>
          {taken.map((file) => (
            <Image key={file} source={{ uri: photoUri(file) }} style={styles.thumb} />
          ))}
        </View>
        <Button
          title={done ? t("snapCapture.finish") : t("snapCapture.stop")}
          color={done ? "green" : "grey"}
          outline={!done}
          size={done ? "big" : "normal"}
          onPress={close}
        />
      </View>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      paddingHorizontal: 16,
      backgroundColor: colors.background,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    close: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    count: {
      flex: 1,
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    step: {
      marginTop: 6,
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
    thumbs: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginVertical: 12,
      minHeight: 56,
    },
    thumb: {
      width: 56,
      height: 56,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
    },
  });
}
