import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomOut,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Mascot from "@/components/Mascot";
import StreakBadge from "@/components/StreakBadge";
import { popIn } from "@/motion";
import { Celebration as CelebrationData, onCelebrate } from "@/celebrate";
import { saleDone } from "@/feedback";
import { STREAK_BADGE_IMAGES } from "@/streakBadges";
import { fonts, radius } from "@/theme";
import { useTheme } from "@/useTheme";

// Sarry's celebration (D): a card with celebrating Sarry slides in at the top
// with confetti, for 2.6 s (a streak milestone shows its new badge instead).
// It never blocks taps (pointerEvents none), so
// selling goes on. Off when Sarry's tips and reactions are off.
const SHOW_MS = 2600;
const CONFETTI_COLORS = ["#1b7f4b", "#f6b93b", "#7b3fb8", "#1e6fd9", "#e8710a", "#2fa067"];

// One falling piece of confetti
function Piece(props: { x: number; delay: number; color: string; fall: number }) {
  const y = useSharedValue(-20);
  const turn = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(props.delay, withTiming(props.fall, { duration: 1900, easing: Easing.in(Easing.quad) }));
    turn.value = withDelay(props.delay, withTiming(540, { duration: 1900 }));
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${turn.value}deg` }],
    opacity: y.value > props.fall * 0.85 ? 0 : 1,
  }));
  return (
    <Animated.View
      style={[{ position: "absolute", left: props.x, top: 0, width: 8, height: 12, borderRadius: 2, backgroundColor: props.color }, style]}
    />
  );
}

export default function Celebration() {
  const { colors, font, sarryOn } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [now, setNow] = useState<CelebrationData | null>(null);
  // A new number for each celebration, so the confetti starts fresh
  const [round, setRound] = useState(0);

  // Listen for celebrations (src/celebrate.ts); stop when this goes away
  useEffect(() => {
    return onCelebrate((celebration) => {
      setNow(celebration);
      setRound((r) => r + 1);
    });
  }, []);

  // Hide after a while
  useEffect(() => {
    if (now === null) {
      return;
    }
    saleDone(); // the happy buzz
    const timer = setTimeout(() => setNow(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [round]);

  // 18 pieces at random spots (made again for each celebration)
  const pieces = useMemo(() => {
    const list = [];
    for (let i = 0; i < 18; i++) {
      list.push({
        x: Math.random() * (width - 10),
        delay: Math.random() * 400,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      });
    }
    return list;
  }, [round, width]);

  if (now === null || !sarryOn) {
    return null;
  }

  // A streak milestone shows the badge just earned instead of the usual Sarry
  const badge = now.kind === "streak" ? Number(now.params.count) : null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 900 }]}>
      {pieces.map((piece, i) => (
        <Piece key={`${round}-${i}`} x={piece.x} delay={piece.delay} color={piece.color} fall={height * 0.7} />
      ))}
      <Animated.View
        key={round}
        entering={popIn}
        exiting={ZoomOut.duration(150)}
        style={{
          position: "absolute",
          top: insets.top + 12,
          left: 16,
          right: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 12,
          borderRadius: radius.large,
          backgroundColor: colors.card,
          elevation: 8,
          shadowColor: "#191c1b",
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        {badge !== null && STREAK_BADGE_IMAGES[badge] ? (
          <StreakBadge milestone={badge} earned size={112} />
        ) : (
          <Mascot pose="celebrate" size={64} />
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: font(16), fontFamily: fonts.title, color: colors.green }}>
            {t(`celebrate.${now.kind}Title`, now.params)}
          </Text>
          <Text style={{ fontSize: font(13), fontFamily: fonts.body, color: colors.textSoft, marginTop: 2 }}>
            {t(`celebrate.${now.kind}Text`, now.params)}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}
