// "What's the price?": a product saved with "Price later" has price 0. It must
// never be sold for ₱0, so every place that sells calls askPrice() first:
//   const ready = await askPrice(product);
//   if (ready === null) { return; }      // cancelled: nothing is sold
//   await sell(db, ready, 1);            // `ready` has the new price
// A product that already has a price comes straight back (no popup).
// <PriceAskHost /> in the root layout shows the popup (one at a time).
//
// await = "wait here until the popup is answered; the rest of the app keeps
// running meanwhile". A Promise is the "answer that comes later".

import { Product } from "@/db";

export type AskPriceRequest = {
  product: Product;
  // Called with the product (new price) or null (cancelled)
  resolve: (answer: Product | null) => void;
};

let listener: ((request: AskPriceRequest) => void) | null = null;

export function onAskPrice(callback: (request: AskPriceRequest) => void): () => void {
  listener = callback;
  return () => {
    if (listener === callback) {
      listener = null;
    }
  };
}

// 0 (or less) = "no price yet"
export function hasNoPrice(product: { price: number }): boolean {
  return product.price <= 0;
}

export function askPrice(product: Product): Promise<Product | null> {
  if (!hasNoPrice(product)) {
    return Promise.resolve(product);
  }
  return new Promise((resolve) => {
    if (listener === null) {
      resolve(null); // no popup to show: safer to sell nothing
    } else {
      listener({ product: product, resolve: resolve });
    }
  });
}
