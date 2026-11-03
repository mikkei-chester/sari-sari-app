import { useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useTranslation } from "react-i18next";

import ProductForm from "@/components/ProductForm";
import { addProduct, addSnapPhoto, checkBarcodeIsFree, linkShoppingToProduct, NewProduct } from "@/db";
import { saveInBackground } from "@/pendingSave";
import { saveSnapEmbedding, snapNeedsDevBuild } from "@/snap";

// This file is the route "/add" (Expo Router: file name = screen address).
// The form and its checks live in src/components/ProductForm.tsx.
// The Scan screen can open "/add?barcode=4800..." to fill the barcode in.
// The Shopping list opens "/add?shoppingId=7&name=...&cost=...&stock=..." for
// a new thing that was bought: saving also ticks that list row as stocked.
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
    shoppingId?: string;
    cost?: string;
    stock?: string;
  }>();

  // The form calls this only after all its checks pass
  async function handleSave(product: NewProduct, snapFiles: string[]) {
    // If another product has this barcode, this throws and the form shows the message
    await checkBarcodeIsFree(db, product.barcode, null);

    // The saving runs in the background (src/pendingSave.ts): no waiting
    saveInBackground(async () => {
      const productId = await addProduct(db, product);
      // The Snap photos taken in the form: saved now that the product has an
      // id; read by the model in the background (Sarry Dev / real app)
      for (const file of snapFiles) {
        const photoId = await addSnapPhoto(db, productId, file);
        if (!snapNeedsDevBuild()) {
          saveSnapEmbedding(db, photoId, file).catch((error) => console.log("Couldn't read the Snap photo:", error));
        }
      }
      if (params.shoppingId !== undefined) {
        await linkShoppingToProduct(db, parseInt(params.shoppingId, 10), productId);
      }
    });
    // The form goes back by itself now (after its redraw). The screen behind
    // waits for the save, then reloads.
  }

  return (
    <ProductForm
      steps={true}
      showStock={true}
      saveLabel={t("form.saveProduct")}
      startBarcode={params.barcode}
      startName={params.name}
      startCategory={params.category}
      startLoose={params.loose === "1"}
      startCost={params.cost}
      startStock={params.stock}
      onSave={handleSave}
    />
  );
}
