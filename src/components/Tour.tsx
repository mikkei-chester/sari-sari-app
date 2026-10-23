import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Platform, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import Button from "@/components/Button";
import Mascot from "@/components/Mascot";
import { fonts, radius } from "@/theme";
import { Box, measureTarget, TourTarget } from "@/tour";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One stop: which part of the screen to light up (null = no part, the tip
// sits in the middle), and its words (already translated by the screen).
export type TourStep = {
  target: TourTarget | null;
  title: string;
  text: string;
};

type TourProps = {
  visible: boolean;
  steps: TourStep[];
  onDone: () => void; // finished or skipped
};

// The feature tour ("Ipakita ni Sarry"): the screen goes dark except for one
// real part of it, with Sarry's tip next to it. Dots · Skip · Next.
// The dark part is 4 rectangles AROUND the lit-up box (above, below, left,
// right), so the box itself stays bright and visible.
export default function Tour(props: TourProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  // Where the current stop is on the screen (null = none: tip in the middle)
  const [box, setBox] = useState<Box | null>(null);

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
    if (step === undefined || step.target === null) {
      setBox(null);
      return;
    }
    measureTarget(step.target)
      .then((found) => setBox(found))
      .catch(() => setBox(null));
  }, [props.visible, index]);

  const step = props.steps[index];
  if (!props.visible || step === undefined) {
    return null;
  }
  const isLast = index === props.steps.length - 1;

  // A little room around the lit-up box
  const pad = 6;
  // On Android, measureInWindow counts from just BELOW the status bar, but
  // this tour's Modal covers the whole screen from the very top (its
  // statusBarTranslucent). So the boxes move down by the status bar's height.
  const topOffset = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;
  const hole =
    box !== null
      ? { x: box.x - pad, y: box.y + topOffset - pad, width: box.width + pad * 2, height: box.height + pad * 2 }
      : null;
  // The tip goes BELOW the box when the box is in the top half, else ABOVE it
  const tipBelow = hole !== null && hole.y + hole.height / 2 < height / 2;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={props.onDone}>
      <View style={styles.flex1}>
        {hole !== null ? (
          <>
            {/* Dark everywhere except the hole */}
            <View style={[styles.dim, { left: 0, top: 0, width: width, height: Math.max(0, hole.y) }]} />
            <View style={[styles.dim, { left: 0, top: hole.y + hole.height, width: width, bottom: 0 }]} />
            <View style={[styles.dim, { left: 0, top: hole.y, width: Math.max(0, hole.x), height: hole.height }]} />
            <View
              style={[styles.dim, { left: hole.x + hole.width, top: hole.y, right: 0, height: hole.height }]}
            />
            {/* A bright outline around the lit-up part */}
            <View
              pointerEvents="none"
              style={[styles.outline, { left: hole.x, top: hole.y, width: hole.width, height: hole.height }]}
            />
          </>
        ) : (
          <View style={[styles.dim, StyleSheet.absoluteFill]} />
        )}

        {/* The tip: key = index, so each new tip fades in */}
        <Animated.View
          key={index}
          entering={FadeIn.duration(200)}
          style={[
            styles.tip,
            hole === null
              ? styles.tipMiddle
              : tipBelow
                ? { top: hole.y + hole.height + 12 }
                : { bottom: height - hole.y + 12 },
          ]}
        >
          <View style={styles.tipTop}>
            <Mascot pose={isLast ? "celebrate" : "head"} size={isLast ? 72 : 44} />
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
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    dim: {
      position: "absolute",
      backgroundColor: "rgba(0, 0, 0, 0.62)",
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
    tipMiddle: {
      top: "32%",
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
