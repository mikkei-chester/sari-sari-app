import { useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import EmptyState from "@/components/EmptyState";
import ProductForm from "@/components/ProductForm";
import {
  checkBarcodeIsFree,
  getProductById,
  NewProduct,
  Product,
  updateProduct,
} from "@/db";
import { saveInBackground } from "@/pendingSave";
import { deletePhotoFile } from "@/photos";

// This file is the route "/edit/[id]", e.g. "/edit/3" edits product 3.
export default function EditProductScreen() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string }>();
  const id = parseInt(params.id, 10);

  const [product, setProduct] = useState<Product | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load once. (useEffect, not useFocusEffect: nothing else changes the
  // product while this form is open.)
  useEffect(() => {
    async function loadProduct() {
      try {
        const found = await getProductById(db, id);
        setProduct(found);
      } catch (error) {
        console.log("Couldn't load product:", error);
      }
      setLoaded(true);
    }

    loadProduct();
  }, [id]);

  async function handleSave(changes: NewProduct) {
    // This product may keep its own barcode (ownId = id)
    // (Waited for: if it fails, the form shows the message)
    await checkBarcodeIsFree(db, changes.barcode, id);

    // The save itself runs in the background (src/pendingSave.ts): no waiting
    const oldPhoto = product !== null ? product.photo : null;
    saveInBackground(async () => {
      await updateProduct(db, id, changes);
      // The old photo was replaced (Retake) or removed: its file isn't needed anymore
      if (oldPhoto !== null && oldPhoto !== changes.photo) {
        deletePhotoFile(oldPhoto);
      }
    });
    // The form goes back to the detail screen by itself now (after its
    // redraw). The detail screen waits for the save, then reloads.
  }

  if (!loaded) {
    return null;
  }

  if (product === null) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="alert-circle-outline" title={t("product.notFound")} />
      </View>
    );
  }

  // The form only shows its boxes after the product has loaded,
  // so `initial` already has the real values when the form starts.
  return (
    <ProductForm
      initial={product}
      productId={id}
      showStock={false}
      saveLabel={t("form.saveChanges")}
      onSave={handleSave}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
  },
});
