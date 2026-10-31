import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { popIn } from "@/motion";

import Icon, { MIconName } from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { keyTap } from "@/feedback";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// A small menu that pops up next to the finger when you HOLD something
// (like holding an app icon on the phone). On top: a row of quick buttons
// (Sell 1 · 5 · 10); under it: a list (Restock, ☆, Edit…).
// Tap outside or Back to close. Every item also exists somewhere else
// (the ⋯ sheet, the product screen): holding is only a shortcut.
//   <HoldMenu at={{ x: 120, y: 300 }} title="Coke" quick={[...]} items={[...]} onClose={close} />
export type HoldItem = {
  icon: MIconName;
  cartoon?: CartoonIconName; // Sarry's cartoon for this thing (shown instead of `icon` in the list)
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

type HoldMenuProps = {
  at: { x: number; y: number } | null; // where the finger was; null = closed
  title: string;
  quick: HoldItem[];
  items: HoldItem[];
  onClose: () => void;
};

const WIDTH = 240;
const GAP = 14; // between the finger and the menu
const EDGE = 12; // never closer to the screen's edge than this

export default function HoldMenu(props: HoldMenuProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const screen = useWindowDimensions();
  // The menu's own height, known after it's drawn once (onLayout)
  const [height, setHeight] = useState(0);

  if (props.at === null) {
    return null;
  }

  // Left: centered on the finger, but kept on the screen
  let left = props.at.x - WIDTH / 2;
  left = Math.max(EDGE, Math.min(left, screen.width - WIDTH - EDGE));
  // Top: under the finger; if there's no room, above it
  let top = props.at.y + GAP;
  if (top + height > screen.height - EDGE) {
    top = props.at.y - GAP - height;
  }
  top = Math.max(EDGE, top);

  // Close first, then do the action (it may open a sheet or a screen)
  function choose(item: HoldItem) {
    keyTap();
    props.onClose();
    item.onPress();
  }

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={props.onClose}>
      <Pressable style={styles.backdrop} onPress={props.onClose} accessibilityLabel="Close">
        <Animated.View
          entering={popIn}
          // Invisible until measured, so it never jumps
          style={[styles.menu, { left: left, top: top, opacity: height > 0 ? 1 : 0 }]}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        >
          <Text style={styles.title} numberOfLines={1}>
            {props.title}
          </Text>
          <View style={styles.quickRow}>
            {props.quick.map((item) => (
              <Pressable
                key={item.label}
                style={({ pressed }) => [
                  styles.quick,
                  item.disabled ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
                onPress={() => choose(item)}
                disabled={item.disabled}
                accessibilityRole="button"
                accessibilityLabel={item.label}
              >
                <Icon name={item.icon} size={font(16)} color={colors.white} />
                <Text style={styles.quickText} numberOfLines={1} adjustsFontSizeToFit>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
          {props.items.map((item) => (
            <Pressable
              key={item.label}
              style={({ pressed }) => [
                styles.item,
                item.disabled ? styles.disabled : null,
                pressed ? styles.itemPressed : null,
              ]}
              onPress={() => choose(item)}
              disabled={item.disabled}
              accessibilityRole="button"
            >
              {item.cartoon !== undefined ? (
                <SarryIcon name={item.cartoon} size={font(22)} />
              ) : (
                <Icon name={item.icon} size={font(20)} color={colors.textSoft} />
              )}
              <Text style={styles.itemText} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.25)",
    },
    menu: {
      position: "absolute",
      width: WIDTH,
      padding: 10,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      elevation: 8,
      shadowColor: "#000",
      shadowOpacity: 0.2,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    title: {
      fontSize: font(14),
      fontFamily: fonts.title,
      color: colors.text,
      marginBottom: 8,
      marginHorizontal: 4,
    },
    quickRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 4,
    },
    quick: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.medium,
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    quickText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    item: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 44,
      paddingHorizontal: 8,
      borderRadius: radius.medium,
    },
    itemPressed: {
      backgroundColor: colors.background,
    },
    itemText: {
      flex: 1,
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    disabled: {
      opacity: 0.4,
    },
    pressed: {
      opacity: 0.8,
    },
  });
}
