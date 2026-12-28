import { useState } from "react";

import { Customer, HistoryItem, Product } from "@/db";

// A small memory of what was last seen, so a screen that opens can draw
// at once instead of sliding in empty (it looked like a skeleton loader).
// The screen still reads the database right after; the real numbers
// replace these a moment later. Only kept while the app is open (not saved).
//
//   rememberProduct(product);                     // before router.push(...)
//   const first = peekProduct(id);                // in the product screen
//
// Map = a list of key → value pairs, like an object, but the key can be a
// number. `.get(key)` returns the value, or `undefined` if there's none.
const products = new Map<number, Product>();

export function rememberProduct(product: Product) {
  products.set(product.id, product);
}

// The product as last seen, or null if this screen has never seen it
export function peekProduct(id: number): Product | null {
  return products.get(id) ?? null;
}

// A customer screen needs the customer AND their history (the balance is
// added up from the history), so it only remembers its OWN last full load.
// Showing a name without the history would flash "owes ₱0", which is wrong.
type CustomerScreen = { customer: Customer; history: HistoryItem[] };
const customers = new Map<number, CustomerScreen>();

export function rememberCustomerScreen(customer: Customer, history: HistoryItem[]) {
  customers.set(customer.id, { customer: customer, history: history });
}

// A deleted customer: their name must not stay in memory either
export function forgetCustomer(id: number) {
  customers.delete(id);
}

export function peekCustomerScreen(id: number): CustomerScreen | null {
  return customers.get(id) ?? null;
}

// Any screen's last load, by a name the screen picks (e.g. "transactions-7").
// The screen draws this at once, then reads the database and replaces it.
//
// <T> is a "type parameter": a blank the caller fills in. With
//   peekScreen<Transaction[]>("transactions-1")
// TypeScript knows the answer is a Transaction[] (or null). `unknown` = "some
// value, we don't know what"; `as T` tells TypeScript "trust me, it's a T"
// (safe here because each name is only ever saved by one screen).
const screens = new Map<string, unknown>();

export function rememberScreen<T>(name: string, data: T) {
  screens.set(name, data);
}

export function peekScreen<T>(name: string): T | null {
  const data = screens.get(name);
  if (data === undefined) {
    return null;
  }
  return data as T;
}

// The hook most list screens use: a piece of state that starts with the
// screen's last load (or null the first time since the app started), and
// remembers every new load for next time.
//
//   const memory = useRemembered<Receipt[]>("receipts-" + days);
//   memory.data            → the list, or null while the first read runs
//   memory.remember(fresh) → show it now AND keep it for next time
//
// The name is only read when the screen opens; later loads save under the
// name of that moment (e.g. after tapping the "7 days" chip).
export function useRemembered<T>(name: string) {
  // () => ... = only worked out on the first draw, not on every redraw
  const [data, setData] = useState<T | null>(() => peekScreen<T>(name));

  function remember(fresh: T) {
    rememberScreen(name, fresh);
    setData(fresh);
  }

  return { data: data, remember: remember };
}

// Start fresh / restore replaces the whole database: forget everything
export function forgetPeeks() {
  products.clear();
  customers.clear();
  screens.clear();
}
