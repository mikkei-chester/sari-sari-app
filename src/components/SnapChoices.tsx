import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { categoryIcon } from "@/categoryIcon";
import { Product } from "@/db";
import { photoUri } from "@/photos";
import { SnapResult } from "@/snap";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type SnapChoicesProps = {
  result: SnapResult; // the screen only shows this while it has a result
  onPick: (product: Product) => void;
  onNone: () => void;
};

// After a Snap at the counter: the 3 most alike products as 3 big tiles
// right under the camera. One tap on a tile = that product (the screen
// sells it). Faster than a sheet: nothing slides in, nothing to close.
// (The Scan screen, which only opens products, uses the SnapResults sheet.)
export default function SnapChoices(props: SnapChoicesProps) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  return (
    <View style={styles.box}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{props.result.sure ? t("snapResults.tapIt") : t("snapResults.notSure")}</Text>
        <Pressable onPress={props.onNone} hitSlop={10} accessibilityRole="button">
          <Text style={styles.none}>{t("snapResults.none")}</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        {props.result.choices.map((choice) => {
          const soldOut = choice.product.trackStock && choice.product.stock === 0;
          return (
            <PressableScale
              key={choice.product.id}
              style={[styles.tile, soldOut ? styles.soldOut : null]}
              onPress={() => props.onPick(choice.product)}
              disabled={soldOut}
              accessibilityLabel={`${choice.product.name}, ${formatPeso(choice.product.price)}`}
            >
              {/* The product's photo, or its category's cartoon icon */}
              {choice.product.photo !== null ? (
                <Image source={{ uri: photoUri(choice.product.photo) }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.iconTile]}>
                  <SarryIcon name={categoryIcon(choice.product.category)} size={font(30)} />
                </View>
              )}
              <Text style={styles.name} numberOfLines={2}>
                {choice.product.name}
              </Text>
              <Text style={styles.price} numberOfLines={1} adjustsFontSizeToFit>
                {soldOut ? t("snapResults.soldOut") : formatPeso(choice.product.price)}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    box: {
      marginTop: 10,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    title: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    none: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    row: {
      flexDirection: "row",
      gap: 8,
    },
    tile: {
      flex: 1, // 3 equal tiles across
      padding: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      alignItems: "center",
      ...cardShadow,
    },
    soldOut: {
      opacity: 0.5,
    },
    thumb: {
      width: "100%",
      aspectRatio: 1, // square, as wide as the tile
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
    },
    iconTile: {
      alignItems: "center",
      justifyContent: "center",
    },
    name: {
      marginTop: 6,
      fontSize: font(13),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
      textAlign: "center",
      minHeight: font(13) * 2.6, // room for 2 lines, so the 3 tiles line up
    },
    price: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
    },
  });
}
