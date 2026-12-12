import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Animated, {
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import Icon from "@/components/Icon";
import { RecentSale } from "@/db";
import { easeOutStrong } from "@/motion";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type LastSaleBarProps = {
  sale: RecentSale;
  // From the 2nd sale in a row: "Total ₱112" (this customer so far) shows
  // instead of "1 × Coke". Optional (the ? means it can be left out).
  totalText?: string;
  onUndo: (sale: RecentSale) => void;
  // Optional: "Sukli ›" opens the change calculator (shown only while the bar is full size)
  onSukli?: () => void;
  style?: StyleProp<ViewStyle>; // where it floats on the screen
};

// How long the full "Last sale: 1 × Coke" shows before it shrinks (8 seconds)
const FULL_MS = 8000;

// The sale closed with × (outside the component, so it stays closed when a
// search hides the bar and brings it back)
let closedSaleId: number | null = null;

// "1 × Coke · Sukli | (Scan) | Undo · ×" as a slim strip on top of the tab bar.
// After a few seconds the left side empties (only Undo + × stay), so it covers
// as little as it can. Its own small component: tapping × redraws only this,
// not the whole of Home, so it closes at once.
export default function LastSaleBar(props: LastSaleBarProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const [closedId, setClosedId] = useState(closedSaleId);
  const [small, setSmall] = useState(false);
  // The ↺ turns back once (−360°) when Undo is tapped: "going back"
  const turn = useSharedValue(0);
  const turnStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));

  // Each new sale starts full, then shrinks
  useEffect(() => {
    setSmall(false);
    const timer = setTimeout(() => setSmall(true), FULL_MS);
    return () => clearTimeout(timer);
  }, [props.sale.id]);

  if (closedId === props.sale.id) {
    return null;
  }

  // The words on the strip, and the longer ones a screen reader says
  const shortLabel = t("home.lastSaleShort", { quantity: props.sale.quantity, name: props.sale.productName });
  const lastSaleLabel = t("home.lastSale", { quantity: props.sale.quantity, name: props.sale.productName });

  function undo() {
    turn.value = withSequence(withTiming(0, { duration: 0 }), withTiming(-360, { duration: 320, easing: easeOutStrong }));
    // The undo starts at once; the turn plays while it happens
    props.onUndo(props.sale);
  }

  function close() {
    closedSaleId = props.sale.id;
    setClosedId(props.sale.id);
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOut.duration(120)}
      style={props.style}
      pointerEvents="box-none"
    >
      {/* One slim strip sitting on the tab bar (Mikkei's pick A, 2026-12-12).
          Left: what was sold + Sukli. Middle: an empty gap, the raised Scan
          button shows through it. Right: Undo + ×, which stay in the same
          place when the strip shrinks. */}
      <View style={styles.strip}>
        <View style={styles.side}>
          {small ? null : (
            <>
              <Text
                style={styles.text}
                numberOfLines={1}
                accessibilityLabel={
                  props.totalText !== undefined
                    ? props.totalText + ", " + lastSaleLabel
                    : lastSaleLabel
                }
              >
                {props.totalText !== undefined ? props.totalText : shortLabel}
              </Text>
              {props.onSukli !== undefined ? (
                <Pressable
                  style={({ pressed }) => [styles.sukli, pressed ? styles.pressed : null]}
                  onPress={props.onSukli}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.undoText}>{t("counter.sukli")}</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
        <View style={styles.scanGap} />
        <View style={[styles.side, styles.sideRight]}>
          <Pressable
            style={({ pressed }) => [styles.undo, pressed ? styles.pressed : null]}
            onPress={undo}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Animated.View style={turnStyle}>
              <Icon name="undo" size={font(16)} color={colors.blue} />
            </Animated.View>
            <Text style={styles.undoText}>{t("home.undo")}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.close, pressed ? styles.pressed : null]}
            onPress={close}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          >
            <Icon name="close" size={font(18)} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    // Full width, flat on the tab bar: rounded top corners, a shadow upward
    strip: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 44, // grows with Large / Extra large text
      paddingHorizontal: 8,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow,
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.12,
      elevation: 8,
    },
    side: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    sideRight: {
      justifyContent: "flex-end",
    },
    // The raised Scan button (62 wide) + a little air on each side
    scanGap: {
      width: 78,
    },
    pressed: {
      opacity: 0.7,
    },
    text: {
      flex: 1,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.text,
    },
    undo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    sukli: {
      paddingHorizontal: 8,
      paddingVertical: 8,
    },
    undoText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      // Blue (a normal action): orange on white was too faint to read (3:1)
      color: colors.blue,
    },
    close: {
      padding: 6,
    },
  });
}
