import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getAllProducts, Product } from "@/db";
import { allIdeas, findIdeas, NameIdea, simple } from "@/nameIdeas";
import { waitForSaves } from "@/pendingSave";
import { fonts } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// The suggestion buttons under the name box (Add Product). Shows nothing
// until something typed fits. `onPick` = a button was tapped.
export default function NameIdeas({ name, onPick }: { name: string; onPick: (idea: NameIdea) => void }) {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);

  // Read the store's items once, when the page opens
  useEffect(() => {
    // After "Save and add next" the last item may still be saving: wait for it
    waitForSaves()
      .then(() => getAllProducts(db))
      .then(setProducts)
      .catch((error) => console.log("Couldn't load the name suggestions:", error));
  }, []);

  // useMemo = make the list again only when the products change, not per letter
  const ideas = useMemo(() => allIdeas(products), [products]);
  const shown = findIdeas(ideas, name);

  // The exact same name is already in the store (easy to do by tapping a
  // suggestion and adding nothing). Only a note: two can be on purpose.
  const typed = simple(name);
  const alreadyThere = typed !== "" && products.some((product) => simple(product.name) === typed);

  return (
    <>
      {shown.length > 0 ? (
        <View style={styles.wrap}>
          {shown.map((idea) => (
            <Pressable
              key={idea.name}
              style={({ pressed }) => [styles.idea, pressed ? styles.ideaPressed : null]}
              onPress={() => onPick(idea)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={t("form.useName", { name: idea.name })}
            >
              <Text style={styles.ideaText} numberOfLines={1}>
                {idea.name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {alreadyThere ? <Text style={styles.note}>{t("form.sameName")}</Text> : null}
    </>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    wrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      paddingTop: 10,
    },
    idea: {
      minHeight: 40, // + hitSlop 4 above and below = 48 to tap
      maxWidth: "100%",
      paddingHorizontal: 14,
      justifyContent: "center",
      borderRadius: 999,
      backgroundColor: colors.greenBg,
    },
    ideaPressed: {
      opacity: 0.6,
    },
    ideaText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text, // green on greenBg is too faint in dark mode
    },
    note: {
      marginTop: 8,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
  });
}
