import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, FlatList, Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import Input from "@/components/Input";
import ProductPicker, { PickedItem } from "@/components/ProductPicker";
import Sheet from "@/components/Sheet";
import Toast from "@/components/Toast";
import {
  addLowStockToList,
  addShoppingItem,
  clearBoughtShopping,
  deleteShoppingItem,
  getAllProducts,
  getShoppingList,
  restockBoughtShopping,
  setShoppingChecked,
  setShoppingQuantity,
  ShoppingItem,
} from "@/db";
import { localDateText } from "@/dates";
import { photoUri } from "@/photos";
import { fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/shopping-list" (Home → Shopping tile):
// what to buy from the supplier. One tap adds everything that's running low
// (with how many to buy), or add things yourself. Tick items while buying;
// a restock (the delivery) ticks the product by itself, and "Add bought
// items to stock" restocks everything ticked at once.
export default function ShoppingListScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [items, setItems] = useState<ShoppingItem[]>([]);
  // How many products are running low and NOT on the list yet
  const [lowNotListed, setLowNotListed] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  // "Add item": the sheet, the product picker, and the typed-in item
  const [addOpen, setAddOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");

  async function load() {
    try {
      const list = await getShoppingList(db);
      setItems(list);
      // Low products that aren't on the list (not bought) yet
      const products = await getAllProducts(db);
      const listed = list.filter((item) => !item.checked && item.productId !== null).map((item) => item.productId);
      const low = products.filter(
        (p) => p.trackStock && p.stock <= p.lowStockLevel && !listed.includes(p.id)
      );
      setLowNotListed(low.length);
    } catch (error) {
      console.log("Couldn't load the shopping list:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function handleAddLow() {
    try {
      const added = await addLowStockToList(db);
      await load();
      setToast(added > 0 ? t("shopping.addedLow", { count: added }) : t("shopping.addLowNone"));
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  async function toggle(item: ShoppingItem) {
    try {
      await setShoppingChecked(db, item.id, !item.checked);
      await load();
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  async function changeQuantity(item: ShoppingItem, by: number) {
    try {
      await setShoppingQuantity(db, item.id, item.quantity + by);
      await load();
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  function confirmDelete(item: ShoppingItem) {
    Alert.alert(t("shopping.deleteTitle"), item.name, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          await deleteShoppingItem(db, item.id);
          await load();
        },
      },
    ]);
  }

  // Products chosen in the picker → on the list with their quantities
  async function handlePicked(picked: PickedItem[]) {
    setPickerOpen(false);
    setAddOpen(false);
    try {
      for (const item of picked) {
        await addShoppingItem(db, item.product.name, item.quantity, item.product.id);
      }
      await load();
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  // Something typed by hand (a new thing the store doesn't sell yet)
  async function handleAddTyped() {
    const name = newName.trim();
    const quantity = parseInt(newQuantity, 10);
    if (name === "") {
      Alert.alert(t("shopping.missing"));
      return;
    }
    try {
      await addShoppingItem(db, name, isNaN(quantity) || quantity < 1 ? 1 : quantity, null);
      setNewName("");
      setNewQuantity("1");
      setAddOpen(false);
      await load();
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  async function handleStockBought() {
    try {
      const count = await restockBoughtShopping(db);
      await load();
      setToast(t("shopping.stockedDone", { count: count }));
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  function confirmClear() {
    Alert.alert(t("shopping.clearTitle"), t("shopping.clearMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("shopping.clearBought"),
        style: "destructive",
        onPress: async () => {
          await clearBoughtShopping(db);
          await load();
        },
      },
    ]);
  }

  // Send the list as text (Messenger, SMS, to whoever goes to the supplier)
  async function handleShare() {
    const lines = items.map((item) => `${item.checked ? "☑" : "☐"} ${item.name} × ${item.quantity}`);
    try {
      await Share.share({
        message: `${t("shopping.shareTitle", { date: localDateText(new Date()) })}\n\n${lines.join("\n")}`,
      });
    } catch (error) {
      Alert.alert(String(error));
    }
  }

  // The numbers for the top card
  const toBuy = items.filter((item) => !item.checked);
  let estimate = 0;
  for (const item of toBuy) {
    if (item.cost !== null) {
      estimate = estimate + item.cost * item.quantity;
    }
  }
  const boughtNotStocked = items.filter((item) => item.checked && !item.stocked && item.productId !== null);
  const boughtCount = items.filter((item) => item.checked).length;

  const header = (
    <View>
      {/* The top card: how much is left to buy, about how much it costs */}
      <Gradient tone="green" style={styles.topCard}>
        <View style={styles.topRow}>
          <View style={styles.topIcon}>
            <Icon name="shopping-cart" size={font(22)} color={colors.white} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.topLabel}>{t("shopping.toBuy")}</Text>
            <Text style={styles.topValue}>{t("shopping.itemsLeft", { count: toBuy.length })}</Text>
            {estimate > 0 ? (
              <Text style={styles.topSub}>{t("shopping.estimate", { amount: formatPeso(estimate) })}</Text>
            ) : null}
          </View>
        </View>
      </Gradient>

      <View style={styles.actions}>
        <Button
          title={lowNotListed > 0 ? t("shopping.addLow", { count: lowNotListed }) : t("shopping.addLowNone")}
          mIcon="auto-awesome"
          color="orange"
          outline
          disabled={lowNotListed === 0}
          style={styles.flex1}
          onPress={handleAddLow}
        />
        <Button title={t("shopping.addItem")} mIcon="add" color="green" style={styles.flex1} onPress={() => setAddOpen(true)} />
      </View>
    </View>
  );

  const footer =
    items.length > 0 ? (
      <View style={styles.footer}>
        {boughtNotStocked.length > 0 ? (
          <Button
            title={t("shopping.stockBought", { count: boughtNotStocked.length })}
            mIcon="inventory"
            color="green"
            size="big"
            onPress={handleStockBought}
          />
        ) : null}
        <View style={styles.actions}>
          <Button title={t("shopping.share")} mIcon="share" color="blue" outline style={styles.flex1} onPress={handleShare} />
          {boughtCount > 0 ? (
            <Button
              title={t("shopping.clearBought")}
              mIcon="delete-sweep"
              color="grey"
              outline
              style={styles.flex1}
              onPress={confirmClear}
            />
          ) : null}
        </View>
      </View>
    ) : null;

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          <EmptyState icon="cart-outline" title={t("shopping.empty")} message={t("shopping.emptyMessage")} />
        }
        renderItem={({ item, index }) => (
          // LinearTransition: when a row moves (ticked items go down), it slides
          <Animated.View
            entering={FadeInDown.delay(Math.min(index, 8) * 30).duration(240)}
            layout={LinearTransition.duration(220)}
          >
            <View style={[styles.row, item.checked ? styles.rowChecked : null]}>
              {/* The tick */}
              <Pressable
                onPress={() => toggle(item)}
                hitSlop={10}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.checked }}
                accessibilityLabel={item.name}
              >
                <Icon
                  name={item.checked ? "check-circle" : "radio-button-unchecked"}
                  size={font(26)}
                  color={item.checked ? colors.green : colors.border}
                />
              </Pressable>

              {item.photo !== null ? (
                <Image source={{ uri: photoUri(item.photo) }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]}>
                  <Icon name={item.productId === null ? "add-shopping-cart" : "inventory-2"} size={font(18)} color={colors.textMuted} />
                </View>
              )}

              <Pressable style={styles.flex1} onLongPress={() => confirmDelete(item)} onPress={() => toggle(item)}>
                <Text style={[styles.name, item.checked ? styles.nameChecked : null]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.sub, item.stocked ? styles.subStocked : null]} numberOfLines={1}>
                  {item.stocked
                    ? t("shopping.inStock")
                    : item.stock !== null
                      ? t("shopping.onShelf", { count: item.stock })
                      : t("shopping.newItem")}
                </Text>
              </Pressable>

              {/* How many to buy */}
              {!item.checked ? (
                <View style={styles.stepper}>
                  <Pressable style={styles.stepButton} onPress={() => changeQuantity(item, -1)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("home.less")}>
                    <Icon name="remove" size={font(16)} color={colors.textSoft} />
                  </Pressable>
                  <Text style={styles.quantity}>{item.quantity}</Text>
                  <Pressable style={[styles.stepButton, styles.stepPlus]} onPress={() => changeQuantity(item, 1)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("home.more")}>
                    <Icon name="add" size={font(16)} color={colors.green} />
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.quantityDone}>× {item.quantity}</Text>
              )}
              <Pressable onPress={() => confirmDelete(item)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("common.delete")}>
                <Icon name="close" size={font(18)} color={colors.textMuted} />
              </Pressable>
            </View>
          </Animated.View>
        )}
      />

      {/* Add item: choose products, or type something new */}
      <Sheet visible={addOpen} title={t("shopping.addItem")} onClose={() => setAddOpen(false)}>
        <Button
          title={t("shopping.addProducts")}
          mIcon="inventory-2"
          color="green"
          size="big"
          onPress={() => setPickerOpen(true)}
        />
        <Text style={styles.orText}>{t("shopping.orType")}</Text>
        <View style={styles.actions}>
          <Input
            label={t("shopping.whatToBuy")}
            placeholder={t("shopping.whatPlaceholder")}
            value={newName}
            onChangeText={setNewName}
            containerStyle={styles.flex1}
          />
          <Input
            label={t("shopping.howMany")}
            keyboardType="number-pad"
            value={newQuantity}
            onChangeText={setNewQuantity}
            containerStyle={styles.quantityInput}
          />
        </View>
        <Button title={t("shopping.add")} mIcon="playlist-add" color="green" outline style={styles.gapTop} onPress={handleAddTyped} />
      </Sheet>

      <ProductPicker
        visible={pickerOpen}
        mode="restock"
        title={t("shopping.pickTitle")}
        confirmLabel={t("shopping.pickConfirm")}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
      <Toast message={toast} onHide={() => setToast(null)} />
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
      paddingBottom: 32,
    },
    flex1: {
      flex: 1,
    },
    gapTop: {
      marginTop: 10,
    },
    topCard: {
      padding: 16,
      borderRadius: radius.large + 2,
      marginBottom: 12,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    topIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: "rgba(255, 255, 255, 0.18)",
      alignItems: "center",
      justifyContent: "center",
    },
    topLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: colors.white,
      opacity: 0.85,
    },
    topValue: {
      fontSize: font(20),
      fontFamily: fonts.title,
      color: colors.white,
    },
    topSub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.85,
    },
    actions: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      marginBottom: 8,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    rowChecked: {
      backgroundColor: colors.greyBg,
      borderColor: colors.greyBg,
    },
    thumb: {
      width: 40,
      height: 40,
      borderRadius: 10,
    },
    thumbEmpty: {
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    name: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    nameChecked: {
      textDecorationLine: "line-through",
      color: colors.textMuted,
    },
    sub: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 1,
    },
    subStocked: {
      color: colors.green,
      fontFamily: fonts.label,
    },
    stepper: {
      flexDirection: "row",
      alignItems: "center",
    },
    stepButton: {
      width: 28,
      height: 28,
      borderRadius: 8,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
    },
    stepPlus: {
      backgroundColor: colors.greenBg,
    },
    quantity: {
      minWidth: 26,
      textAlign: "center",
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    quantityDone: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textMuted,
    },
    footer: {
      marginTop: 8,
      gap: 10,
    },
    orText: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginVertical: 10,
    },
    quantityInput: {
      width: 90,
    },
  });
}
