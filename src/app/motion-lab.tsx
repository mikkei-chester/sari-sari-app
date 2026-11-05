import { ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import Button from "@/components/Button";
import Card from "@/components/Card";
import BouncingDots from "@/components/motion/loaders/BouncingDots";
import DoubleRing from "@/components/motion/loaders/DoubleRing";
import GradientRing from "@/components/motion/loaders/GradientRing";
import Hourglass from "@/components/motion/loaders/Hourglass";
import LoadingBar from "@/components/motion/loaders/LoadingBar";
import MorphingBlob from "@/components/motion/loaders/MorphingBlob";
import ShimmerText from "@/components/motion/loaders/ShimmerText";
import { SkeletonPulse, SkeletonShimmer } from "@/components/motion/loaders/Skeleton";
import SpokeSpinner from "@/components/motion/loaders/SpokeSpinner";
import StepStatus from "@/components/motion/loaders/StepStatus";
import TabBar, { TAB_BAR_VARIANTS, TabBarItem, TabBarVariant } from "@/components/motion/tabbar/TabBar";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/motion-lab" (Sarry Dev only: Speed test → Open the
// motion lab). Every tab bar variant and loader, so Mikkei can try them on the
// phone and pick what goes into the real app. Nothing here changes the store.

export default function MotionLabScreen() {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  const reduceMotion = useReducedMotion();

  // The real app never shows this screen (__DEV__ is false in the real APK)
  if (!__DEV__) {
    return null;
  }

  const tabs: TabBarItem[] = [
    { key: "home", label: t("tabs.home"), icon: "home" },
    { key: "utang", label: t("tabs.utang"), icon: "utang" },
    { key: "report", label: t("tabs.report"), icon: "report" },
    { key: "more", label: t("tabs.more"), icon: "more" },
  ];

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.intro}>{t("motionLab.intro")}</Text>
      {reduceMotion ? <Text style={styles.warning}>{t("motionLab.reduced")}</Text> : null}

      <Text style={styles.section}>{t("motionLab.tabBars")}</Text>
      <Text style={styles.note}>{t("motionLab.tabBarsNote")}</Text>
      {TAB_BAR_VARIANTS.map((variant) => (
        <TabBarSample key={variant} variant={variant} tabs={tabs} />
      ))}

      <Text style={styles.section}>{t("motionLab.loaders")}</Text>
      <View style={styles.grid}>
        <LoaderSample name="bouncing-dots">
          <BouncingDots />
        </LoaderSample>
        <LoaderSample name="gradient-ring">
          <GradientRing />
        </LoaderSample>
        <LoaderSample name="spoke-spinner">
          <SpokeSpinner />
        </LoaderSample>
        <LoaderSample name="double-ring">
          <DoubleRing />
        </LoaderSample>
        <LoaderSample name="morphing-blob">
          <MorphingBlob />
        </LoaderSample>
        <LoaderSample name="hourglass">
          <Hourglass />
        </LoaderSample>
      </View>

      <Card style={styles.wide}>
        <Text style={styles.name}>shimmer-text</Text>
        <ShimmerText text={t("motionLab.shimmer")} style={styles.shimmer} />
      </Card>
      <SkeletonSamples />
      <ProgressSamples />
      <StepSample />
    </ScrollView>
  );
}

// One variant's name above its own bar, with its own open tab
function TabBarSample(props: { variant: TabBarVariant; tabs: TabBarItem[] }) {
  const styles = useStyles(makeStyles);
  const [index, setIndex] = useState(0);
  return (
    <View style={styles.barSample}>
      <Text style={styles.name}>{props.variant}</Text>
      {/* Room above the bar for the variants that stick out (bulge, notch) */}
      <View style={styles.barFrame}>
        <TabBar variant={props.variant} items={props.tabs} index={index} onChange={setIndex} />
      </View>
    </View>
  );
}

// A small square card: the loader, its name under it.
// `children` is whatever is written between <LoaderSample> and </LoaderSample>.
function LoaderSample(props: { name: string; children: ReactNode }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <View style={styles.tileArt}>{props.children}</View>
      <Text style={styles.name}>{props.name}</Text>
    </View>
  );
}

// "Show again" changes the key, which makes React throw the skeletons away and
// make new ones: their 250 ms wait starts over, like a screen opening again.
function SkeletonSamples() {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  const [round, setRound] = useState(0);
  return (
    <Card style={styles.wide}>
      <Text style={styles.note}>{t("motionLab.skeletonNote")}</Text>
      <Text style={styles.name}>skeleton-shimmer</Text>
      <SkeletonShimmer key={`shimmer${round}`} />
      <Text style={styles.name}>skeleton-pulse</Text>
      <SkeletonPulse key={`pulse${round}`} />
      <Button title={t("motionLab.replay")} mIcon="replay" color="grey" outline size="small" onPress={() => setRound(round + 1)} />
    </Card>
  );
}

function ProgressSamples() {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  const [progress, setProgress] = useState(0.2);
  function addMore() {
    // Past 100% it starts again from 0
    setProgress(progress >= 1 ? 0 : Math.min(1, progress + 0.2));
  }
  return (
    <Card style={styles.wide}>
      <Text style={styles.name}>progress-bar (still working)</Text>
      <LoadingBar />
      <Text style={styles.name}>progress-bar ({Math.round(progress * 100)}%)</Text>
      <LoadingBar progress={progress} />
      <Button title={t("motionLab.addProgress")} mIcon="add" color="grey" outline size="small" onPress={addMore} />
    </Card>
  );
}

function StepSample() {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  const steps = [t("motionLab.stepCopy"), t("motionLab.stepPhotos"), t("motionLab.stepSave")];
  const [current, setCurrent] = useState(0);
  function next() {
    // After the last step, all done; one more tap starts over
    setCurrent(current >= steps.length ? 0 : current + 1);
  }
  return (
    <Card style={styles.wide}>
      <Text style={styles.name}>step-status</Text>
      <StepStatus steps={steps} current={current} />
      <Button title={t("motionLab.nextStep")} mIcon="arrow-forward" color="grey" outline size="small" onPress={next} />
    </Card>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: 40,
      gap: 10,
    },
    intro: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    warning: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.text,
      backgroundColor: colors.yellowBg,
      borderRadius: radius.small,
      padding: 10,
    },
    section: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
      marginTop: 12,
    },
    note: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    name: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    barSample: {
      gap: 4,
    },
    barFrame: {
      paddingTop: 26,
      borderRadius: radius.medium,
      overflow: "hidden",
      backgroundColor: colors.background,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    tile: {
      width: "31%",
      flexGrow: 1,
      minHeight: 110,
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    tileArt: {
      flex: 1,
      minHeight: 56,
      alignItems: "center",
      justifyContent: "center",
    },
    wide: {
      gap: 10,
    },
    shimmer: {
      fontSize: font(15),
      fontFamily: fonts.bodyMedium,
    },
  });
}
