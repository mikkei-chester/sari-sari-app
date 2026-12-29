import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { Theme, useStyles } from "@/useTheme";

// The store's green and cream awning, across the top of a screen. The part
// behind the phone's clock and battery is plain green, so those stay readable.
//   <Awning statusBar={insets.top}> ...buttons that sit on it... </Awning>
type AwningProps = {
  statusBar: number; // how tall the phone's own top bar is
  children: ReactNode;
};

const STRIPE_WIDTH = 45; // about this wide; they stretch to fill the screen

export default function Awning(props: AwningProps) {
  const styles = useStyles(makeStyles);
  const { width } = useWindowDimensions();
  const focused = useIsFocused(); // false while another screen is on top of this one
  const count = Math.max(6, Math.round(width / STRIPE_WIDTH));
  // Array.from({ length: 8 }, ...) = make a list of 8 things, one per number
  const stripes = Array.from({ length: count }, (_, index) => index);

  return (
    <View style={styles.awning}>
      {/* White clock and battery while an awning is on screen: the app's usual
          dark ones are hard to read on green. Only while this screen is the one
          showing: Backup can open on top of it, and that page is light. */}
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.roof, { height: props.statusBar }]} />
      <View style={styles.stripes} pointerEvents="none">
        {stripes.map((index) => (
          <View key={index} style={[styles.stripe, index % 2 === 0 ? styles.green : styles.cream]} />
        ))}
      </View>
      <View style={styles.row}>{props.children}</View>
    </View>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    // Above the page, and its round edge hangs 16 px over it
    awning: { zIndex: 2, marginBottom: -16 },
    roof: { backgroundColor: colors.storeGreen },
    stripes: { flexDirection: "row", height: 78 },
    stripe: { flex: 1, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
    green: { backgroundColor: colors.storeGreen },
    cream: { backgroundColor: colors.storeCream },
    row: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 26,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
  });
}
