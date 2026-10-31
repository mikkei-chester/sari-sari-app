import { Image, StyleSheet, Text, View } from "react-native";

import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import { categoryIcon } from "@/categoryIcon";
import { Product } from "@/db";
import { photoUri } from "@/photos";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type SoldMarkProps = {
  product: Product;
};

// What the resting camera shows right after a sale: WHAT was sold (its photo
// or category icon and name) with a ✓, so a wrong item is seen at a glance.
// No animation: it's seen many times a day and must never slow the next scan.
export default function SoldMark(props: SoldMarkProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.box}>
      <View style={styles.picture}>
        {props.product.photo !== null ? (
          <Image source={{ uri: photoUri(props.product.photo) }} style={styles.photo} />
        ) : (
          <SarryIcon name={categoryIcon(props.product.category)} size={36} />
        )}
        <View style={styles.check}>
          <Icon name="check" size={16} color={colors.white} />
        </View>
      </View>
      <Text style={[styles.name, { fontSize: font(15) }]} numberOfLines={1}>
        {props.product.name}
      </Text>
    </View>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    box: {
      alignItems: "center",
      alignSelf: "stretch",
      paddingHorizontal: 16,
    },
    picture: {
      width: 60,
      height: 60,
      borderRadius: radius.medium,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
    },
    photo: {
      width: 60,
      height: 60,
      borderRadius: radius.medium,
    },
    check: {
      position: "absolute",
      right: -6,
      bottom: -6,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
    },
    name: {
      marginTop: 10,
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
  });
}
