import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withDelay,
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
// (investigating … busy) come from design/mascot/sarry-poses-2-sheet.png (Manus).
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
  | "busy"; // sweeping: refreshing, loading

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
};

type MascotProps = {
  pose: MascotPose;
  size?: number; // width and height in px (default 120)
  bounce?: boolean; // a gentle up-and-down, like she's breathing
  // Tap her: she hops and says a friendly line in a bubble (2.5 s).
  // Off when Settings → Sarry's tips and reactions is off.
  talk?: boolean;
  // The 6 "doing" poses move by themselves (the glass sways, she sweeps…).
  // still = don't.
  still?: boolean;
  style?: StyleProp<ViewStyle>;
};

const BUBBLE_MS = 2500;

export default function Mascot(props: MascotProps) {
  const size = props.size ?? 120;
  const { colors, font, sarryOn } = useTheme();
  const { t } = useTranslation();
  // How far up she is right now (0 = resting): the slow breathing + a tap's hop
  const lift = useSharedValue(0);
  const hop = useSharedValue(0);
  // The doing poses' own motion: tilt (degrees), sideways and down (px)
  const rock = useSharedValue(0);
  const shift = useSharedValue(0);
  const nod = useSharedValue(0);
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
    // A little hop: up 14 px, then a springy landing
    hop.value = withSequence(withTiming(-14, { duration: 140 }), withSpring(0, { damping: 6 }));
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

  // Each doing pose gets a small loop that fits what she's doing.
  // Setting a value (= 0) stops the old loop when the pose changes.
  useEffect(() => {
    rock.value = 0;
    shift.value = 0;
    nod.value = 0;
    if (props.still) {
      return;
    }
    const ease = Easing.inOut(Easing.quad);
    if (props.pose === "investigating") {
      // The magnifying glass sways slowly
      rock.value = withRepeat(
        withSequence(withTiming(-5, { duration: 700, easing: ease }), withTiming(5, { duration: 700, easing: ease })),
        -1,
        true
      );
    } else if (props.pose === "searching") {
      // Looking left and right
      shift.value = withRepeat(
        withSequence(withTiming(-4, { duration: 900, easing: ease }), withTiming(4, { duration: 900, easing: ease })),
        -1,
        true
      );
    } else if (props.pose === "counting") {
      // A small nod per item counted
      nod.value = withRepeat(
        withSequence(withTiming(2, { duration: 300, easing: ease }), withTiming(0, { duration: 300, easing: ease })),
        -1
      );
    } else if (props.pose === "pointing") {
      // "Look here!": a little wiggle
      rock.value = withRepeat(
        withSequence(withTiming(-3, { duration: 500, easing: ease }), withTiming(3, { duration: 500, easing: ease })),
        -1,
        true
      );
    } else if (props.pose === "worried") {
      // A quick shiver, then a pause (withDelay = wait first)
      shift.value = withRepeat(
        withSequence(
          withTiming(-1.5, { duration: 70 }),
          withTiming(1.5, { duration: 70 }),
          withTiming(-1.5, { duration: 70 }),
          withTiming(0, { duration: 70 }),
          withDelay(1400, withTiming(0, { duration: 1 }))
        ),
        -1
      );
    } else if (props.pose === "busy") {
      // Sweeping
      rock.value = withRepeat(
        withSequence(withTiming(-8, { duration: 220 }), withTiming(8, { duration: 220 })),
        -1,
        true
      );
    }
  }, [props.pose, props.still]);

  const bounceStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shift.value },
      { translateY: lift.value + hop.value + nod.value },
      { rotate: `${rock.value}deg` },
    ],
  }));

  const picture = (
    <Image
      source={POSES[props.pose]}
      style={{ width: size, height: size }}
      resizeMode="contain"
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
