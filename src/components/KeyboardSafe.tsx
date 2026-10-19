import { ReactNode } from "react";
import { KeyboardAvoidingView, StyleProp, ViewStyle } from "react-native";

// Wrap a screen that has text boxes in this, so the keyboard doesn't cover them.
//   <KeyboardSafe>
//     ...the screen...
//   </KeyboardSafe>
//
// KeyboardAvoidingView (built into React Native) adds padding at the bottom
// while the keyboard is open: the screen gets shorter by the keyboard's height,
// so a ScrollView/FlatList inside can scroll the box you're typing in into view.
// (The nicer library, react-native-keyboard-controller, doesn't work in Expo Go.)
type KeyboardSafeProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function KeyboardSafe(props: KeyboardSafeProps) {
  return (
    <KeyboardAvoidingView behavior="padding" style={[{ flex: 1 }, props.style]}>
      {props.children}
    </KeyboardAvoidingView>
  );
}
