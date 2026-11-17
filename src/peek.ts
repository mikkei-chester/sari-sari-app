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

export function peekCustomerScreen(id: number): CustomerScreen | null {
  return customers.get(id) ?? null;
}

// Start fresh / restore replaces the whole database: forget everything
export function forgetPeeks() {
  products.clear();
  customers.clear();
}
