// TEMPORARY test tools (release item 11): fill the app with hundreds of fake
// products to check that scrolling and search stay smooth, then remove them.
// Only shown while developing (__DEV__ in Settings), never in the APK.
// DELETE THIS FILE (and its card in settings.tsx) after the test.
import { SQLiteDatabase } from "expo-sqlite";

import { DEFAULT_CATEGORIES } from "@/db";

// Every test product's name starts with this, so they're easy to find again
const PREFIX = "TEST ";

const WORDS = ["Coke", "Pancit", "Kopiko", "Skyflakes", "Sardinas", "Shampoo", "Sabon", "Kape", "Gatas", "Biskwit"];

// A whole number from min to max (both included)
function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// Add `count` fake products in ONE transaction (fast, and all-or-nothing)
export async function addTestProducts(db: SQLiteDatabase, count: number) {
  await db.withTransactionAsync(async () => {
    for (let i = 1; i <= count; i++) {
      const price = randomInt(5, 120);
      // Some sold out, some low, most fine
      const roll = Math.random();
      const stock = roll < 0.1 ? 0 : roll < 0.25 ? randomInt(1, 4) : randomInt(10, 80);
      await db.runAsync(
        "INSERT INTO products (name, price, stock, low_stock_level, cost, category) VALUES (?, ?, ?, ?, ?, ?)",
        `${PREFIX}${WORDS[i % WORDS.length]} ${i}`,
        price,
        stock,
        5,
        Math.round(price * 0.8 * 100) / 100,
        DEFAULT_CATEGORIES[i % DEFAULT_CATEGORIES.length]
      );
    }
  });
}

// Remove every test product AND everything that points at them (sales,
// restocks, shelf counts, shopping list rows). Gives back how many products.
export async function removeTestProducts(db: SQLiteDatabase): Promise<number> {
  const rows = await db.getAllAsync<{ id: number }>("SELECT id FROM products WHERE name LIKE ?", PREFIX + "%");
  await db.withTransactionAsync(async () => {
    for (const row of rows) {
      await db.runAsync("DELETE FROM sales WHERE product_id = ?", row.id);
      await db.runAsync("DELETE FROM restocks WHERE product_id = ?", row.id);
      await db.runAsync("DELETE FROM stock_counts WHERE product_id = ?", row.id);
      await db.runAsync("DELETE FROM shopping_list WHERE product_id = ?", row.id);
      await db.runAsync("DELETE FROM shopping_trip_items WHERE product_id = ?", row.id);
      await db.runAsync("DELETE FROM products WHERE id = ?", row.id);
    }
    // Receipts left with no sales at all (test baskets) go too
    await db.runAsync("DELETE FROM receipts WHERE id NOT IN (SELECT receipt_id FROM sales WHERE receipt_id IS NOT NULL)");
  });
  return rows.length;
}
