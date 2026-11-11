import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import Hourglass from "@/components/motion/loaders/Hourglass";
import { Theme, useStyles } from "@/useTheme";

// A small hourglass in the middle of the camera while Snap works on a tap.
//   <SnapBusy active={snapLooking} />   (inside the camera's box)
//
// Snap answers in a fraction of a second, so on its own the hourglass would
// flash and vanish. Once shown it stays at least MIN_MS. This never delays the
// sale: the answer appears at once, only the hourglass stays a little longer.
const MIN_MS = 450;

export default function SnapBusy(props: { active: boolean }) {
  const styles = useStyles(makeStyles);
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (props.active) {
      shownAt.current = Date.now();
      setVisible(true);
      return;
    }
    // Hide after the minimum time (at once if it has already been shown that long)
    const left = Math.max(0, MIN_MS - (Date.now() - shownAt.current));
    const timer = setTimeout(() => setVisible(false), left);
    return () => clearTimeout(timer);
  }, [props.active]);

  if (!visible) {
    return null;
  }
  return (
    <View style={styles.box} pointerEvents="none">
      <View style={styles.badge}>
        <Hourglass size={30} />
      </View>
    </View>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    box: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
    },
    badge: {
      padding: 14,
      borderRadius: 999,
      backgroundColor: colors.card,
      opacity: 0.95,
    },
  });
}
