import { StyleSheet, Text, View } from "react-native";

import { Theme, useStyles, useTheme } from "@/useTheme";

// The "Sarry" logo (choice B): the S is a green PRICE TAG, then "arry".
// Built only from Views (boxes) and Text, no picture files:
//   - the tag's body: a green box with rounded right corners
//   - the pointed end: a green square turned 45° (a diamond), half hidden under the body
//   - the hole: a small white circle on the point
//   - the string: a thin yellow line going out of the hole
//   - a white "S" on the tag
type LogoProps = {
  size?: number; // the height of the letters, in pixels (default 24)
};

export default function Logo(props: LogoProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const size = props.size ?? 24;

  // Every measurement follows `size`, so the logo looks the same at any size
  const tagHeight = size * 1.35;
  const bodyWidth = size * 1.05;
  const diamond = tagHeight / Math.SQRT2; // a square this big, turned 45°, is exactly tagHeight tall
  const pointWidth = tagHeight / 2; // how far the point sticks out to the left
  const hole = size * 0.22;

  return (
    <View style={styles.row}>
      {/* The tag: a box as wide as point + body */}
      {/* marginLeft: room for the string, which sticks out to the left */}
      <View style={{ width: pointWidth + bodyWidth, height: tagHeight, marginLeft: size * 0.5 }}>
        {/* The pointed end (a diamond centered on the body's left edge) */}
        <View
          style={[
            styles.green,
            {
              position: "absolute",
              width: diamond,
              height: diamond,
              left: pointWidth - diamond / 2,
              top: tagHeight / 2 - diamond / 2,
              borderRadius: size * 0.12,
              transform: [{ rotate: "45deg" }], // turn the square into a diamond
            },
          ]}
        />
        {/* The body, with the S on it */}
        <View
          style={[
            styles.green,
            styles.body,
            {
              left: pointWidth,
              width: bodyWidth,
              height: tagHeight,
              borderTopRightRadius: size * 0.3,
              borderBottomRightRadius: size * 0.3,
            },
          ]}
        >
          <Text style={[styles.tagLetter, { fontSize: size * 1.05 }]}>S</Text>
        </View>
        {/* The string: a thin yellow line going up-left from the hole */}
        <View
          style={{
            position: "absolute",
            width: size * 0.65,
            height: size * 0.09,
            borderRadius: size,
            backgroundColor: colors.yellow,
            left: pointWidth * 0.55 - size * 0.62,
            top: tagHeight / 2 - size * 0.42,
            transform: [{ rotate: "35deg" }],
          }}
        />
        {/* The punched hole */}
        <View
          style={{
            position: "absolute",
            width: hole,
            height: hole,
            borderRadius: hole / 2,
            backgroundColor: colors.background,
            left: pointWidth * 0.55 - hole / 2,
            top: tagHeight / 2 - hole / 2,
          }}
        />
      </View>

      {/* The rest of the word */}
      <Text style={[styles.word, { fontSize: size * 1.05, marginLeft: size * 0.08 }]}>arry</Text>
    </View>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
    },
    green: {
      backgroundColor: colors.green,
    },
    body: {
      position: "absolute",
      top: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    tagLetter: {
      color: colors.white,
      fontWeight: "900", // the boldest
      includeFontPadding: false, // Android: no extra space above/below the letter
    },
    word: {
      color: colors.green,
      fontWeight: "900",
      letterSpacing: -0.5,
      includeFontPadding: false,
    },
  });
}
