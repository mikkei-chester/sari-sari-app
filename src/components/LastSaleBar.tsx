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
import SarryIcon from "@/components/SarryIcon";
import { RecentSale } from "@/db";
import { easeOutStrong } from "@/motion";
import { cardShadow, fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type LastSaleBarProps = {
  sale: RecentSale;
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

// "Last sale: 1 × Coke · Undo · ×" floating above the tab bar. After a few
// seconds it shrinks to a small Undo in the corner, so it stops covering the
// tiles and products. Its own small component: tapping × redraws only this,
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
      <View style={[styles.pill, small ? styles.pillSmall : null]}>
        {small ? null : (
          <>
            <SarryIcon name="history" size={font(22)} />
            <Text style={styles.text} numberOfLines={1}>
              {t("home.lastSale", { quantity: props.sale.quantity, name: props.sale.productName })}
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
    </Animated.View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 44, // grows with Large / Extra large text
      paddingLeft: 12,
      paddingRight: 4,
      borderRadius: 999,
      backgroundColor: colors.card,
      // It floats over the cards, so a bit more shadow than a card
      ...cardShadow,
      shadowOpacity: 0.16,
      elevation: 6,
    },
    pillSmall: {
      alignSelf: "flex-end",
      gap: 0,
      paddingLeft: 4,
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
