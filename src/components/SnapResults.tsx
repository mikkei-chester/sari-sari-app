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

// After a Snap on the Scan screen: Snap's best guess first ("Looks like
// Salt", a big row with a filled button), then the other 2 under "Not it?"
// (smaller, outline buttons). Same idea as SnapChoices at the counter.
export default function SnapResults(props: SnapResultsProps) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const result = props.result;
  // Sure: "Looks like Salt". Not sure: "Is this Salt?"
  let title = "";
  // Snap saw no item (a person, a chair, the empty counter): say so, no guesses
  const nothing = result !== null && result.nothing;
  if (nothing) {
    title = t("snapResults.nothingTitle");
  } else if (result !== null && result.choices.length > 0) {
    const name = result.choices[0].product.name;
    title = result.sure ? t("snapResults.looksLike", { name: name }) : t("snapResults.isThis", { name: name });
  }

  return (
    <Sheet visible={result !== null} title={title} onClose={props.onClose}>
      {nothing ? <Text style={styles.nothingHint}>{t("snapResults.nothingHint")}</Text> : null}
      {result !== null && !nothing
        ? result.choices.map((choice, index) => (
            <View key={choice.product.id}>
              {index === 1 ? <Text style={styles.notIt}>{t("snapResults.notIt")}</Text> : null}
              <View style={[styles.row, index === 0 ? styles.bestRow : null]}>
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
                  outline={index > 0}
                  disabled={props.allowSoldOut !== true && choice.product.trackStock && choice.product.stock === 0}
                  onPress={() => props.onPick(choice.product)}
                />
              </View>
            </View>
          ))
        : null}
      <Button
        title={nothing ? t("snapResults.tryAgain") : t("snapResults.none")}
        color="grey"
        outline
        style={styles.none}
        onPress={props.onClose}
      />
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
    bestRow: {
      borderBottomWidth: 0,
    },
    notIt: {
      marginTop: 8,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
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
    nothingHint: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
  });
}
