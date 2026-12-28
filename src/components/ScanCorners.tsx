import { ReactNode, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { easeOutStrong } from "@/motion";
import { useTheme } from "@/useTheme";

// The camera's aiming box: 4 corner brackets (white, green once a code is read).
// Both cameras use it (LiveScanner and BarcodeScanner).
//   <ScanCorners width={240} height={170} cornerSize={34} found={found} />
//
// "Lock-on" when a barcode is read (`found` turns true), in ~0.15 s:
//   - the whole box snaps in to 90% (the corners close on the code)
//   - a soft green flash fills the box and fades
// It happens during the 0.3 s the scanner already waits before handing the
// code over, so it never slows a scan. When the camera is ready again
// (`found` back to false) the box opens back to full size.
type ScanCornersProps = {
  width: number;
  height: number;
  cornerSize: number; // how long each bracket is
  found: boolean;
  // Drawn inside the box, under the corners, and it shrinks with them
  // (Train Snap puts the picture Snap looked at here)
  children?: ReactNode;
};

const CORNER_WIDTH = 4; // how thick

export default function ScanCorners(props: ScanCornersProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const flash = useSharedValue(0);

  useEffect(() => {
    if (props.found) {
      scale.value = withTiming(0.9, { duration: 150, easing: easeOutStrong });
      flash.value = withSequence(
        withTiming(0.28, { duration: 70, easing: easeOutStrong }),
        withTiming(0, { duration: 260, easing: easeOutStrong })
      );
    } else {
      scale.value = withTiming(1, { duration: 200, easing: easeOutStrong });
    }
  }, [props.found]);

  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  const color = props.found ? colors.green : colors.white;
  const corner = { width: props.cornerSize, height: props.cornerSize, borderColor: color };
  return (
    <Animated.View style={[{ width: props.width, height: props.height }, boxStyle]}>
      {props.children}
      <Animated.View style={[styles.flash, { backgroundColor: colors.green }, flashStyle]} />
      <View style={[styles.corner, styles.topLeft, corner]} />
      <View style={[styles.corner, styles.topRight, corner]} />
      <View style={[styles.corner, styles.bottomLeft, corner]} />
      <View style={[styles.corner, styles.bottomRight, corner]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flash: {
    ...StyleSheet.absoluteFill,
    borderRadius: 12,
  },
  corner: {
    position: "absolute",
  },
  // Each corner only draws the two borders that make its "L"
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: 12,
  },
});
