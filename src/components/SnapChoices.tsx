import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { categoryIcon } from "@/categoryIcon";
import { Product } from "@/db";
import { photoUri } from "@/photos";
import { SnapResult, snapPreviewUri } from "@/snap";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

type SnapChoicesProps = {
  result: SnapResult; // the screen only shows this while it has a result
  onPick: (product: Product) => void;
  onNone: () => void;
  // What tapping the big card does, e.g. "Tap to sell" (the default)
  actionLabel?: string;
  // One line under the big card about learning, e.g. "●●○ 1 more right pick
  // and Snap knows Kopiko" (null / left out = no line)
  hint?: string | null;
};

// After a Snap at the counter, right under the camera: Snap's best guess as
// ONE big card ("Looks like Salt"), one tap = that product. The other 2
// guesses are small chips under it, so a wrong guess is still fixed in 1 tap.
// (Mikkei, 2026-10-29: 3 equal tiles felt cluttered.)
// The Scan screen, which only opens products, uses the SnapResults sheet.
export default function SnapChoices(props: SnapChoicesProps) {
  const { font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  // The small picture Snap looked at, beside its answer
  const [seenUri, setSeenUri] = useState<string | null>(null);
  useEffect(() => {
    setSeenUri(null);
    // Just after the answer is on screen: making the picture must not delay it
    const timer = setTimeout(() => {
      try {
        setSeenUri(snapPreviewUri(props.result));
      } catch (error) {
        console.log("Couldn't show what Snap saw:", error);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [props.result]);

  // Snap saw no item (a person, a chair, the empty counter: it looks more like
  // the "Not an item" photos). Show that instead of guessing a product.
  // This early return comes AFTER the useState / useEffect above on purpose:
  // React needs the same hooks in the same order on every draw.
  if (props.result.nothing) {
    return (
      <View style={styles.box}>
        <View style={styles.titleRow}>
          {seenUri !== null ? (
            <Image source={{ uri: seenUri }} style={styles.seen} accessibilityLabel={t("snapResults.whatSnapSaw")} />
          ) : null}
          <Text style={styles.title} numberOfLines={1}>
            {t("snapResults.nothingTitle")}
          </Text>
          <Pressable onPress={props.onNone} hitSlop={10} accessibilityRole="button" style={styles.noneButton}>
            <Text style={styles.none}>{t("snapResults.tryAgain")}</Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>{t("snapResults.nothingHint")}</Text>
      </View>
    );
  }

  const best = props.result.choices[0];
  const others = props.result.choices.slice(1);
  const bestSoldOut = best.product.trackStock && best.product.stock === 0;
  // Sure: "Looks like Salt". Not sure: "Is this Salt?"
  const title = props.result.sure
    ? t("snapResults.looksLike", { name: best.product.name })
    : t("snapResults.isThis", { name: best.product.name });

  return (
    <View style={styles.box}>
      {/* None beside the title: on its own row it took the customer's list's room */}
      <View style={styles.titleRow}>
        {seenUri !== null ? (
          <Image source={{ uri: seenUri }} style={styles.seen} accessibilityLabel={t("snapResults.whatSnapSaw")} />
        ) : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Pressable onPress={props.onNone} hitSlop={10} accessibilityRole="button" style={styles.noneButton}>
          <Text style={styles.none}>{t("snapResults.none")}</Text>
        </Pressable>
      </View>

      {/* The best guess: one big card */}
      <PressableScale
        style={[styles.card, bestSoldOut ? styles.soldOut : null]}
        // Sold out in the app can still be tapped: the screen then offers to
        // fix the stock and sell, because the item is right there
        onPress={() => props.onPick(best.product)}
        accessibilityLabel={`${best.product.name}, ${formatPeso(best.product.price)}`}
      >
        {best.product.photo !== null ? (
          <Image source={{ uri: photoUri(best.product.photo) }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.iconTile]}>
            <SarryIcon name={categoryIcon(best.product.category)} size={font(30)} />
          </View>
        )}
        <View style={styles.flex1}>
          <Text style={styles.name} numberOfLines={2}>
            {best.product.name}
          </Text>
          <Text style={styles.price} numberOfLines={1} adjustsFontSizeToFit>
            {bestSoldOut ? t("snapResults.soldOut") : formatPeso(best.product.price)}
          </Text>
        </View>
        {bestSoldOut ? null : (
          <View style={styles.action}>
            <Text style={styles.actionText}>{props.actionLabel ?? t("snapResults.tapToSell")}</Text>
          </View>
        )}
      </PressableScale>

      {props.hint !== undefined && props.hint !== null ? <Text style={styles.hint}>{props.hint}</Text> : null}

      {/* The other guesses as small chips, and None */}
      <View style={styles.othersRow}>
        <Text style={styles.notIt}>{t("snapResults.notIt")}</Text>
        {others.map((choice) => {
          const soldOut = choice.product.trackStock && choice.product.stock === 0;
          return (
            <Pressable
              key={choice.product.id}
              style={({ pressed }) => [styles.chip, soldOut ? styles.soldOut : null, pressed ? styles.pressed : null]}
              onPress={() => props.onPick(choice.product)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`${choice.product.name}, ${formatPeso(choice.product.price)}`}
            >
              <Text style={styles.chipText} numberOfLines={1}>
                {choice.product.name} · {soldOut ? t("snapResults.soldOut") : formatPeso(choice.product.price)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    hint: {
      marginTop: 6,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    box: {
      marginTop: 10,
      marginBottom: 6, // never touching the card under it
    },
    seen: {
      width: 32,
      height: 32,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 8,
    },
    title: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    soldOut: {
      opacity: 0.5,
    },
    pressed: {
      opacity: 0.7,
    },
    thumb: {
      width: 64,
      height: 64,
      borderRadius: radius.small,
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
      marginTop: 2,
      fontSize: font(15),
      fontFamily: fonts.money,
      color: colors.green,
    },
    action: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.green,
    },
    actionText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    othersRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 8,
      marginTop: 10,
    },
    notIt: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    noneButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    none: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
  });
}
