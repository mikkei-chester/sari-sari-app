import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import SarryIcon from "@/components/SarryIcon";
import Sheet from "@/components/Sheet";
import { categoryIcon } from "@/categoryIcon";
import { Product } from "@/db";
import { photoUri } from "@/photos";
import { SnapResult } from "@/snap";
import { fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type SnapResultsProps = {
  // null = sheet closed
  result: SnapResult | null;
  // The button on each row: "Sell 1", "Add", "Open"...
  pickLabel: string;
  onPick: (product: Product) => void;
  onClose: () => void;
  // true = sold-out products can still be picked (to open them, not sell)
  allowSoldOut?: boolean;
};

// After a Snap (the shutter on the camera): the 3 most alike products, each
// with one button. Used by the Scan screen, Scan to sell and Counter Mode.
export default function SnapResults(props: SnapResultsProps) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const result = props.result;

  return (
    <Sheet
      visible={result !== null}
      title={result !== null && !result.sure ? t("snapResults.notSure") : t("snapResults.title")}
      onClose={props.onClose}
    >
      {result !== null
        ? result.choices.map((choice) => (
            <View key={choice.product.id} style={styles.row}>
              {/* The product's photo, or its category's cartoon icon */}
              {choice.product.photo !== null ? (
                <Image source={{ uri: photoUri(choice.product.photo) }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.iconTile]}>
                  <SarryIcon name={categoryIcon(choice.product.category)} size={font(28)} />
                </View>
              )}
              <View style={styles.flex1}>
                <Text style={styles.name} numberOfLines={2}>
                  {choice.product.name}
                </Text>
                <Text style={styles.price}>{formatPeso(choice.product.price)}</Text>
              </View>
              <Button
                title={props.pickLabel}
                color="green"
                size="small"
                disabled={props.allowSoldOut !== true && choice.product.trackStock && choice.product.stock === 0}
                onPress={() => props.onPick(choice.product)}
              />
            </View>
          ))
        : null}
      <Button title={t("snapResults.none")} color="grey" outline style={styles.none} onPress={props.onClose} />
    </Sheet>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.greyBg,
    },
    thumb: {
      width: 56,
      height: 56,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    iconTile: {
      alignItems: "center",
      justifyContent: "center",
    },
    flex1: {
      flex: 1,
    },
    name: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    price: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.green,
      marginTop: 2,
    },
    none: {
      marginTop: 12,
    },
  });
}
