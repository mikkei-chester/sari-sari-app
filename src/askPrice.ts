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

// What the popup answers: the product with its new price, null (closed), or
// "skip" (Skip for now, only in a Set prices round)
export type PriceAnswer = Product | null | "skip";

export type AskPriceRequest = {
  product: Product;
  // Only in a Set prices round: "2 of 5", and the Save and next / Skip buttons
  chain?: { step: number; total: number };
  resolve: (answer: PriceAnswer) => void;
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
      // Outside a round there is no Skip button, but to be safe a "skip"
      // counts as cancelled: nothing gets sold for ₱0
      listener({ product: product, resolve: (answer) => resolve(answer === "skip" ? null : answer) });
    }
  });
}

// One product of a Set prices round: the same popup with "2 of 5",
// Save and next, and Skip for now
function askPriceInChain(product: Product, step: number, total: number): Promise<PriceAnswer> {
  return new Promise((resolve) => {
    if (listener === null) {
      resolve(null);
    } else {
      listener({ product: product, chain: { step: step, total: total }, resolve: resolve });
    }
  });
}

// Set prices: walk through every product without a price, one popup after the
// other. Closing the popup ends the round. Returns how it went, for a toast.
// The `for` loop waits (await) for each answer before opening the next one.
export async function runSetPrices(products: Product[]): Promise<{ saved: number; skipped: number; stopped: boolean }> {
  const todo = products.filter(hasNoPrice);
  let saved = 0;
  let skipped = 0;
  for (let index = 0; index < todo.length; index++) {
    const answer = await askPriceInChain(todo[index], index + 1, todo.length);
    if (answer === null) {
      return { saved: saved, skipped: skipped, stopped: true };
    }
    if (answer === "skip") {
      skipped = skipped + 1;
    } else {
      saved = saved + 1;
    }
  }
  return { saved: saved, skipped: skipped, stopped: false };
}
