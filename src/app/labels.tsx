import * as Print from "expo-print";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import SarrySays from "@/components/SarrySays";
import { getAllProducts, getProductByBarcode, getSetting, Product, setProductBarcode } from "@/db";
import { sarryAlert } from "@/dialog";
import { isStoreCode, labelSheetHtml, LabelItem, storeCodeFor } from "@/labels";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/labels": printable labels for products WITHOUT a
// barcode (and ones that already got a label code, to print them again).
// Pick how many of each → one PDF of A4 sheets (24 labels each) to print,
// save or share. Each product gets its own code the first time; scanning a
// label then sells it like any barcode. (/labels?id=5 = only that product.)
export default function LabelsScreen() {
  const db = useSQLiteContext();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string }>();
  const [products, setProducts] = useState<Product[]>([]);
  // false until the first read is done: the "empty" message must never show
  // for a moment before the real list (that looked like a redraw)
  const [loaded, setLoaded] = useState(false);
  // How many labels of each product (by id); 0 = none
  const [copies, setCopies] = useState<Record<number, number>>({});
  // Which button is working right now (null = none). The pressed button says
  // "Making labels…" so you know the phone is busy (it takes 1–3 seconds).
  const [busy, setBusy] = useState<"print" | "share" | null>(null);
  // Room for the phone's own bottom bar under our buttons
  const insets = useSafeAreaInsets();

  async function load() {
    try {
      const all = await getAllProducts(db);
      // No barcode yet, or one of our own label codes
      const list = all.filter((p) => p.barcode === null || p.barcode === "" || isStoreCode(p.barcode));
      setProducts(list);
      // Start with 1 of each (or only the product we came from)
      const only = params.id !== undefined ? Number(params.id) : null;
      const start: Record<number, number> = {};
      for (const p of list) {
        start[p.id] = only === null || p.id === only ? 1 : 0;
      }
      setCopies(start);
    } catch (error) {
      console.log("Couldn't load the products:", error);
    }
    setLoaded(true); // after a failure too: show the screen anyway
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [params.id])
  );

  function change(id: number, by: number) {
    setCopies((current) => ({ ...current, [id]: Math.max(0, Math.min(99, (current[id] ?? 0) + by)) }));
  }

  const total = products.reduce((sum, p) => sum + (copies[p.id] ?? 0), 0);

  // Give every chosen product its code (only the first time), then the list of labels
  async function prepare(): Promise<LabelItem[] | null> {
    const items: LabelItem[] = [];
    for (const p of products) {
      const count = copies[p.id] ?? 0;
      if (count === 0) {
        continue;
      }
      let code = p.barcode;
      if (code === null || code === "") {
        code = storeCodeFor(p.id);
        // Very unlikely, but never give one code to two products
        const other = await getProductByBarcode(db, code);
        if (other !== null && other.id !== p.id) {
          sarryAlert(t("labels.clashTitle"), t("labels.clashText", { name: p.name, other: other.name }));
          return null;
        }
        await setProductBarcode(db, p.id, code);
      }
      for (let i = 0; i < count; i++) {
        items.push({ name: p.name, price: p.price, code: code });
      }
    }
    return items;
  }

  // Print / save as PDF: the phone's own print screen (it has "Save as PDF")
  // share = make the PDF file and open the share menu (Drive, Messenger…)
  async function makeLabels(share: boolean) {
    if (total === 0 || busy !== null) {
      return;
    }
    if (share) {
      setBusy("share");
    } else {
      setBusy("print");
    }
    try {
      const items = await prepare();
      if (items === null) {
        return;
      }
      const html = labelSheetHtml(items, await getSetting(db, "store_name"));
      if (share) {
        const file = await Print.printToFileAsync({ html: html });
        await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: t("labels.shareTitle") });
      } else {
        await Print.printAsync({ html: html });
      }
      await load(); // codes are now saved
    } catch (error) {
      sarryAlert(t("labels.failed"), String(error));
    } finally {
      setBusy(null);
    }
  }

  // Still reading (first moment only): a plain background
  if (!loaded) {
    return <View style={styles.screen} />;
  }

  if (products.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="checkmark-circle-outline" title={t("labels.allHaveBarcodes")} message={t("labels.allHaveBarcodesText")} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<SarrySays pose="receipt" text={t("labels.hint")} />}
        renderItem={({ item }) => {
          const count = copies[item.id] ?? 0;
          return (
            <View style={[styles.row, count === 0 ? styles.rowOff : null]}>
              <View style={styles.flex1}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.sub}>
                  {item.price > 0 ? formatPeso(item.price) : t("priceAsk.setPrice")} · {item.barcode !== null && item.barcode !== "" ? item.barcode : t("labels.newCode")}
                </Text>
              </View>
              <View style={styles.stepper}>
                <Pressable style={styles.stepButton} onPress={() => change(item.id, -1)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("home.less")}>
                  <Icon name="remove" size={font(18)} color={colors.textSoft} />
                </Pressable>
                <Text style={styles.count}>{count}</Text>
                <Pressable style={[styles.stepButton, styles.stepPlus]} onPress={() => change(item.id, 1)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("home.more")}>
                  <Icon name="add" size={font(18)} color={colors.green} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
      {/* The buttons stay at the bottom */}
      <View style={[styles.footer, { paddingBottom: 14 + insets.bottom }]}>
        <Text style={styles.total}>
          {t("labels.total", { count: total, sheets: Math.max(1, Math.ceil(total / 24)) })}
        </Text>
        <Button
          title={busy === "print" ? t("labels.making") : t("labels.print")}
          mIcon="print"
          color="green"
          size="big"
          disabled={total === 0 || busy !== null}
          onPress={() => makeLabels(false)}
        />
        <Button
          title={busy === "share" ? t("labels.making") : t("labels.share")}
          mIcon="share"
          color="blue"
          outline
          disabled={total === 0 || busy !== null}
          onPress={() => makeLabels(true)}
        />
      </View>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 14,
      paddingBottom: 8,
    },
    flex1: {
      flex: 1,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      marginBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    rowOff: {
      opacity: 0.55,
    },
    name: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    sub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    stepper: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    stepButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.greyBg,
    },
    stepPlus: {
      backgroundColor: colors.greenBg,
    },
    count: {
      minWidth: font(22),
      textAlign: "center",
      fontSize: font(16),
      fontFamily: fonts.title,
      color: colors.text,
    },
    footer: {
      gap: 8,
      padding: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    total: {
      textAlign: "center",
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
  });
}
