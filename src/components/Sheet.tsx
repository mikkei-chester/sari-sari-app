import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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

export default function Sheet(props: SheetProps) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // Room for the phone's own bottom bar (◁ ○ □), see the Safe area note
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={props.visible}
      transparent // see the screen behind (dimmed)
      animationType="none" // Reanimated does the animation instead
      onRequestClose={props.onClose} // Android back button
      statusBarTranslucent
    >
      {/* KeyboardAvoidingView: the panel moves up when the keyboard opens */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex1}>
        <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
          {/* Tapping the dim area closes the sheet */}
          <Pressable
            style={styles.flex1}
            onPress={props.onClose}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          />
          <Animated.View
            entering={SlideInDown.duration(250)}
            style={[styles.panel, { paddingBottom: 16 + insets.bottom }]}
          >
            <View style={styles.handle} />
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">
                {props.title}
              </Text>
              <Button title={t("common.close")} color="grey" outline size="small" onPress={props.onClose} />
            </View>
            {props.children}
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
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
    panel: {
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
      paddingHorizontal: 16,
      paddingTop: 8,
      maxHeight: "90%",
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
