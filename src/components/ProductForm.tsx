import Ionicons from "@expo/vector-icons/Ionicons";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import BarcodeScanner from "@/components/BarcodeScanner";
import Button from "@/components/Button";
import Card from "@/components/Card";
import KeyboardSafe from "@/components/KeyboardSafe";
import { DEFAULT_CATEGORIES, getUsedCategories, NewProduct } from "@/db";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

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
  // Edit hides stock: stock only changes through Sell and Restock, so history stays right
  showStock: boolean;
  saveLabel: string;
  // The screen decides what saving means (insert or update).
  // The form only calls it after every check passes.
  onSave: (product: NewProduct) => Promise<void>;
};

// One form used by both the Add and Edit screens, so the checks live in one place.
export default function ProductForm(props: ProductFormProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  // Fill the boxes from `initial` if we got one, otherwise start empty.
  // TextInputs need text, so numbers become strings with String(...)
  const [name, setName] = useState(
    props.initial ? props.initial.name : props.startName ?? ""
  );
  const [priceText, setPriceText] = useState(
    props.initial ? String(props.initial.price) : ""
  );
  // Cost (puhunan): empty box = not entered yet (null)
  const [costText, setCostText] = useState(
    props.initial && props.initial.cost !== null ? String(props.initial.cost) : ""
  );
  // The chosen category ("" = none)
  const [category, setCategory] = useState(
    props.initial && props.initial.category !== null
      ? props.initial.category
      : props.startCategory ?? ""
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

  // Tap a chip: choose it, or tap the chosen one again to clear it
  function chooseCategory(name: string) {
    setCategory(category === name ? "" : name);
    setCustomOpen(false);
  }

  const [stockText, setStockText] = useState(
    props.initial ? String(props.initial.stock) : ""
  );
  const [lowStockText, setLowStockText] = useState(
    props.initial ? String(props.initial.lowStockLevel) : "5"
  );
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
  const [trackStock, setTrackStock] = useState(
    props.initial ? props.initial.trackStock : props.startLoose !== true
  );
  // The photo's file name (null = no photo)
  const [photo, setPhoto] = useState<string | null>(
    props.initial ? props.initial.photo : null
  );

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
      Alert.alert("Couldn't take a photo", message);
    }
  }

  // Is the camera popup open?
  const [scannerOpen, setScannerOpen] = useState(false);

  // The scanner calls this with the code it read
  function handleScanned(code: string) {
    setBarcode(code);
    setScannerOpen(false);
  }

  async function handleSave() {
    // .trim() removes spaces at the start and end, so "   " counts as empty
    const cleanName = name.trim();
    // parseFloat keeps decimals: "12.50" -> 12.5
    const price = parseFloat(priceText);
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
      Alert.alert("Missing name", "Type the product name.");
      return;
    }
    if (isNaN(price) || price <= 0) {
      Alert.alert("Invalid price", "Price must be a number bigger than 0.");
      return;
    }

    // Cost is optional: empty = null ("not entered"), otherwise 0 or more
    let cost: number | null = null;
    if (costText.trim() !== "") {
      cost = parseFloat(costText);
      if (isNaN(cost) || cost < 0) {
        Alert.alert("Invalid cost", "Cost must be a number (0 or more), or leave it empty.");
        return;
      }
    }
    if (isNaN(stock) || stock < 0) {
      Alert.alert("Invalid stock", "Stock must be 0 or more.");
      return;
    }
    if (isNaN(lowStockLevel) || lowStockLevel < 0) {
      Alert.alert("Invalid low-stock alert", "Must be 0 or more.");
      return;
    }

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
      });
    } catch (error) {
      // `instanceof Error` checks it's a real Error object, so we can show
      // just its message ("This barcode is already on ...") without "Error:" in front
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't save", message);
    }
  }

  return (
    // ScrollView so the form can scroll when the keyboard covers it
    <KeyboardSafe>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        {/* ── Product: name and money ── */}
        <Card>
          <Text style={styles.cardTitle}>Product</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Piattos Cheese"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />

          <View style={styles.twoColumns}>
            <View style={styles.flex1}>
              <Text style={styles.label}>Price (₱)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 18"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                value={priceText}
                onChangeText={setPriceText}
              />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.label}>Puhunan (₱)</Text>
              <TextInput
                style={styles.input}
                placeholder="optional"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                value={costText}
                onChangeText={setCostText}
              />
            </View>
          </View>
          <Text style={styles.hint}>Puhunan = what you pay the supplier for one. Used for tubo.</Text>

          <Text style={styles.label}>Category (optional)</Text>
          {/* A sideways-scrolling row of chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {categoryChoices.map((name) => (
              <Pressable
                key={name}
                style={[styles.chip, category === name ? styles.chipActive : null]}
                onPress={() => chooseCategory(name)}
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
            <Pressable style={styles.chip} onPress={() => setCustomOpen(true)}>
              <Text style={styles.chipText}>+ Other</Text>
            </Pressable>
          </ScrollView>
          {customOpen ? (
            <TextInput
              style={[styles.input, styles.customInput]}
              placeholder="New category, e.g. Frozen"
              placeholderTextColor={colors.textMuted}
              autoFocus
              value={categoryChoices.includes(category) ? "" : category}
              onChangeText={setCategory}
            />
          ) : null}
        </Card>

        {/* ── Stock ── */}
        <Card>
          {/* A Switch is an on/off toggle. value = on or off,
              onValueChange gets the new true/false when tapped. */}
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.cardTitle}>Track stock</Text>
              <Text style={styles.hint}>
                Turn off for loose items like ice: sales are saved, but no stock count.
              </Text>
            </View>
            <Switch
              value={trackStock}
              onValueChange={setTrackStock}
              trackColor={{ true: colors.green, false: colors.disabled }}
              thumbColor={colors.white}
            />
          </View>

          {trackStock ? (
            <View style={styles.twoColumns}>
              {/* Only show the stock box when the screen asks for it (Add, not Edit) */}
              {props.showStock ? (
                <View style={styles.flex1}>
                  <Text style={styles.label}>Starting stock</Text>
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
                <Text style={styles.label}>Low-stock alert at</Text>
                <TextInput
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  keyboardType="number-pad"
                  value={lowStockText}
                  onChangeText={setLowStockText}
                />
              </View>
            </View>
          ) : null}
        </Card>

        {/* ── Barcode and photo ── */}
        <Card>
          <Text style={styles.cardTitle}>Barcode and photo</Text>
          <Text style={styles.label}>Barcode (optional)</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.flex1]}
              placeholder="Scan or type"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              value={barcode}
              onChangeText={setBarcode}
            />
            <Button
              title="Scan"
              icon="barcode-outline"
              color="blue"
              style={styles.gapLeft}
              onPress={() => setScannerOpen(true)}
            />
          </View>

          <Text style={styles.label}>Photo (optional)</Text>
          <View style={styles.row}>
            {/* <Image> shows a picture. `source={{ uri }}` = where the picture file is */}
            {photo !== null ? (
              <Image source={{ uri: photoUri(photo) }} style={styles.photo} />
            ) : (
              <View style={styles.noPhoto}>
                <Ionicons name="image-outline" size={28} color={colors.textMuted} />
              </View>
            )}
            <Button
              title={photo !== null ? "Retake" : "Take photo"}
              icon="camera-outline"
              color="blue"
              outline
              style={styles.gapLeft}
              onPress={handleTakePhoto}
            />
            {photo !== null ? (
              <Button
                title=""
                icon="trash-outline"
                color="red"
                outline
                style={styles.gapLeft}
                onPress={() => {
                  forgetUnsavedPhoto();
                  setPhoto(null);
                }}
              />
            ) : null}
          </View>
        </Card>

        <Button
          title={props.saveLabel}
          icon="checkmark-circle-outline"
          color="green"
          size="big"
          onPress={handleSave}
        />

        {/* A Modal pops up over the whole screen while `visible` is true.
            onRequestClose = the phone's back button closes it. */}
        <Modal
          visible={scannerOpen}
          animationType="slide"
          onRequestClose={() => setScannerOpen(false)}
        >
          <View style={styles.modal}>
            <BarcodeScanner onScanned={handleScanned} />
            <Button
              title="Cancel"
              color="grey"
              size="big"
              style={styles.cancelButton}
              onPress={() => setScannerOpen(false)}
            />
          </View>
        </Modal>
      </ScrollView>
    </KeyboardSafe>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    cardTitle: {
      fontSize: font(16),
      fontWeight: "bold",
      color: colors.text,
    },
    label: {
      fontSize: font(14),
      color: colors.textSoft,
      marginTop: 12,
      marginBottom: 6,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.medium,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: font(16),
      color: colors.text,
      backgroundColor: colors.card,
    },
    hint: {
      fontSize: font(13),
      color: colors.textMuted,
      marginTop: 6,
    },
    chipRow: {
      gap: 6,
      paddingVertical: 2,
    },
    chip: {
      paddingVertical: 6,
      paddingHorizontal: 12,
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
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.textSoft,
    },
    chipTextActive: {
      color: colors.white,
    },
    customInput: {
      marginTop: 8,
    },
    twoColumns: {
      flexDirection: "row",
      gap: 10,
    },
    flex1: {
      flex: 1,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
    },
    gapLeft: {
      marginLeft: 8,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    switchText: {
      flex: 1,
      marginRight: 8,
    },
    photo: {
      width: 64,
      height: 64,
      borderRadius: radius.medium,
    },
    noPhoto: {
      width: 64,
      height: 64,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
      alignItems: "center",
      justifyContent: "center",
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
