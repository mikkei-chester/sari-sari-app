import { useState } from "react";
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
import { NewProduct } from "@/db";
import { deletePhotoFile, photoUri, takeProductPhoto } from "@/photos";
import { colors } from "@/theme";

// Props = the settings a screen passes in, like attributes on an HTML tag:
// <ProductForm saveLabel="Save Product" showStock={true} onSave={...} />
type ProductFormProps = {
  // The `?` means optional. Add leaves it out (empty form), Edit passes the product.
  initial?: NewProduct;
  // Optional: a barcode to start with (Add, when opened from the Scan screen)
  startBarcode?: string;
  // Edit hides stock: stock only changes through Sell and Restock, so history stays right
  showStock: boolean;
  saveLabel: string;
  // The screen decides what saving means (insert or update).
  // The form only calls it after every check passes.
  onSave: (product: NewProduct) => Promise<void>;
};

// One form used by both the Add and Edit screens, so the checks live in one place.
export default function ProductForm(props: ProductFormProps) {
  // Fill the boxes from `initial` if we got one, otherwise start empty.
  // TextInputs need text, so numbers become strings with String(...)
  const [name, setName] = useState(props.initial ? props.initial.name : "");
  const [priceText, setPriceText] = useState(
    props.initial ? String(props.initial.price) : ""
  );
  // Cost (puhunan): empty box = not entered yet (null)
  const [costText, setCostText] = useState(
    props.initial && props.initial.cost !== null ? String(props.initial.cost) : ""
  );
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
    props.initial ? props.initial.trackStock : true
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
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Piattos Cheese"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Price (₱)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 18"
        keyboardType="decimal-pad"
        value={priceText}
        onChangeText={setPriceText}
      />

      <Text style={styles.label}>Cost / puhunan (₱, optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="What you pay the supplier for one"
        keyboardType="decimal-pad"
        value={costText}
        onChangeText={setCostText}
      />

      {/* A Switch is an on/off toggle. value = on or off,
          onValueChange gets the new true/false when tapped. */}
      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text style={styles.label}>Track stock</Text>
          <Text style={styles.hint}>
            Turn off for loose items like ice: sales are saved, but no stock count.
          </Text>
        </View>
        <Switch value={trackStock} onValueChange={setTrackStock} />
      </View>

      {/* Only show the stock box when the screen asks for it AND we track stock */}
      {props.showStock && trackStock ? (
        <>
          <Text style={styles.label}>Starting stock</Text>
          <TextInput
            style={styles.input}
            placeholder="0"
            keyboardType="number-pad"
            value={stockText}
            onChangeText={setStockText}
          />
        </>
      ) : null}

      {trackStock ? (
        <>
          <Text style={styles.label}>Low-stock alert at</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={lowStockText}
            onChangeText={setLowStockText}
          />
        </>
      ) : null}

      <Text style={styles.label}>Barcode (optional)</Text>
      <View style={styles.barcodeRow}>
        <TextInput
          style={[styles.input, styles.barcodeInput]}
          placeholder="Scan or type"
          keyboardType="number-pad"
          value={barcode}
          onChangeText={setBarcode}
        />
        <Pressable style={styles.scanButton} onPress={() => setScannerOpen(true)}>
          <Text style={styles.saveButtonText}>Scan</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Photo (optional)</Text>
      <View style={styles.photoRow}>
        {/* <Image> shows a picture. `source={{ uri }}` = where the picture file is */}
        {photo !== null ? (
          <Image source={{ uri: photoUri(photo) }} style={styles.photo} />
        ) : (
          <View style={styles.noPhoto}>
            <Text style={styles.hint}>no photo</Text>
          </View>
        )}
        <Pressable style={styles.scanButton} onPress={handleTakePhoto}>
          <Text style={styles.saveButtonText}>{photo !== null ? "Retake" : "Take photo"}</Text>
        </Pressable>
        {photo !== null ? (
          <Pressable
            style={styles.removePhotoButton}
            onPress={() => {
              forgetUnsavedPhoto();
              setPhoto(null);
            }}
          >
            <Text style={styles.saveButtonText}>Remove</Text>
          </Pressable>
        ) : null}
      </View>

      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>{props.saveLabel}</Text>
      </Pressable>

      {/* A Modal pops up over the whole screen while `visible` is true.
          onRequestClose = the phone's back button closes it. */}
      <Modal
        visible={scannerOpen}
        animationType="slide"
        onRequestClose={() => setScannerOpen(false)}
      >
        <View style={styles.modal}>
          <BarcodeScanner onScanned={handleScanned} />
          <Pressable style={styles.cancelButton} onPress={() => setScannerOpen(false)}>
            <Text style={styles.saveButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 16,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  switchText: {
    flex: 1,
    marginRight: 8,
  },
  hint: {
    fontSize: 13,
    color: colors.textMuted,
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  photo: {
    width: 72,
    height: 72,
    borderRadius: 8,
  },
  noPhoto: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: colors.dividerLight,
    alignItems: "center",
    justifyContent: "center",
  },
  removePhotoButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
  },
  barcodeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  barcodeInput: {
    flex: 1,
  },
  scanButton: {
    marginLeft: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.blue,
  },
  modal: {
    flex: 1,
    backgroundColor: colors.black,
  },
  cancelButton: {
    margin: 16,
    marginBottom: 40,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.textMuted,
    alignItems: "center",
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
  },
  saveButtonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 16,
  },
});
