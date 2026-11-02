import { useNavigation } from "expo-router";
import { NavigationAction, usePreventRemove } from "expo-router/react-navigation";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import SnapPhotosCard from "@/components/SnapPhotosCard";
import KeyboardSafe from "@/components/KeyboardSafe";
import { DEFAULT_CATEGORIES, getUsedCategories, LOOSE_CATEGORY, NewProduct } from "@/db";
import { scanOk } from "@/feedback";
import { isStoreCode } from "@/labels";
import { PACK_NAMES } from "@/packs";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { cardShadow, fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

// Props = the settings a screen passes in, like attributes on an HTML tag:
// <ProductForm saveLabel="Save Product" showStock={true} onSave={...} />
type ProductFormProps = {
  // The `?` means optional. Add leaves it out (empty form), Edit passes the product.
  initial?: NewProduct;
  // Optional: a barcode to start with (Add, when opened from the Scan screen)
  startBarcode?: string;
  // Optional: starting values from the Essentials list (Add only)
  startName?: string;
  startCategory?: string;
  startLoose?: boolean; // true = Track stock starts OFF
  // Optional: from the shopping list (what it cost, how many were bought)
  startCost?: string;
  startStock?: string;
  // Edit hides stock: stock only changes through Sell and Restock, so history stays right
  showStock: boolean;
  saveLabel: string;
  // Edit passes the product's id, so Snap photos are saved right away
  productId?: number;
  // The screen decides what saving means (insert or update).
  // The form only calls it after every check passes. `snapFiles` = Snap
  // photos taken in Add Product (no id yet), for the screen to save with it.
  onSave: (product: NewProduct, snapFiles: string[]) => Promise<void>;
};

// One form used by both the Add and Edit screens, so the checks live in one place.
// v9 look: photo box + name/barcode on top, a money card with a live tubo
// line and a "bought by the pack" helper, compact category chips, a compact
// stock card, and the Save button fixed at the bottom of the screen.
export default function ProductForm(props: ProductFormProps) {
  const { colors, font, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  // Room for the phone's own bottom bar under the Save button
  const insets = useSafeAreaInsets();

  // Fill the boxes from `initial` if we got one, otherwise start empty.
  // TextInputs need text, so numbers become strings with String(...)
  const [name, setName] = useState(props.initial ? props.initial.name : props.startName ?? "");
  // Add Product: Snap photos taken before the product exists (file names)
  const [pendingSnap, setPendingSnap] = useState<string[]>([]);
  // Other names, as typed: "yelo, ice tubig" ("" = none)
  const [otherNames, setOtherNames] = useState(
    props.initial && props.initial.otherNames !== null ? props.initial.otherNames : ""
  );
  const [priceText, setPriceText] = useState(props.initial ? String(props.initial.price) : "");
  // Cost (puhunan): empty box = not entered yet (null)
  const [costText, setCostText] = useState(
    props.initial && props.initial.cost !== null ? String(props.initial.cost) : props.startCost ?? ""
  );
  // "Bought by the pack?": open or not, the pack's name ("case"), how many
  // pieces are in it (saved with the product, for restocking by the pack),
  // and the pack price (only to work out the puhunan per piece)
  const initialHasPack = props.initial !== undefined && props.initial.packSize !== null;
  const [packOpen, setPackOpen] = useState(initialHasPack);
  const [packName, setPackName] = useState(
    props.initial !== undefined && props.initial.packName !== null ? props.initial.packName : "case"
  );
  const [packPriceText, setPackPriceText] = useState("");
  // v20: what a WHOLE pack sells for (empty = only sold by the piece)
  const [packSellText, setPackSellText] = useState(
    props.initial !== undefined && props.initial.packPrice !== null ? String(props.initial.packPrice) : ""
  );
  const [packPiecesText, setPackPiecesText] = useState(
    props.initial !== undefined && props.initial.packSize !== null ? String(props.initial.packSize) : ""
  );
  // The chosen category ("" = none)
  const [category, setCategory] = useState(
    props.initial && props.initial.category !== null ? props.initial.category : props.startCategory ?? ""
  );
  // Is the "type a new category" box open?
  const [customOpen, setCustomOpen] = useState(false);
  // The chips to choose from: the ready-made ones + any made before
  const [categoryChoices, setCategoryChoices] = useState<string[]>(DEFAULT_CATEGORIES);

  // Load the categories other products already use, once
  const db = useSQLiteContext();
  useEffect(() => {
    async function loadCategories() {
      try {
        const used = await getUsedCategories(db);
        // Ready-made first, then the own ones that aren't in that list yet
        const extra = used.filter((name) => !DEFAULT_CATEGORIES.includes(name));
        setCategoryChoices([...DEFAULT_CATEGORIES, ...extra]);
      } catch (error) {
        console.log("Couldn't load categories:", error);
      }
    }
    loadCategories();
  }, []);

  // Shows a short note when choosing "Loose items" turned the stock count off
  const [looseNote, setLooseNote] = useState(false);

  // Tap a chip: choose it, or tap the chosen one again to clear it.
  // Choosing "Loose items" also turns "Count the stock" off: Home's Loose chip
  // lists the items that aren't counted, so a loose item should be one of them.
  // (Done here in the tap, not in a useEffect, so it happens only when the
  // owner picks the chip, never just because an old item has that category.)
  function chooseCategory(name: string) {
    const choosing = category !== name;
    setCategory(choosing ? name : "");
    setCustomOpen(false);
    if (choosing && name === LOOSE_CATEGORY && trackStock) {
      setTrackStock(false);
      setLooseNote(true);
    } else {
      setLooseNote(false);
    }
  }

  const [stockText, setStockText] = useState(props.initial ? String(props.initial.stock) : props.startStock ?? "");
  const [lowStockText, setLowStockText] = useState(props.initial ? String(props.initial.lowStockLevel) : "5");
  // Where the barcode box starts: the product's barcode (Edit),
  // or the scanned one (Add from the Scan screen), or empty.
  let firstBarcode = "";
  if (props.initial && props.initial.barcode !== null) {
    firstBarcode = props.initial.barcode;
  } else if (props.startBarcode !== undefined) {
    firstBarcode = props.startBarcode;
  }
  const [barcode, setBarcode] = useState(firstBarcode);
  // On = count the pieces (most products). Off = loose items like ice.
  const [trackStock, setTrackStock] = useState(props.initial ? props.initial.trackStock : props.startLoose !== true);
  // The photo's file name (null = no photo)
  const [photo, setPhoto] = useState<string | null>(props.initial ? props.initial.photo : null);

  // The product's saved photo when the form opened (Edit), or null (Add)
  const savedPhoto = props.initial ? props.initial.photo : null;

  // A photo taken in this form but not saved yet can go straight away.
  // The saved photo is only deleted after Save (by the Edit screen), so
  // leaving the form without saving never loses it.
  function forgetUnsavedPhoto() {
    if (photo !== null && photo !== savedPhoto) {
      deletePhotoFile(photo);
    }
  }

  async function handleTakePhoto() {
    try {
      const fileName = await takeProductPhoto();
      if (fileName !== null) {
        forgetUnsavedPhoto(); // retake: the previous unsaved one isn't needed
        setPhoto(fileName); // saved when the form is saved
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("form.couldntPhoto"), message);
    }
  }

  // Is the camera popup open?
  const [scannerOpen, setScannerOpen] = useState(false);

  // The scanner calls this with the code it read
  function handleScanned(code: string) {
    scanOk();
    setBarcode(code);
    setScannerOpen(false);
  }

  // ─── Worked out while typing ────────────────────────────────────────

  // Tubo each = price − puhunan (only when both are real numbers)
  const priceNumber = parsePeso(priceText);
  const costNumber = parsePeso(costText);
  const hasBoth = !isNaN(priceNumber) && priceNumber > 0 && costText.trim() !== "" && !isNaN(costNumber);
  const tuboEach = hasBoth ? Math.round((priceNumber - costNumber) * 100) / 100 : 0;
  const tuboPercent = hasBoth ? Math.round((tuboEach / priceNumber) * 1000) / 10 : 0;

  // A whole pack's selling price ÷ pieces = what one piece costs in a pack
  const packSellNumber = parsePeso(packSellText);
  const piecesInPack = parseInt(packPiecesText, 10);
  let packSellEach: number | null = null;
  if (!isNaN(packSellNumber) && packSellNumber > 0 && !isNaN(piecesInPack) && piecesInPack >= 2) {
    packSellEach = Math.round((packSellNumber / piecesInPack) * 100) / 100;
  }

  // The pack helper: pack price ÷ pieces = puhunan for one
  const packPrice = parsePeso(packPriceText);
  const packPieces = parseInt(packPiecesText, 10);
  const packEach =
    !isNaN(packPrice) && packPrice > 0 && !isNaN(packPieces) && packPieces > 0
      ? Math.round((packPrice / packPieces) * 100) / 100
      : null;

  // ─── Leaving without saving ─────────────────────────────────────────

  // Everything typed or chosen, as one text. Different from when the form
  // opened = there's something to lose. (useRef keeps the first one.)
  const formNow = JSON.stringify([
    name, otherNames, priceText, costText, category, stockText, lowStockText, barcode, trackStock, photo,
    pendingSnap.length, packOpen, packName, packPriceText, packSellText, packPiecesText,
  ]);
  const formAtStart = useRef(formNow);
  const navigation = useNavigation();
  // True from Save on: going back after saving must not ask
  const [saving, setSaving] = useState(false);
  // Where the user was going, after choosing Discard
  const [leaveAction, setLeaveAction] = useState<NavigationAction | null>(null);
  usePreventRemove(formNow !== formAtStart.current && !saving && leaveAction === null, ({ data }) => {
    sarryAlert(t("form.leaveTitle"), t("form.leaveMessage"), [
      { text: t("form.keepEditing"), style: "cancel" },
      {
        text: t("form.discard"),
        style: "destructive",
        onPress: () => {
          forgetUnsavedPhoto();
          setLeaveAction(data.action);
        },
      },
    ]);
  });
  // Really leave, after the redraw (or usePreventRemove would stop us again)
  useEffect(() => {
    if (leaveAction !== null) {
      navigation.dispatch(leaveAction);
    }
  }, [leaveAction]);

  async function handleSave() {
    // .trim() removes spaces at the start and end, so "   " counts as empty
    const cleanName = name.trim();
    // parseFloat keeps decimals: "12.50" -> 12.5
    const price = parsePeso(priceText);
    // Empty stock box means 0. Loose items: always 0 (not counted)
    let stock = 0;
    if (trackStock && stockText !== "") {
      stock = parseInt(stockText, 10);
    }
    let lowStockLevel = 0;
    if (trackStock) {
      lowStockLevel = parseInt(lowStockText, 10);
    }

    // Check everything before saving. Stop at the first problem.
    if (cleanName === "") {
      sarryAlert(t("form.missingName"), t("form.missingNameMessage"));
      return;
    }
    if (isNaN(price) || price <= 0) {
      sarryAlert(t("form.invalidPrice"), t("form.invalidPriceMessage"));
      return;
    }

    // Cost is optional: empty = null ("not entered"), otherwise 0 or more
    let cost: number | null = null;
    if (costText.trim() !== "") {
      cost = parsePeso(costText);
      if (isNaN(cost) || cost < 0) {
        sarryAlert(t("form.invalidCost"), t("form.invalidCostMessage"));
        return;
      }
    }
    if (isNaN(stock) || stock < 0) {
      sarryAlert(t("form.invalidStock"), t("form.invalidStockMessage"));
      return;
    }
    if (isNaN(lowStockLevel) || lowStockLevel < 0) {
      sarryAlert(t("form.invalidLow"), t("form.invalidLowMessage"));
      return;
    }

    // The pack: saved only with 2 or more pieces in it (empty = no pack)
    let savedPackName: string | null = null;
    let savedPackSize: number | null = null;
    if (trackStock && !isNaN(packPieces) && packPieces >= 2 && packName.trim() !== "") {
      savedPackName = packName.trim().toLowerCase();
      savedPackSize = packPieces;
    }
    // The whole-pack selling price: only with a pack, empty = none
    let savedPackPrice: number | null = null;
    if (savedPackSize !== null && packSellText.trim() !== "") {
      savedPackPrice = parsePeso(packSellText);
      if (isNaN(savedPackPrice) || savedPackPrice <= 0) {
        sarryAlert(t("form.invalidPackSell"), t("form.invalidPackSellMessage"));
        return;
      }
    }

    setSaving(true);
    try {
      await props.onSave({
        name: cleanName,
        price: price,
        stock: stock,
        lowStockLevel: lowStockLevel,
        // Empty box = no barcode (null), not an empty text
        barcode: barcode.trim() === "" ? null : barcode.trim(),
        trackStock: trackStock,
        photo: photo,
        cost: cost,
        category: category.trim() === "" ? null : category.trim(),
        packName: savedPackName,
        packSize: savedPackSize,
        packPrice: savedPackPrice,
        otherNames: cleanOtherNames(otherNames),
      }, pendingSnap);
    } catch (error) {
      setSaving(false); // not saved: leaving asks again
      // `instanceof Error` checks it's a real Error object, so we can show
      // just its message ("This barcode is already on ...") without "Error:" in front
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("form.couldntSave"), message);
    }
  }

  return (
    <KeyboardSafe>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {/* ── Top: photo box + name + barcode ── */}
        <View style={styles.card}>
          <View style={styles.topRow}>
            {/* The photo box: tap to take (or retake) a photo. "Remove photo"
                sits right under it, so it's clear which photo it removes */}
            <View style={styles.photoColumn}>
            <Pressable
              style={[styles.photoBox, photo !== null ? styles.photoBoxFilled : null]}
              onPress={handleTakePhoto}
              accessibilityRole="button"
              accessibilityLabel={photo !== null ? t("form.retake") : t("form.addPhoto")}
            >
              {photo !== null ? (
                <Image source={{ uri: photoUri(photo) }} style={styles.photo} />
              ) : (
                <>
                  <SarryIcon name="camera" size={font(28)} />
                  <Text style={styles.photoText}>{t("form.addPhoto")}</Text>
                </>
              )}
              {photo !== null ? (
                <View style={styles.photoBadge}>
                  <Icon name="photo-camera" size={font(12)} color={colors.white} />
                </View>
              ) : null}
            </Pressable>
            {photo !== null ? (
              <Pressable
                onPress={() => {
                  forgetUnsavedPhoto();
                  setPhoto(null);
                }}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.removePhoto}>{t("form.removePhoto")}</Text>
              </Pressable>
            ) : null}
            </View>

            <View style={styles.flex1}>
              <Text style={styles.label}>{t("form.name")}</Text>
              <TextInput
                style={styles.input}
                placeholder={t("form.namePlaceholder")}
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                accessibilityLabel={t("form.name")}
              />
              <Text style={[styles.label, styles.labelGap]}>{t("form.barcodeOptional")}</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.flex1, styles.inputWithButton]}
                  placeholder={t("form.barcodePlaceholder")}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  value={barcode}
                  onChangeText={setBarcode}
                  accessibilityLabel={t("form.barcode")}
                />
                <Pressable
                  style={styles.scanButton}
                  onPress={() => setScannerOpen(true)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t("form.scan")}
                >
                  <SarryIcon name="scan" size={font(26)} />
                </Pressable>
              </View>
            </View>
          </View>
          {/* Other names: full width under the photo row */}
          <Text style={[styles.label, styles.labelGap]}>{t("form.otherNames")}</Text>
          <TextInput
            style={styles.input}
            placeholder={t("form.otherNamesPlaceholder")}
            placeholderTextColor={colors.textMuted}
            value={otherNames}
            onChangeText={setOtherNames}
            autoCapitalize="none"
            accessibilityLabel={t("form.otherNames")}
          />
          <Text style={styles.otherNamesHint}>{t("form.otherNamesHint")}</Text>
        </View>

        {/* ── Money: selling price, puhunan, the tubo line, the pack helper ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("form.money")}</Text>
          <View style={styles.twoColumns}>
            <View style={styles.flex1}>
              <Text style={styles.label}>{t("form.price")}</Text>
              <View style={styles.moneyBox}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                  style={styles.moneyInput}
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={priceText}
                  onChangeText={setPriceText}
                  accessibilityLabel={t("form.price")}
                />
              </View>
            </View>
            {/* Simple mode: no puhunan box (the saved puhunan stays as it is) */}
            {simpleMode ? null : (
            <View style={styles.flex1}>
              <Text style={styles.label}>{t("form.cost")}</Text>
              <View style={styles.moneyBox}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                  style={styles.moneyInput}
                  placeholder={t("form.costPlaceholder")}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={costText}
                  onChangeText={setCostText}
                  accessibilityLabel={t("form.cost")}
                />
              </View>
            </View>
            )}
          </View>

          {/* Live: how much the store earns on one piece */}
          {hasBoth && !simpleMode ? (
            <Animated.View
              entering={FadeIn.duration(200)}
              style={[styles.tuboPill, { backgroundColor: tuboEach >= 0 ? colors.greenBg : colors.redBg }]}
            >
              <Icon name={tuboEach >= 0 ? "trending-up" : "trending-down"} size={font(16)} color={tuboEach >= 0 ? colors.green : colors.red} />
              <Text style={[styles.tuboText, { color: tuboEach >= 0 ? colors.green : colors.red }]}>
                {tuboEach >= 0
                  ? t("form.tuboEach", { amount: formatPeso(tuboEach), percent: tuboPercent })
                  : t("form.belowCost", { amount: formatPeso(-tuboEach) })}
              </Text>
            </Animated.View>
          ) : null}

          {simpleMode ? null : (
            <View style={styles.helpRow}>
              <Icon name="info-outline" size={font(14)} color={colors.textMuted} />
              <Text style={styles.help}>{t("form.costHelp")}</Text>
            </View>
          )}

          {/* Bought a pack? pack price ÷ pieces = puhunan for one */}
          <Pressable style={styles.packToggle} onPress={() => setPackOpen(!packOpen)} accessibilityRole="button">
            <Icon name="calculate" size={font(16)} color={colors.blue} />
            <Text style={styles.packToggleText}>{t("form.packToggle")}</Text>
            <Icon name={packOpen ? "expand-less" : "expand-more"} size={font(18)} color={colors.blue} />
          </Pressable>
          {packOpen ? (
            <Animated.View entering={FadeIn.duration(200)} style={styles.packBox}>
              {/* What the supplier calls one pack: case, box, dozen... */}
              <Text style={styles.label}>{t("form.packName")}</Text>
              <View style={styles.packNames}>
                {PACK_NAMES.map((name) => (
                  <Pressable
                    key={name}
                    style={[styles.packChip, packName === name ? styles.packChipOn : null]}
                    onPress={() => setPackName(name)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: packName === name }}
                  >
                    <Text style={[styles.packChipText, packName === name ? styles.packChipTextOn : null]}>{name}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.twoColumns}>
                {simpleMode ? null : (
                <View style={styles.flex1}>
                  <Text style={styles.label}>{t("form.packPrice")}</Text>
                  <View style={styles.moneyBox}>
                    <Text style={styles.peso}>₱</Text>
                    <TextInput
                      style={styles.moneyInput}
                      placeholder="150"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      value={packPriceText}
                      onChangeText={setPackPriceText}
                    />
                  </View>
                </View>
                )}
                <View style={styles.flex1}>
                  <Text style={styles.label}>{t("form.packPieces")}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="10"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    value={packPiecesText}
                    onChangeText={setPackPiecesText}
                  />
                </View>
              </View>
              {!isNaN(packPieces) && packPieces >= 2 ? (
                <Text style={styles.packSaved}>
                  {t("form.packSaved", { name: packName, count: packPieces })}
                </Text>
              ) : null}
              {/* Selling a whole pack at once (cigarettes, a tray of eggs) */}
              {!isNaN(packPieces) && packPieces >= 2 ? (
                <View style={styles.packSell}>
                  <Text style={styles.label}>{t("form.packSell", { name: packName })}</Text>
                  <View style={styles.moneyBox}>
                    <Text style={styles.peso}>₱</Text>
                    <TextInput
                      style={styles.moneyInput}
                      placeholder={
                        !isNaN(priceNumber) && priceNumber > 0 ? String(Math.round(priceNumber * packPieces)) : "150"
                      }
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      value={packSellText}
                      onChangeText={setPackSellText}
                      accessibilityLabel={t("form.packSell", { name: packName })}
                    />
                  </View>
                  <Text style={styles.packSaved}>
                    {packSellEach !== null && !isNaN(priceNumber) && priceNumber > 0
                      ? t("form.packSellEach", { each: formatPeso(packSellEach), price: formatPeso(priceNumber) })
                      : t("form.packSellHint", { name: packName })}
                  </Text>
                </View>
              ) : null}
              {packEach !== null && !simpleMode ? (
                <View style={styles.packResultRow}>
                  <Text style={styles.packResult}>{t("form.packResult", { amount: formatPeso(packEach) })}</Text>
                  <Button
                    title={t("form.packUse")}
                    color="blue"
                    size="small"
                    onPress={() => {
                      setCostText(packEach.toFixed(2));
                      setPackOpen(false);
                    }}
                  />
                </View>
              ) : null}
            </Animated.View>
          ) : null}
        </View>

        {/* ── Category: one sideways row of chips ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("form.category")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {categoryChoices.map((name) => (
              <Pressable
                key={name}
                style={[styles.chip, category === name ? styles.chipActive : null]}
                onPress={() => chooseCategory(name)}
                accessibilityRole="button"
                accessibilityState={{ selected: category === name }}
              >
                <Text style={[styles.chipText, category === name ? styles.chipTextActive : null]}>{name}</Text>
              </Pressable>
            ))}
            {/* A category typed in that isn't in the list yet shows as chosen too */}
            {category !== "" && !categoryChoices.includes(category) ? (
              <View style={[styles.chip, styles.chipActive]}>
                <Text style={[styles.chipText, styles.chipTextActive]}>{category}</Text>
              </View>
            ) : null}
            <Pressable style={styles.chip} onPress={() => setCustomOpen(true)} accessibilityRole="button">
              <Text style={styles.chipText}>{t("form.other")}</Text>
            </Pressable>
          </ScrollView>
          {customOpen ? (
            <TextInput
              style={[styles.input, styles.customInput]}
              placeholder={t("form.newCategory")}
              placeholderTextColor={colors.textMuted}
              autoFocus
              value={categoryChoices.includes(category) ? "" : category}
              onChangeText={setCategory}
            />
          ) : null}
          {looseNote ? <Text style={styles.help}>{t("form.looseNote")}</Text> : null}
        </View>

        {/* ── Stock ── */}
        <View style={styles.card}>
          {/* A Switch is an on/off toggle */}
          <View style={styles.switchRow}>
            <View style={styles.flex1}>
              <Text style={styles.cardTitle}>{t("form.trackStock")}</Text>
              <Text style={styles.help}>{t("form.trackStockHint")}</Text>
            </View>
            <Switch
              value={trackStock}
              onValueChange={setTrackStock}
              trackColor={{ true: colors.green, false: colors.disabled }}
              thumbColor={colors.white}
              accessibilityLabel={t("form.trackStock")}
            />
          </View>

          {trackStock ? (
            <>
              <View style={[styles.twoColumns, styles.stockRow]}>
                {/* Only show the stock box when the screen asks for it (Add, not Edit) */}
                {props.showStock ? (
                  <View style={styles.flex1}>
                    <Text style={styles.label}>{t("form.startingStock")}</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="0"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="number-pad"
                      value={stockText}
                      onChangeText={setStockText}
                    />
                  </View>
                ) : null}
                <View style={styles.flex1}>
                  <Text style={styles.label}>{t("form.lowAlert")}</Text>
                  <TextInput
                    style={styles.input}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    value={lowStockText}
                    onChangeText={setLowStockText}
                  />
                </View>
              </View>
              <Text style={styles.help}>{t("form.lowAlertHint")}</Text>
            </>
          ) : null}
        </View>

        {/* ── No factory barcode: photos for Snap (recognized by the camera) ── */}
        {barcode.trim() === "" || isStoreCode(barcode.trim()) ? (
          <SnapPhotosCard
            productId={props.productId ?? null}
            pending={pendingSnap}
            onPendingChange={setPendingSnap}
            style={styles.snapCard}
          />
        ) : null}
      </ScrollView>

      {/* Save stays at the bottom of the screen, always in reach */}
      <View style={[styles.saveBar, { paddingBottom: 10 + insets.bottom }]}>
        <Button title={props.saveLabel} mIcon="check-circle" color="green" size="big" onPress={handleSave} />
      </View>

      {/* A Modal pops up over the whole screen while `visible` is true.
          onRequestClose = the phone's back button closes it. */}
      <Modal visible={scannerOpen} animationType="slide" onRequestClose={() => setScannerOpen(false)}>
        <View style={styles.modal}>
          <BarcodeScanner onScanned={handleScanned} />
          <Button
            title={t("form.cancel")}
            color="grey"
            size="big"
            style={styles.cancelButton}
            onPress={() => setScannerOpen(false)}
          />
        </View>
      </Modal>
    </KeyboardSafe>
  );
}

// Tidy the other names before saving: " Yelo ,, ice tubig " → "yelo, ice tubig".
// Nothing left = null (no other names).
function cleanOtherNames(typed: string): string | null {
  const kept: string[] = [];
  for (const part of typed.split(",")) {
    const word = part.trim().toLowerCase();
    if (word !== "" && !kept.includes(word)) {
      kept.push(word);
    }
  }
  return kept.length > 0 ? kept.join(", ") : null;
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 14,
      paddingBottom: 24,
      gap: 10,
    },
    card: {
      padding: 14,
      borderRadius: radius.large,
      backgroundColor: colors.card,
      ...cardShadow, // a soft shadow instead of a border
    },
    cardTitle: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    flex1: {
      flex: 1,
    },
    topRow: {
      flexDirection: "row",
      gap: 12,
    },
    photoColumn: {
      width: 96,
      alignItems: "center",
    },
    photoBox: {
      width: 96,
      height: 96,
      borderRadius: radius.medium,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.green,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      overflow: "hidden",
    },
    // With a photo: no dashed "add one here" border around it
    photoBoxFilled: {
      borderWidth: 0,
    },
    photo: {
      width: "100%",
      height: "100%",
    },
    photoText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.green,
    },
    photoBadge: {
      position: "absolute",
      right: 6,
      bottom: 6,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: "rgba(0, 0, 0, 0.55)",
      alignItems: "center",
      justifyContent: "center",
    },
    removePhoto: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.red,
      marginTop: 8,
    },
    label: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginBottom: 4,
    },
    labelGap: {
      marginTop: 8,
    },
    snapCard: {
      marginBottom: 0, // the form's gap already spaces the cards
    },
    otherNamesHint: {
      fontSize: font(12),
      color: colors.textMuted,
      marginTop: 4,
    },
    input: {
      minHeight: 42, // grows with Large / Extra large text
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.small + 2,
      paddingHorizontal: 10,
      fontSize: font(15),
      fontFamily: fonts.body,
      color: colors.text,
      backgroundColor: colors.card,
    },
    inputRow: {
      flexDirection: "row",
    },
    inputWithButton: {
      borderTopRightRadius: 0,
      borderBottomRightRadius: 0,
    },
    scanButton: {
      width: 44,
      height: 42,
      borderTopRightRadius: radius.small + 2,
      borderBottomRightRadius: radius.small + 2,
      backgroundColor: colors.greenBg, // soft tint, so the cartoon's green frame shows
      alignItems: "center",
      justifyContent: "center",
    },
    twoColumns: {
      flexDirection: "row",
      gap: 10,
      marginTop: 10,
    },
    moneyBox: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 42, // grows with Large / Extra large text
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.small + 2,
      backgroundColor: colors.card,
    },
    peso: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.textSoft,
      marginRight: 4,
    },
    moneyInput: {
      flex: 1,
      fontSize: font(16),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
      paddingVertical: 0,
    },
    tuboPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginTop: 10,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    tuboText: {
      fontSize: font(12),
      fontFamily: fonts.label,
    },
    helpRow: {
      flexDirection: "row",
      gap: 6,
      marginTop: 10,
    },
    help: {
      flex: 1,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    packToggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginTop: 10,
      paddingVertical: 4,
    },
    packToggleText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    packSell: {
      marginTop: 10,
    },
    packBox: {
      padding: 10,
      marginTop: 4,
      borderRadius: radius.medium,
      backgroundColor: colors.blueBg,
    },
    packNames: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 10,
    },
    packChip: {
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: colors.card,
    },
    packChipOn: {
      backgroundColor: colors.blue,
    },
    packChipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    packChipTextOn: {
      color: colors.white,
    },
    packSaved: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.blue,
      marginTop: 8,
    },
    packResultRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      marginTop: 10,
    },
    packResult: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.blue,
    },
    chipRow: {
      gap: 6,
      paddingTop: 8,
    },
    chip: {
      minHeight: 32, // grows with Large / Extra large text
      paddingHorizontal: 12,
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipActive: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    chipTextActive: {
      color: colors.white,
    },
    customInput: {
      marginTop: 8,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    stockRow: {
      marginBottom: 4,
    },
    saveBar: {
      paddingHorizontal: 14,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    modal: {
      flex: 1,
      backgroundColor: colors.black,
    },
    cancelButton: {
      margin: 16,
      marginBottom: 40,
    },
  });
}
