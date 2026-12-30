import { Image, StyleSheet, Text, View } from "react-native";

import { isGoldBadge, LOCKED_BADGE_IMAGES, STREAK_BADGE_IMAGES } from "@/streakBadges";
import { fonts } from "@/theme";

// One streak badge: the painting with the day number on its blank plate.
// Used on the streak page and in the celebration.
export default function StreakBadge(props: { milestone: number; earned: boolean; size: number }) {
  const gold = isGoldBadge(props.milestone);
  const picture = props.earned ? STREAK_BADGE_IMAGES[props.milestone] : LOCKED_BADGE_IMAGES[props.milestone];
  // White digits only on an earned green plate; gold and grey take dark ones
  const whiteNumber = props.earned && !gold;

  return (
    <View style={{ width: props.size, height: props.size }}>
      <Image source={picture} style={styles.picture} resizeMode="contain" />
      {/* The green paintings (and their grey copies) have the plate 1% lower */}
      <View style={[styles.plate, !gold && styles.lowerPlate]}>
        {/* The digits grow with the picture, not with the text size setting:
            the screen reader gets the full words from whoever shows the badge */}
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.number, whiteNumber && styles.whiteNumber, { fontSize: props.size * 0.23 }]}
        >
          {props.milestone}
        </Text>
      </View>
    </View>
  );
}

// Fixed colors on purpose: the number sits on the painting, which looks the
// same in light and dark mode
const styles = StyleSheet.create({
  picture: {
    width: "100%",
    height: "100%",
  },
  plate: {
    position: "absolute",
    width: "100%",
    // Center the text box at 81% of the painting, above the darker bottom lip.
    top: "66%",
    height: "30%",
    justifyContent: "center",
  },
  lowerPlate: {
    top: "67%",
  },
  number: {
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    fontFamily: fonts.title,
    color: "#2B1F1A",
  },
  whiteNumber: {
    color: "#FFFFFF",
  },
});
