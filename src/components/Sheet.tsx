import { ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useQuickClose } from "@/useQuickClose";

import Button from "@/components/Button";
import { fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// A panel that slides up from the bottom over a dimmed screen, for a short
// task (pay utang, pick a customer, restock). Tap the dim part or Close to
// close it.
//   <Sheet visible={open} title="Bayad" onClose={() => setOpen(false)}>
//     ...the form...
//   </Sheet>
//
// `entering={SlideInDown}` is a Reanimated "layout animation": when the panel
// appears, it slides up by itself. No animation code of our own needed.
type SheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// How far (px) or how fast (px per second) a drag closes the sheet
const DRAG_TO_CLOSE = 90;
const FLICK_TO_CLOSE = 800;

export default function Sheet(props: SheetProps) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // Room for the phone's own bottom bar (◁ ○ □), see the Safe area note
  const insets = useSafeAreaInsets();
  // How far the panel is dragged down right now (0 = in place)
  const dragY = useSharedValue(0);

  // Every time it opens, it starts in place
  useEffect(() => {
    if (props.visible) {
      dragY.value = 0;
    }
  }, [props.visible]);

  // Close hides the sheet first, so it goes at once even over a big screen
  const { shown, close } = useQuickClose(props.visible, props.onClose);

  // Drag the top of the panel down to close it. Far enough OR a quick flick
  // both count. Dragging up barely moves it, like pulling against a wall.
  // These functions run on the UI thread (smooth even when JavaScript is
  // busy), so closing goes back to JavaScript through scheduleOnRN.
  const drag = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((event) => {
      dragY.value = event.translationY > 0 ? event.translationY : event.translationY * 0.15;
    })
    .onEnd((event) => {
      if (event.translationY > DRAG_TO_CLOSE || event.velocityY > FLICK_TO_CLOSE) {
        dragY.value = withTiming(800, { duration: 160, easing: Easing.out(Easing.cubic) }, () => {
          scheduleOnRN(close);
        });
      } else {
        dragY.value = withTiming(0, { duration: 160, easing: Easing.out(Easing.cubic) });
      }
    });

  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.value }] }));

  return (
    <Modal
      visible={shown}
      transparent // see the screen behind (dimmed)
      animationType="none" // Reanimated does the animation instead
      onRequestClose={close} // Android back button
      statusBarTranslucent
    >
      {/* A Modal is its own little window on Android, so gestures need their
          own root here (the one in _layout.tsx doesn't reach inside) */}
      <GestureHandlerRootView style={styles.flex1}>
      {/* KeyboardAvoidingView: the panel moves up when the keyboard opens */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex1}>
        <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
          {/* Tapping the dim area closes the sheet */}
          <Pressable
            style={styles.flex1}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          />
          {/* The slide-in is on this wrapper, the drag on the panel inside:
              two animations on one view's transform would fight */}
          <Animated.View entering={SlideInDown.duration(250)} style={styles.panelWrap}>
            <Animated.View style={[styles.panel, { paddingBottom: 16 + insets.bottom }, dragStyle]}>
              {/* Only the top part drags, so lists and text boxes inside keep working */}
              <GestureDetector gesture={drag}>
                <View style={styles.dragArea}>
                  <View style={styles.handle} />
                  <View style={styles.titleRow}>
                    <Text style={styles.title} accessibilityRole="header">
                      {props.title}
                    </Text>
                    <Button title={t("common.close")} color="grey" outline size="small" onPress={close} />
                  </View>
                </View>
              </GestureDetector>
              {props.children}
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.45)", // the dim layer
    },
    panelWrap: {
      maxHeight: "90%",
    },
    dragArea: {
      paddingTop: 8,
    },
    panel: {
      flexShrink: 1,
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
      paddingHorizontal: 16,
    },
    handle: {
      alignSelf: "center",
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.border,
      marginBottom: 8,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    title: {
      flex: 1,
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
    },
  });
}
