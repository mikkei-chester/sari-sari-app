import { Image, StyleSheet, Text, View } from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";

import CheckDraw from "@/components/CheckDraw";
import SarryIcon from "@/components/SarryIcon";
import { categoryIcon } from "@/categoryIcon";
import { Product } from "@/db";
import { easeOutStrong, popIn } from "@/motion";
import { photoUri } from "@/photos";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type SoldMarkProps = {
  product: Product;
};

// What the resting camera shows right after a sale: WHAT was sold (its photo
// or category icon and name) with a ✓, so a wrong item is seen at a glance.
// It's seen many times a day, so its motion is short and never slows the next
// scan (the camera is ready again whatever it's doing):
//   - the card rises 10 px into place and fades in (180 ms)
//   - the green ✓ badge pops in, and its check draws itself (0.3 s)
// With "Remove animations" on, it's simply there.
const riseIn = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 10 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }], easing: easeOutStrong },
}).duration(180);
export default function SoldMark(props: SoldMarkProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <Animated.View entering={riseIn} style={styles.box}>
      <View style={styles.picture}>
        {props.product.photo !== null ? (
          <Image source={{ uri: photoUri(props.product.photo) }} style={styles.photo} />
        ) : (
          <SarryIcon name={categoryIcon(props.product.category)} size={36} />
        )}
        <Animated.View entering={popIn} style={styles.check}>
          <CheckDraw size={20} color={colors.white} ring={false} />
        </Animated.View>
      </View>
      <Text style={[styles.name, { fontSize: font(15) }]} numberOfLines={1}>
        {props.product.name}
      </Text>
    </Animated.View>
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
