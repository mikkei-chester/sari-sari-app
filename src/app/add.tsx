import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";

import ProductForm from "@/components/ProductForm";
import { addProduct, checkBarcodeIsFree, NewProduct } from "@/db";

// This file is the route "/add" (Expo Router: file name = screen address).
// The form and its checks live in src/components/ProductForm.tsx.
// The Scan screen can open "/add?barcode=4800..." to fill the barcode in.
export default function AddProductScreen() {
  const db = useSQLiteContext();
  const { t } = useTranslation();

  // All optional: `barcode` comes from the Scan screen; `name`, `category`
  // and `loose` from the Essentials list. Route params are always text.
  const params = useLocalSearchParams<{
    barcode?: string;
    name?: string;
    category?: string;
    loose?: string;
  }>();

  // The form calls this only after all its checks pass
  async function handleSave(product: NewProduct) {
    // If another product has this barcode, this throws and the form shows the message
    await checkBarcodeIsFree(db, product.barcode, null);
    await addProduct(db, product);
    // Go back. The screen behind reloads itself when it shows again.
    router.back();
  }

  return (
    <ProductForm
      showStock={true}
      saveLabel={t("form.saveProduct")}
      startBarcode={params.barcode}
      startName={params.name}
      startCategory={params.category}
      startLoose={params.loose === "1"}
      onSave={handleSave}
    />
  );
}
