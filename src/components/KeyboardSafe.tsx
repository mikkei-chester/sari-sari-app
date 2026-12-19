import { ReactNode } from "react";
import { KeyboardAvoidingView, StyleProp, View, ViewStyle } from "react-native";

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
    // Your `style` goes on the View inside: KeyboardAvoidingView sets its own
    // paddingBottom (0 with no keyboard), so a paddingBottom given to it was
    // lost, and a Cancel button sat under Android's gesture bar.
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={[{ flex: 1 }, props.style]}>{props.children}</View>
    </KeyboardAvoidingView>
  );
}
