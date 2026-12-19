import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";

import { DOTS_FULL } from "@/trainSnap";
import { useTheme } from "@/useTheme";

type SideDotsProps = {
  dots: number; // sides proven, 0 to DOTS_FULL
  size?: number; // default 12
  color?: string; // default green
};

// Train Snap's ●●○: one dot for each side of an item Snap got right
export default function SideDots(props: SideDotsProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const size = props.size ?? 12;
  const color = props.color ?? colors.green;
  // [0, 1, 2]: one number for each dot to draw
  const places = Array.from({ length: DOTS_FULL }, (_, index) => index);

  return (
    <View
      style={styles.row}
      accessible={true}
      accessibilityLabel={t("trainSnap.dots", { count: props.dots, total: DOTS_FULL })}
    >
      {places.map((place) => (
        <View
          key={place}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: color,
            backgroundColor: place < props.dots ? color : "transparent",
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 4,
  },
});
