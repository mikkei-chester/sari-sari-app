import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import PressableScale from "@/components/PressableScale";
import { cardShadow, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// A soft rounded box (white in light mode, dark grey in dark mode),
// the building block of every screen.
//   <Card>
//     <Text>Anything inside</Text>
//   </Card>
// With onPress, the whole card can be tapped (and shrinks a little when pressed).
type CardProps = {
  // `children` = whatever is written BETWEEN <Card> and </Card>.
  // ReactNode = "anything React can show" (text, other components, a list...).
  children: ReactNode;
  style?: StyleProp<ViewStyle>; // extra style from the screen, e.g. a color
  onPress?: () => void;
  accessibilityLabel?: string; // for a tappable card: what a screen reader says
};

export default function Card(props: CardProps) {
  const styles = useStyles(makeStyles);

  if (props.onPress !== undefined) {
    return (
      <PressableScale
        onPress={props.onPress}
        accessibilityLabel={props.accessibilityLabel}
        style={[styles.card, props.style]}
      >
        {props.children}
      </PressableScale>
    );
  }
  return <View style={[styles.card, props.style]}>{props.children}</View>;
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    card: {
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      borderWidth: 1, // a thin outline keeps the edge crisp (Stitch design)
      borderColor: colors.border,
      marginBottom: 10,
      ...cardShadow,
    },
  });
}
