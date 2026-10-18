import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import ProductForm from "@/components/ProductForm";
import { addProduct, checkBarcodeIsFree, NewProduct } from "@/db";

// This file is the route "/add" (Expo Router: file name = screen address).
// The form and its checks live in src/components/ProductForm.tsx.
export default function AddProductScreen() {
  const db = useSQLiteContext();

  // The form calls this only after all its checks pass
  async function handleSave(product: NewProduct) {
    // If another product has this barcode, this throws and the form shows the message
    await checkBarcodeIsFree(db, product.barcode, null);
    await addProduct(db, product);
    // Go back to the list. The list reloads itself when it shows again.
    router.back();
  }

  return <ProductForm showStock={true} saveLabel="Save Product" onSave={handleSave} />;
}
