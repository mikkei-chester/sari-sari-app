import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { cardShadow, colors, radius } from "@/theme";

// A white rounded box with a soft shadow, the building block of every screen.
//   <Card>
//     <Text>Anything inside</Text>
//   </Card>
type CardProps = {
  // `children` = whatever is written BETWEEN <Card> and </Card>.
  // ReactNode = "anything React can show" (text, other components, a list...).
  children: ReactNode;
  style?: StyleProp<ViewStyle>; // extra style from the screen, e.g. a color
};

export default function Card(props: CardProps) {
  return <View style={[styles.card, props.style]}>{props.children}</View>;
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: radius.large,
    backgroundColor: colors.card,
    marginBottom: 12,
    ...cardShadow,
  },
});
