import { useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import ProductForm from "@/components/ProductForm";
import { addProduct, addSnapPhoto, addStartingBatch, checkBarcodeIsFree, getProductById, linkShoppingToProduct, NewProduct, Product, runInTransaction } from "@/db";
import { saveInBackground, waitForSaves } from "@/pendingSave";
import { saveSnapEmbedding, snapNeedsDevBuild } from "@/snap";

// This file is the route "/add" (Expo Router: file name = screen address).
// The form and its checks live in src/components/ProductForm.tsx.
// The Scan screen can open "/add?barcode=4800..." to fill the barcode in.
// The Shopping list opens "/add?shoppingId=7&name=...&cost=...&stock=..." for
// a new thing that was bought: saving also ticks that list row as stocked.
// The first-time setup opens "/add?typeIt=1" to start at the name, no camera.
// A product's page opens "/add?copyId=12" to add another flavor of it.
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
    copyId?: string;
    typeIt?: string;
  }>();

  // The item to copy. The form fills its boxes only once, when it first
  // shows, so it has to wait until the item is read.
  const [copyFrom, setCopyFrom] = useState<Product | null>(null);
  const [ready, setReady] = useState(params.copyId === undefined);
  useEffect(() => {
    async function loadCopy() {
      if (params.copyId === undefined) {
        return;
      }
      try {
        setCopyFrom(await getProductById(db, parseInt(params.copyId, 10)));
      } catch (error) {
        console.log("Couldn't read the item to copy:", error); // an empty form then
      }
      setReady(true);
    }
    loadCopy();
  }, []);

  // Adding many in a row ("Save and add next"): how many so far, and the last one
  const [addedCount, setAddedCount] = useState(0);
  const [lastName, setLastName] = useState("");
  // Only when Add was opened on its own. From a scan, the shopping list, common
  // items or "another flavor" you came to add ONE item, then go back there.
  const canAddNext =
    params.barcode === undefined &&
    params.name === undefined &&
    params.shoppingId === undefined &&
    params.copyId === undefined;

  function startNext(savedName: string) {
    setLastName(savedName);
    setAddedCount(addedCount + 1);
  }

  // The form calls this only after all its checks pass.
  // expiresOn = the starting stock's expiry date, or null (No date)
  async function handleSave(product: NewProduct, snapFiles: string[], expiresOn: string | null) {
    // The item before this one may still be saving: wait, so its barcode counts
    await waitForSaves();
    // If another product has this barcode, this throws and the form shows the message
    await checkBarcodeIsFree(db, product.barcode, null);

    // The saving runs in the background (src/pendingSave.ts): no waiting
    saveInBackground(async () => {
      // The Snap photos saved below: { id, file } for each, read by the
      // model AFTER the transaction is done
      const savedPhotos: { id: number; file: string }[] = [];

      // All or nothing: the product, its Snap photos and the shopping list
      // tick are saved together. If one step fails, none of them stay, so
      // there is never a product saved half-way.
      await runInTransaction(db, async () => {
        const productId = await addProduct(db, product);
        // A starting stock with an expiry date: saved as its first delivery
        if (expiresOn !== null && product.trackStock && product.stock > 0) {
          await addStartingBatch(db, productId, product.stock, expiresOn);
        }
        // The Snap photos taken in the form: saved now that the product has an id
        for (const file of snapFiles) {
          const photoId = await addSnapPhoto(db, productId, file);
          savedPhotos.push({ id: photoId, file: file });
        }
        if (params.shoppingId !== undefined) {
          await linkShoppingToProduct(db, parseInt(params.shoppingId, 10), productId);
        }
      });

      // Read by the model in the background (Sarry Dev / real app)
      if (!snapNeedsDevBuild()) {
        for (const photo of savedPhotos) {
          saveSnapEmbedding(db, photo.id, photo.file).catch((error) => console.log("Couldn't read the Snap photo:", error));
        }
      }
    });
    // The form goes back by itself now (after its redraw). The screen behind
    // waits for the save, then reloads.
  }

  if (!ready) {
    return null;
  }

  return (
    // A new `key` makes React throw the old form away and build an empty one
    <ProductForm
      key={addedCount}
      onAddNext={canAddNext ? startNext : undefined}
      addedCount={addedCount}
      lastName={lastName}
      steps={true}
      showStock={true}
      saveLabel={t("form.saveProduct")}
      startBarcode={params.barcode}
      startName={params.name}
      startCategory={params.category}
      startLoose={params.loose === "1"}
      startTyping={params.typeIt === "1"}
      copyFrom={copyFrom ?? undefined}
      startCost={params.cost}
      startStock={params.stock}
      onSave={handleSave}
    />
  );
}
