import * as SplashScreen from "expo-splash-screen";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import Mascot from "@/components/Mascot";
import { localDateText } from "@/dates";
import { getSetting, setSetting } from "@/db";
import { fonts } from "@/theme";

// The animated opening, right after Android's still splash screen:
// the same green + white logo (so the switch can't be seen), then the logo
// pops, Sarry slides up waving with "Magandang umaga!", and it all fades
// into the app. The full greeting plays on the FIRST open of the day; other
// opens only fade (speed at the counter). With "Remove animations" on, it's
// gone at once.
//
// Android shows its splash until we say so: _layout.tsx calls
// SplashScreen.preventAutoHideAsync(), and this hides it as soon as the
// opening is drawn (onLayout), so there's no flash in between.

const SPLASH_GREEN = "#1b7f4b"; // the same as app.json → expo-splash-screen
const LOGO = require("../../assets/images/sarry-logo-white.png");
const LOGO_WIDTH = 142; // the logo's width on the splash: 260 dp × 560 / 1024
const LOGO_HEIGHT = LOGO_WIDTH * (197 / 560);

// How long each kind of opening stays (milliseconds), including its fade
const FULL_MS = 1900;
const QUICK_MS = 450;

// "Magandang umaga / hapon / gabi" by the phone's clock
function greetingKey(): "opening.morning" | "opening.afternoon" | "opening.evening" {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "opening.morning";
  }
  if (hour < 18) {
    return "opening.afternoon";
  }
  return "opening.evening";
}

export default function Opening() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  // wait = still deciding (the splash look stays), full / quick = playing, done = gone
  const [mode, setMode] = useState<"wait" | "full" | "quick" | "done">("wait");

  const logoScale = useSharedValue(1);
  const sarryY = useSharedValue(160); // starts below, slides up to 0
  const sarryOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const coverOpacity = useSharedValue(1); // the whole green cover

  // Full or quick? Full = not played yet today (saved as "last_opening")
  useEffect(() => {
    async function decide() {
      if (reduceMotion) {
        setMode("done");
        return;
      }
      const today = localDateText(new Date());
      const last = await getSetting(db, "last_opening");
      if (last !== today) {
        await setSetting(db, "last_opening", today);
        setMode("full");
      } else {
        setMode("quick");
      }
    }
    decide().catch(() => setMode("quick"));
  }, []);

  // Play it, then remove the cover. A plain timer ends it (simpler than an
  // animation callback, and it also works if an animation is skipped).
  useEffect(() => {
    if (mode === "full") {
      // Quick and smooth, no bounce (Mikkei finds springy motion on Sarry weird)
      logoScale.value = withSequence(withTiming(1.06, { duration: 180 }), withTiming(1, { duration: 180 }));
      sarryOpacity.value = withDelay(300, withTiming(1, { duration: 200 }));
      sarryY.value = withDelay(300, withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) }));
      textOpacity.value = withDelay(650, withTiming(1, { duration: 300 }));
      coverOpacity.value = withDelay(FULL_MS - 350, withTiming(0, { duration: 350 }));
    } else if (mode === "quick") {
      coverOpacity.value = withDelay(120, withTiming(0, { duration: QUICK_MS - 120 }));
    }
    if (mode === "full" || mode === "quick") {
      const timer = setTimeout(() => setMode("done"), mode === "full" ? FULL_MS : QUICK_MS);
      return () => clearTimeout(timer);
    }
  }, [mode]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: coverOpacity.value }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: logoScale.value }] }));
  const sarryStyle = useAnimatedStyle(() => ({
    opacity: sarryOpacity.value,
    transform: [{ translateY: sarryY.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));

  // Whatever happens, Android's still splash must go once we're done
  // (e.g. with Remove animations the cover is never drawn, so its onLayout
  // never runs). Hiding twice is harmless.
  useEffect(() => {
    if (mode === "done") {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [mode]);

  if (mode === "done") {
    return null;
  }

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      // Drawn: now Android's still splash can go (ours looks the same)
      onLayout={() => {
        SplashScreen.hideAsync().catch(() => {});
      }}
    >
      <Animated.View style={logoStyle}>
        <Image source={LOGO} style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }} resizeMode="contain" />
      </Animated.View>
      <Animated.View style={[styles.sarry, sarryStyle]}>
        <Mascot pose="hello" size={150} />
      </Animated.View>
      <Animated.View style={textStyle}>
        <Text style={styles.greeting}>{t(greetingKey())}</Text>
        <Text style={styles.sub}>{t("opening.sub")}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    backgroundColor: SPLASH_GREEN,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  sarry: {
    marginTop: 18,
  },
  greeting: {
    marginTop: 6,
    fontSize: 24,
    fontFamily: fonts.title,
    color: "#ffffff",
    textAlign: "center",
  },
  sub: {
    marginTop: 4,
    fontSize: 15,
    fontFamily: fonts.body,
    color: "rgba(255, 255, 255, 0.85)",
    textAlign: "center",
  },
});
