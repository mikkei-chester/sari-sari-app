import { useSQLiteContext } from "expo-sqlite";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Product } from "@/db";
import { canTeachSnap, forgetTaughtPhoto, SnapResult, teachSnap } from "@/snap";

// What the "Teach Snap this is Egg?" card shows
export type TeachOffer = {
  product: Product;
  result: SnapResult; // the snap Snap got wrong (its picture is what we save)
  saleId: number; // the card only shows while this is the newest sale
};

// "None of these" counts for the next Pick for this long
const MISSED_MS = 2 * 60 * 1000;

// Teaching Snap after it was wrong. Used by Scan to sell AND Counter Mode.
// A "custom hook": a function that uses useState / useRef itself, so two
// screens can share the same logic. Its name must start with "use".
//
// `lastSaleId` = the newest sale on this customer's list (null = empty). The
// card hides by itself when something else is sold, undone, or on Done.
// `say` shows a message in the screen's pill.
export function useTeachSnap(lastSaleId: number | null, say: (text: string, isError: boolean) => void) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const [offer, setOffer] = useState<TeachOffer | null>(null);
  // The snap you said "None of these" to, waiting for what you Pick
  const missedRef = useRef<{ result: SnapResult; lastSaleId: number | null; at: number } | null>(null);
  // { saleId: the photo saved for it }, so Undo can take the photo back
  const taughtRef = useRef<Record<number, Promise<number | null>>>({});

  // "None of these": remember the snap
  function rememberMissed(result: SnapResult) {
    missedRef.current = canTeachSnap(result) ? { result: result, lastSaleId: lastSaleId, at: Date.now() } : null;
  }

  // One product was sold with Pick. Right after "None of these" (nothing sold
  // in between) it's the item Snap missed: offer to teach it.
  function offerMissed(product: Product, saleId: number) {
    const missed = missedRef.current;
    missedRef.current = null;
    if (missed !== null && missed.lastSaleId === lastSaleId && Date.now() - missed.at < MISSED_MS) {
      setOffer({ product: product, result: missed.result, saleId: saleId });
    }
  }

  // You tapped guess 2 or 3 and it was sold: offer to teach it
  function offerCorrection(product: Product, saleId: number, result: SnapResult) {
    missedRef.current = null;
    if (canTeachSnap(result)) {
      setOffer({ product: product, result: result, saleId: saleId });
    }
  }

  // "Teach": save the picture. The card closes at once, the saving goes on
  // in the background (a Promise: its answer, the photo's id, comes later).
  function teach() {
    if (offer === null) {
      return;
    }
    const name = offer.product.name;
    const saving = teachSnap(db, offer.product.id, offer.result);
    taughtRef.current[offer.saleId] = saving;
    setOffer(null);
    saving.then((photoId) => {
      if (photoId !== null) {
        say(t("teachSnap.done", { name: name }), false);
      } else {
        say(t("teachSnap.failed"), true);
      }
    });
  }

  // That sale was undone: it was the wrong item, so its photo goes too
  function forgetSale(saleId: number) {
    const saving = taughtRef.current[saleId];
    if (saving === undefined) {
      return;
    }
    delete taughtRef.current[saleId];
    saving.then((photoId) => {
      if (photoId !== null) {
        forgetTaughtPhoto(db, photoId);
      }
    });
  }

  return {
    offer: offer !== null && offer.saleId === lastSaleId ? offer : null,
    rememberMissed: rememberMissed,
    offerMissed: offerMissed,
    offerCorrection: offerCorrection,
    teach: teach,
    notNow: () => setOffer(null),
    forgetSale: forgetSale,
  };
}
