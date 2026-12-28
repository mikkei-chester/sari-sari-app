import { ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useQuickClose } from "@/useQuickClose";

import Button from "@/components/Button";
import { MAX_CONTENT_WIDTH } from "@/screenSize";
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
  // A form with 2+ text boxes: `scroll` puts the inside in a ScrollView, so
  // when the keyboard takes half the screen, the box you type in can still be
  // scrolled into view (without it, the top or bottom of a tall form is cut off).
  // The `?` means you can leave it out (= false).
  scroll?: boolean;
};

// How far (px) or how fast (px per second) a drag closes the sheet
const DRAG_TO_CLOSE = 90;
const FLICK_TO_CLOSE = 800;

// The first sheet of each app session dips a little and comes back, once, to
// show that it can be dragged down. A plain variable outside the component
// lives as long as the app is open, so it only nudges the first time.
let nudgeShown = false;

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
      if (!nudgeShown) {
        nudgeShown = true;
        // Waits for the slide-in to finish, then dips 18px and returns
        dragY.value = withDelay(
          350,
          withSequence(
            withTiming(18, { duration: 140, easing: Easing.out(Easing.cubic) }),
            withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) })
          )
        );
      }
    }
  }, [props.visible]);

  // Close hides the sheet first, so it goes at once even over a big screen
  const { shown, close } = useQuickClose(props.visible, props.onClose);

  // Is the keyboard open (its height, 0 = closed)? KeyboardAvoidingView only gets
  // to lift the panel while it is open (`enabled`), so with the keyboard closed
  // NOTHING can lift it: the sheet sometimes sat ~70 px above the bottom on a
  // later open (Mikkei, 2026-11-06). A hand-made lift using this height was
  // ~30 dp short and hid the Save button (12:05 screenshot), so the lift itself
  // is KeyboardAvoidingView's, which measures the real overlap.
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const showListener = Keyboard.addListener("keyboardDidShow", (event) =>
      setKeyboardHeight(event.endCoordinates.height)
    );
    const hideListener = Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0));
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  // The slide up. It was `entering={SlideInDown}` (a Reanimated layout
  // animation, which measures the panel when it appears); now it is a plain
  // number: 700 = below the screen, 0 = in place. It goes back to 700 while the
  // sheet is hidden, so the next open starts from below.
  const slide = useSharedValue(700);
  useEffect(() => {
    if (shown) {
      slide.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.cubic) });
    } else {
      slide.value = 700;
    }
  }, [shown]);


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

  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.value + slide.value }] }));
  // The dim layer lightens as the panel is pulled down (0 px = full dim, 400 px = gone)
  const dimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dragY.value, [0, 400], [1, 0], "clamp"),
  }));

  return (
    <Modal
      visible={shown}
      transparent // see the screen behind (dimmed)
      animationType="none" // Reanimated does the animation instead
      onRequestClose={close} // Android back button
      statusBarTranslucent
      // Without this the popup's window stops above Android's bottom bar: the dim
      // doesn't reach the bottom (the page shows under the sheet) and the space for
      // the bar (insets.bottom below) is counted twice = a big empty gap
      // (Mikkei's screenshots, 2026-11-06)
      navigationBarTranslucent
    >
      {/* A Modal is its own little window on Android, so gestures need their
          own root here (the one in _layout.tsx doesn't reach inside) */}
      <GestureHandlerRootView style={styles.flex1}>
      {/* The panel moves up by the keyboard's height (0 when it is closed) */}
      <KeyboardAvoidingView behavior="padding" enabled={keyboardHeight > 0} style={styles.flex1}>
        <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
          <Animated.View pointerEvents="none" style={[styles.dim, dimStyle]} />
          {/* Tapping the dim area closes the sheet */}
          <Pressable
            style={styles.flex1}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          />
          {/* The slide-in and the drag are both on the panel inside (one transform) */}
          <View style={styles.panelWrap}>
            <Animated.View style={[styles.panel, { paddingBottom: 10 + (keyboardHeight > 0 ? 0 : insets.bottom) }, dragStyle]}>
              {/* Only the top part drags, so lists and text boxes inside keep working.
                  The Close button is NOT inside the drag area: a tap that drifts
                  8 px up or down used to count as a drag and cancel the press,
                  so Close needed several taps. */}
              <View>
                <GestureDetector gesture={drag}>
                  <View style={styles.dragArea}>
                    <View style={styles.handle} />
                    <Text style={styles.title} accessibilityRole="header">
                      {props.title}
                    </Text>
                  </View>
                </GestureDetector>
                <View style={styles.closeWrap}>
                  <Button title={t("common.close")} color="grey" outline size="small" onPress={close} />
                </View>
              </View>
              {props.scroll ? (
                // keyboardShouldPersistTaps="handled": a tap on a button
                // while the keyboard is open presses the button (not just
                // closes the keyboard)
                <ScrollView
                  style={styles.scroll}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {props.children}
                </ScrollView>
              ) : (
                props.children
              )}
            </Animated.View>
          </View>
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
    },
    dim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: "rgba(0, 0, 0, 0.45)", // the dim layer
    },
    panelWrap: {
      maxHeight: "90%",
      width: "100%",
      maxWidth: MAX_CONTENT_WIDTH, // in the middle of a tablet
      alignSelf: "center",
    },
    // flexShrink: the scroll area gets smaller (instead of spilling out)
    // when the panel has less room because the keyboard is open
    scroll: {
      flexShrink: 1,
    },
    dragArea: {
      paddingTop: 8,
      paddingBottom: 12,
    },
    // Sits on the right of the title row, over the drag area but not part of it
    closeWrap: {
      position: "absolute",
      right: 0,
      top: 24,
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
      width: 64,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.textMuted,
      opacity: 0.55,
      marginBottom: 10,
    },
    title: {
      paddingRight: 96, // room for the Close button
      minHeight: 36,
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.text,
    },
  });
}
