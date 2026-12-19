import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import { snapPreviewUri } from "@/snap";
import { cardShadow, fonts, radius } from "@/theme";
import { Theme, useStyles } from "@/useTheme";
import { TeachOffer } from "@/useTeachSnap";

type TeachSnapCardProps = {
  offer: TeachOffer;
  onTeach: () => void;
  onNotNow: () => void;
};

// After Snap was wrong and the right item was sold: the picture it looked at
// and "Teach Snap this is Egg?". Shown in the message pill's place. The sale
// is already done, so it never has to be answered.
export default function TeachSnapCard(props: TeachSnapCardProps) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  // The exact picture that would be saved: a hand or a face is easy to see
  const [seenUri, setSeenUri] = useState<string | null>(null);
  useEffect(() => {
    try {
      setSeenUri(snapPreviewUri(props.offer.result));
    } catch (error) {
      console.log("Couldn't show what Snap saw:", error);
    }
  }, [props.offer.result]);

  return (
    <View style={styles.card}>
      {seenUri !== null ? (
        <Image source={{ uri: seenUri }} style={styles.seen} accessibilityLabel={t("snapResults.whatSnapSaw")} />
      ) : (
        <View style={styles.seen} />
      )}
      <View style={styles.flex1}>
        <Text style={styles.title} numberOfLines={2}>
          {t("teachSnap.title", { name: props.offer.product.name })}
        </Text>
        <View style={styles.buttons}>
          <Button title={t("teachSnap.teach")} color="blue" size="small" style={styles.flex1} onPress={props.onTeach} />
          <Button
            title={t("teachSnap.notNow")}
            color="grey"
            outline
            size="small"
            style={styles.flex1}
            onPress={props.onNotNow}
          />
        </View>
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginTop: 10,
      marginBottom: 6,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    seen: {
      width: 72,
      height: 72,
      borderRadius: radius.small,
      backgroundColor: colors.greyBg,
    },
    flex1: {
      flex: 1,
    },
    title: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    buttons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 8,
    },
  });
}
