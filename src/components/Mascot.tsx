import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { keyTap } from "@/feedback";
import { randomLineKey, SarryLineKey } from "@/sarry";
import { fonts } from "@/theme";
import { useTheme } from "@/useTheme";

// Sarry the Tindera, the app's mascot ([[Mascot - Sarry the Tindera]]).
// Shown only at the right moments: welcome, empty lists, celebrations.
//   <Mascot pose="hello" size={140} bounce />
//
// The pictures are 512 × 512 PNGs in assets/mascot/ (~20 KB each), made
// from design/mascot/sarry-pose-sheet-chatgpt.png. The 6 "doing" poses
// (investigating … busy) come from design/mascot/sarry-poses-2-sheet.png and the
// 8 feature poses (scanning … locking) from sarry-poses-3-sheet.png (Manus).
export type MascotPose =
  | "hello"
  | "happy"
  | "thinking"
  | "sleeping"
  | "celebrate"
  | "head"
  | "investigating" // magnifying glass: Reports, Insights, Close the day
  | "searching" // hand over her eyes: no search results, Price check
  | "counting" // clipboard: Low stock, Count shelf, Restock
  | "pointing" // tips, speech bubbles, the tour
  | "worried" // overdue utang, sold out
  | "busy" // sweeping: refreshing, loading
  | "scanning" // barcode scanner: Scan to sell
  | "cash" // peso bills: expenses, transactions
  | "listahan" // writing in her notebook: Utang
  | "restocking" // carrying a box: restock
  | "shopping" // bayong: Shopping list, past trips
  | "receipt" // handing a receipt: Receipts
  | "backup" // hugging her phone: Backup
  | "locking"; // golden key: app lock

// require() needs a fixed file name, so every pose is listed here once
const POSES: Record<MascotPose, number> = {
  hello: require("../../assets/mascot/sarry-hello.png"),
  happy: require("../../assets/mascot/sarry-happy.png"),
  thinking: require("../../assets/mascot/sarry-thinking.png"),
  sleeping: require("../../assets/mascot/sarry-sleeping.png"),
  celebrate: require("../../assets/mascot/sarry-celebrate.png"),
  head: require("../../assets/mascot/sarry-head.png"),
  investigating: require("../../assets/mascot/sarry-investigating.png"),
  searching: require("../../assets/mascot/sarry-searching.png"),
  counting: require("../../assets/mascot/sarry-counting.png"),
  pointing: require("../../assets/mascot/sarry-pointing.png"),
  worried: require("../../assets/mascot/sarry-worried.png"),
  busy: require("../../assets/mascot/sarry-busy.png"),
  scanning: require("../../assets/mascot/sarry-scanning.png"),
  cash: require("../../assets/mascot/sarry-cash.png"),
  listahan: require("../../assets/mascot/sarry-listahan.png"),
  restocking: require("../../assets/mascot/sarry-restocking.png"),
  shopping: require("../../assets/mascot/sarry-shopping.png"),
  receipt: require("../../assets/mascot/sarry-receipt.png"),
  backup: require("../../assets/mascot/sarry-backup.png"),
  locking: require("../../assets/mascot/sarry-locking.png"),
};

type MascotProps = {
  pose: MascotPose;
  size?: number; // width and height in px (default 120)
  bounce?: boolean; // a gentle up-and-down, like she's breathing
  // Tap her: she hops and says a friendly line in a bubble (2.5 s).
  // Off when Settings → Sarry's tips and reactions is off.
  talk?: boolean;
  style?: StyleProp<ViewStyle>;
};

const BUBBLE_MS = 2500;

export default function Mascot(props: MascotProps) {
  // Narrow phones (like Dad's) get a slightly smaller Sarry, the same way the
  // text auto-fits, so she never crowds the screen
  const { width } = useWindowDimensions();
  let fit = 1;
  if (width < 360) {
    fit = 0.85;
  } else if (width < 400) {
    fit = 0.92;
  }
  const size = Math.round((props.size ?? 120) * fit);
  const { colors, font, sarryOn } = useTheme();
  const { t } = useTranslation();
  // How far up she is right now (0 = resting): the slow breathing + a tap's hop
  const lift = useSharedValue(0);
  const hop = useSharedValue(0);
  // The line in her bubble (null = no bubble), and the last one (no repeats)
  const [line, setLine] = useState<SarryLineKey | null>(null);
  const lastLine = useRef<SarryLineKey | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stop the bubble timer if she goes away
  useEffect(() => {
    return () => {
      if (bubbleTimer.current !== null) {
        clearTimeout(bubbleTimer.current);
      }
    };
  }, []);

  function react() {
    keyTap();
    // A quick little hop: up 8 px and down, about a quarter second (no wobble)
    hop.value = withSequence(
      withTiming(-8, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 150, easing: Easing.in(Easing.quad) })
    );
    const next = randomLineKey(lastLine.current);
    lastLine.current = next;
    setLine(next);
    if (bubbleTimer.current !== null) {
      clearTimeout(bubbleTimer.current);
    }
    bubbleTimer.current = setTimeout(() => setLine(null), BUBBLE_MS);
  }

  useEffect(() => {
    if (!props.bounce) {
      return;
    }
    // Up 4 px and back down, forever, slowly. Reanimated skips this by itself
    // when the phone's "Remove animations" is on (ReduceMotion.System).
    lift.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) })
      ),
      -1 // -1 = repeat forever
    );
  }, [props.bounce]);

  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value + hop.value }],
  }));

  const picture = (
    <Image
      source={POSES[props.pose]}
      style={{ width: size, height: size }}
      resizeMode="contain"
      // Android fades every new picture in (300 ms): a new pose after a tap
      // looked like she "phased" in mid-hop. 0 = show it at once.
      fadeDuration={0}
      // Screen readers skip her: she's decoration, the text next to her says it all
      accessible={false}
    />
  );
  const canTalk = props.talk === true && sarryOn;

  return (
    <Animated.View style={[{ width: size, height: size }, bounceStyle, props.style]}>
      {canTalk ? (
        <Pressable onPress={react} accessibilityRole="button" accessibilityLabel={t("sarry.tapLabel")}>
          {picture}
        </Pressable>
      ) : (
        picture
      )}
      {/* Her speech bubble, above her head */}
      {canTalk && line !== null ? (
        <View pointerEvents="none" style={[styles.bubble, { bottom: size - 4, backgroundColor: colors.card }]}>
          <Text style={[styles.bubbleText, { color: colors.text, fontSize: font(13) }]}>{t(line)}</Text>
          <View style={[styles.bubbleTail, { borderTopColor: colors.card }]} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: "absolute",
    alignSelf: "center",
    width: 190,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    elevation: 4,
    shadowColor: "#191c1b",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 10,
  },
  bubbleText: {
    fontFamily: fonts.label,
    textAlign: "center",
  },
  // A small triangle under the bubble, pointing at her (made from borders)
  bubbleTail: {
    position: "absolute",
    bottom: -8,
    alignSelf: "center",
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});
