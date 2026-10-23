import { Image, StyleSheet, Text, View } from "react-native";

import { fonts } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// The "Sarry" logo (Direction 2, 2026-10-23): a small tilted green price tag
// with a ₱ on it, then the word "Sarry" in the app's title font.
// The tag is a picture (assets/images/sarry-tag.png, made by
// scripts/make-logo-files.py) because a real see-through hole can't be drawn
// with plain boxes; the word is real text, so it stays sharp and themed.
type LogoProps = {
  size?: number; // the height of the letters, in pixels (default 24)
};

// The tag picture is 320 × 256 (a little room around the tilted tag)
const TAG_RATIO = 320 / 256;

export default function Logo(props: LogoProps) {
  const styles = useStyles(makeStyles);
  const size = props.size ?? 24;
  const tagHeight = size * 1.7;

  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="Sarry">
      <Image
        source={require("../../assets/images/sarry-tag.png")}
        style={{ width: tagHeight * TAG_RATIO, height: tagHeight, marginRight: -size * 0.15 }}
        resizeMode="contain"
      />
      <Text style={[styles.word, { fontSize: size * 1.15 }]}>Sarry</Text>
    </View>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
    },
    word: {
      fontFamily: fonts.title,
      color: colors.green,
      letterSpacing: -0.3,
      includeFontPadding: false, // Android: no extra space above/below the letters
    },
  });
}
