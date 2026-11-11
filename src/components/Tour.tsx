import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";

import Button from "@/components/Button";
import Mascot, { MascotPose } from "@/components/Mascot";
import { fonts, radius } from "@/theme";
import { Box, measureRef, measureTarget, TourTarget } from "@/tour";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One stop: which part of the screen to light up (null = no part, the tip
// sits in the middle), and its words (already translated by the screen).
// The dimmed part of the screen around the lit-up stop
const DIM = "rgba(0, 0, 0, 0.62)";

export type TourStep = {
  target: TourTarget | null;
  title: string;
  text: string;
  scroll?: boolean; // it's inside the screen's list: scroll it into view first
  wide?: boolean; // light up the whole width (e.g. a row of product cards)
  pose?: MascotPose; // what Sarry is doing at this stop (default: pointing)
  round?: boolean; // a round thing (the Scan button): a round hole, not a box
};

type TourProps = {
  visible: boolean;
  steps: TourStep[];
  onDone: () => void; // finished or skipped
  // Scrolls the screen's list by this many px (+ = down), for steps with scroll
  scrollBy?: (dy: number) => void;
};

// Where a scrolled-to stop should end up: this far from the top of the screen
// (room for the tip under it)
const TARGET_TOP = 0.16;
const SCROLL_SETTLE_MS = 450; // wait for the scroll to finish before measuring

// waiting for setTimeout as a Promise, so it can be used with await
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The feature tour ("Ipakita ni Sarry"): the screen goes dark except for one
// real part of it, with Sarry's tip next to it. Dots · Skip · Next.
// The dark part is 4 rectangles AROUND the lit-up box (above, below, left,
// right), so the box itself stays bright and visible.
export default function Tour(props: TourProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  // Where the current stop is on the screen (null = none: tip in the middle)
  const [box, setBox] = useState<Box | null>(null);
  // false while scrolling / measuring: nothing is shown in between
  const [ready, setReady] = useState(false);
  // The REAL height of the dark cover (the whole screen, status + navigation
  // bars included) and of the tip, both measured once they're drawn
  const [coverHeight, setCoverHeight] = useState(0);
  const [tipHeight, setTipHeight] = useState(0);
  // A new stop can start while an old one is still measuring: only the newest counts
  const run = useRef(0);
  // The dark cover itself. Phones (and Expo Go vs the installed app) count
  // "the top of the screen" differently, with or without the status bar. So we
  // measure the cover AND the stop the same way and subtract: whatever the
  // phone adds cancels out. (Guessing the status bar put the boxes 40 dp off.)
  const coverRef = useRef<View>(null);

  // The phone's Back button skips the tour (it used to be the pop-up's job)
  useEffect(() => {
    if (!props.visible) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      props.onDone();
      return true; // handled: don't also go back a screen
    });
    return () => subscription.remove();
  }, [props.visible]);

  // A new tour starts at the first stop
  useEffect(() => {
    if (props.visible) {
      setIndex(0);
    }
  }, [props.visible]);

  // Measure the current stop each time it changes
  useEffect(() => {
    if (!props.visible) {
      return;
    }
    const step = props.steps[index];
    const thisRun = run.current + 1;
    run.current = thisRun;
    setReady(false);
    if (step === undefined || step.target === null) {
      setBox(null);
      setReady(true);
      return;
    }
    const target = step.target;
    async function findIt() {
      const cover = await measureRef(coverRef);
      let found = await measureTarget(target);
      // In the list and not near the top: scroll it to just BELOW the screen's
      // fixed header (not under it), wait, measure again
      if (found !== null && step.scroll === true && props.scrollBy !== undefined && coverHeight > 0) {
        const header = await measureTarget("header");
        const wanted =
          header !== null ? header.y + header.height + 16 : (cover !== null ? cover.y : 0) + coverHeight * TARGET_TOP;
        const delta = found.y - wanted;
        if (Math.abs(delta) > 24) {
          props.scrollBy(delta);
          await wait(SCROLL_SETTLE_MS);
          found = await measureTarget(target);
        }
      }
      if (run.current === thisRun) {
        // From "where on the screen" to "where on the cover"
        if (found !== null && cover !== null) {
          found = { ...found, x: found.x - cover.x, y: found.y - cover.y };
        }
        setBox(found);
        setReady(true);
      }
    }
    findIt().catch(() => {
      if (run.current === thisRun) {
        setBox(null);
        setReady(true);
      }
    });
  }, [props.visible, index, coverHeight]);

  const step = props.steps[index];
  if (!props.visible || step === undefined) {
    return null;
  }
  const isLast = index === props.steps.length - 1;

  // A little room around the lit-up box
  const pad = 6;
  let hole =
    box !== null
      ? { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 }
      : null;
  if (hole !== null && step.wide === true) {
    hole = { ...hole, x: 10, width: width - 20 }; // the whole row
  }
  // Round: a circle as big as the box's longer side, on the same center
  if (hole !== null && step.round === true) {
    const size = Math.max(hole.width, hole.height);
    hole = {
      x: hole.x + hole.width / 2 - size / 2,
      y: hole.y + hole.height / 2 - size / 2,
      width: size,
      height: size,
    };
  }
  // The hole's corner: a circle for round stops, else the cards' rounding
  const holeRadius = hole !== null && step.round === true ? hole.width / 2 : radius.large;
  // How thick the dark frame around the hole is: bigger than the screen, so
  // it covers everything (see the comment where it's drawn)
  const frame = Math.max(width, coverHeight) + 40;

  // Where the tip goes: under the box if it fits there, else above it, else
  // (a very tall box) on the side with more room. Never on top of the box.
  let tipTop = coverHeight * 0.32;
  if (hole !== null && coverHeight > 0) {
    const roomBelow = coverHeight - (hole.y + hole.height);
    const roomAbove = hole.y;
    const needed = tipHeight + 24;
    if (roomBelow >= needed) {
      tipTop = hole.y + hole.height + 12;
    } else if (roomAbove >= needed) {
      tipTop = hole.y - tipHeight - 12;
    } else if (roomBelow > roomAbove) {
      tipTop = coverHeight - tipHeight - 16;
    } else {
      tipTop = 16;
    }
  }

  return (
    // A full-screen layer on top of the app (in the root layout, see TourHost)
    <View style={styles.layer}>
      {/* onLayout: the cover's real height (the whole screen) */}
      <View
        ref={coverRef}
        collapsable={false}
        style={styles.flex1}
        onLayout={(e) => setCoverHeight(e.nativeEvent.layout.height)}
      >
        {!ready ? null : hole !== null ? (
          <>
            {/* Dark everywhere except the hole, with ROUNDED corners: one
                view around the hole with a huge dark border. Its inside is the
                hole; borderRadius rounds the inside edge too. (Four dark boxes
                left the hole's corners square: a white square showed around
                the round Scan button.) */}
            <View
              style={{
                position: "absolute",
                left: hole.x - frame,
                top: hole.y - frame,
                width: hole.width + frame * 2,
                height: hole.height + frame * 2,
                borderWidth: frame,
                borderColor: DIM,
                borderRadius: holeRadius + frame,
              }}
            />
            {/* A bright outline around the lit-up part, the same shape */}
            <View
              pointerEvents="none"
              style={[
                styles.outline,
                { left: hole.x, top: hole.y, width: hole.width, height: hole.height, borderRadius: holeRadius },
              ]}
            />
          </>
        ) : (
          <View style={[styles.dim, StyleSheet.absoluteFill]} />
        )}

        {/* The tip: key = index, a fresh tip per stop. Hidden (opacity 0)
            until the stop is found, but still laid out, so its height is known. */}
        <Animated.View
          key={index}
          onLayout={(e) => setTipHeight(e.nativeEvent.layout.height)}
          style={[styles.tip, { top: tipTop, opacity: ready && coverHeight > 0 ? 1 : 0 }]}
        >
          <View style={styles.tipTop}>
            <Mascot pose={step.pose ?? (isLast ? "celebrate" : "pointing")} size={isLast ? 80 : 64} />
            <View style={styles.flex1}>
              <Text style={styles.tipTitle}>{step.title}</Text>
              <Text style={styles.tipText}>{step.text}</Text>
            </View>
          </View>
          <View style={styles.tipBottom}>
            {/* Where am I: one dot per stop */}
            <View style={styles.dots}>
              {props.steps.map((_, i) => (
                <View key={i} style={[styles.dot, i === index ? styles.dotOn : null]} />
              ))}
            </View>
            {!isLast ? (
              <Pressable onPress={props.onDone} hitSlop={10} accessibilityRole="button">
                <Text style={styles.skip}>{t("tour.skip")}</Text>
              </Pressable>
            ) : null}
            <Button
              title={isLast ? t("tour.done") : t("tour.next")}
              color="green"
              size="small"
              onPress={() => (isLast ? props.onDone() : setIndex(index + 1))}
            />
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    // Over everything (screens, tab bar), under nothing but Sarry's popups
    layer: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 900,
      elevation: 900,
    },
    flex1: {
      flex: 1,
    },
    dim: {
      position: "absolute",
      backgroundColor: DIM,
    },
    outline: {
      position: "absolute",
      borderRadius: radius.large,
      borderWidth: 2,
      borderColor: colors.yellow,
    },
    tip: {
      position: "absolute",
      left: 16,
      right: 16,
      padding: 14,
      gap: 12,
      borderRadius: radius.large,
      backgroundColor: colors.card,
    },
    tipTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    tipTitle: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    tipText: {
      fontSize: font(13),
      lineHeight: font(19),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 2,
    },
    tipBottom: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    dots: {
      flex: 1,
      flexDirection: "row",
      gap: 5,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
    },
    dotOn: {
      width: 16,
      backgroundColor: colors.green,
    },
    skip: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
  });
}
