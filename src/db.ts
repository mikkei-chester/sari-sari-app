// Everything that talks to the SQLite database lives in this file.
// Screens call these functions instead of writing SQL themselves.
import { SQLiteDatabase } from "expo-sqlite";

// The shape of a product inside the app.
// `export` lets other files import it.
export type Product = {
  id: number;
  name: string;
  price: number; // selling price in pesos
  stock: number;
  lowStockLevel: number; // warn when stock is at or below this
};

// The shape of a row coming out of SQLite.
// SQL columns use snake_case (low_stock_level), the app uses camelCase (lowStockLevel).
type ProductRow = {
  id: number;
  name: string;
  price: number;
  stock: number;
  low_stock_level: number;
};

// Put into the database only the very first time, so the list isn't empty.
const fakeProducts = [
  { name: "Lucky Me Pancit Canton", price: 16, stock: 24, lowStockLevel: 6 },
  { name: "Coke Mismo", price: 20, stock: 3, lowStockLevel: 6 },
  { name: "Bear Brand Sachet", price: 12, stock: 40, lowStockLevel: 10 },
  { name: "Skyflakes", price: 9, stock: 15, lowStockLevel: 5 },
  { name: "Egg", price: 9, stock: 2, lowStockLevel: 6 },
  { name: "Kopiko Brown Coffee", price: 8, stock: 30, lowStockLevel: 10 },
];

// Runs once when the app starts (see src/app/_layout.tsx).
// Tables come from vault/06 Reference/Data Model.md.
export async function setUpDatabase(db: SQLiteDatabase) {
  // IF NOT EXISTS: only create the table the first time.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      low_stock_level INTEGER NOT NULL DEFAULT 5,
      barcode TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price_each REAL NOT NULL,
      sold_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS restocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      restocked_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Count the products. If there are none yet, add the fake ones.
  const result = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM products"
  );

  if (result === null || result.count === 0) {
    for (const product of fakeProducts) {
      // The ? marks are filled in with the values after the SQL, in order.
      await db.runAsync(
        "INSERT INTO products (name, price, stock, low_stock_level) VALUES (?, ?, ?, ?)",
        product.name,
        product.price,
        product.stock,
        product.lowStockLevel
      );
    }
  }
}

// Turn one SQLite row into an app Product.
function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    stock: row.stock,
    lowStockLevel: row.low_stock_level,
  };
}

// Read every product, sorted A to Z by name.
export async function getAllProducts(db: SQLiteDatabase): Promise<Product[]> {
  const rows = await db.getAllAsync<ProductRow>(
    "SELECT id, name, price, stock, low_stock_level FROM products ORDER BY name"
  );
  return rows.map(rowToProduct);
}

// Read one product by its id. Gives back null if there's no product with that id.
export async function getProductById(db: SQLiteDatabase, id: number): Promise<Product | null> {
  const row = await db.getFirstAsync<ProductRow>(
    "SELECT id, name, price, stock, low_stock_level FROM products WHERE id = ?",
    id
  );

  if (row === null) {
    return null;
  }
  return rowToProduct(row);
}

// Only products at or below their low-stock level, emptiest first.
// This is the shopping list for the next supplier trip.
export async function getLowStockProducts(db: SQLiteDatabase): Promise<Product[]> {
  const rows = await db.getAllAsync<ProductRow>(
    `SELECT id, name, price, stock, low_stock_level FROM products
     WHERE stock <= low_stock_level
     ORDER BY stock, name`
  );
  return rows.map(rowToProduct);
}

// A product that isn't saved yet has no id (SQLite picks the id).
export type NewProduct = {
  name: string;
  price: number;
  stock: number;
  lowStockLevel: number;
};

export async function addProduct(db: SQLiteDatabase, product: NewProduct) {
  await db.runAsync(
    "INSERT INTO products (name, price, stock, low_stock_level) VALUES (?, ?, ?, ?)",
    product.name,
    product.price,
    product.stock,
    product.lowStockLevel
  );
}

// Change a product's name, price and low-stock level.
// Stock is left alone on purpose: it only changes through sellOne and restock.
export async function updateProduct(db: SQLiteDatabase, id: number, product: NewProduct) {
  await db.runAsync(
    "UPDATE products SET name = ?, price = ?, low_stock_level = ? WHERE id = ?",
    product.name,
    product.price,
    product.lowStockLevel,
    id
  );
}

// Sell one piece: lower the stock by 1 and record the sale.
// withTransactionAsync means "all or nothing": if the second step fails,
// the first one is undone too, so stock and sales never disagree.
export async function sellOne(db: SQLiteDatabase, product: Product) {
  await db.withTransactionAsync(async () => {
    // `AND stock > 0` makes sure the stock can never go below 0
    const result = await db.runAsync(
      "UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0",
      product.id
    );

    // result.changes = how many rows were updated. 0 means it was already sold out.
    if (result.changes === 0) {
      return;
    }

    // Save the price at the time of the sale (prices can change later)
    await db.runAsync(
      "INSERT INTO sales (product_id, quantity, price_each) VALUES (?, ?, ?)",
      product.id,
      1,
      product.price
    );
  });
}

// Add stock when a delivery arrives, and record the restock.
export async function restock(db: SQLiteDatabase, productId: number, quantity: number) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "UPDATE products SET stock = stock + ? WHERE id = ?",
      quantity,
      productId
    );

    await db.runAsync(
      "INSERT INTO restocks (product_id, quantity) VALUES (?, ?)",
      productId,
      quantity
    );
  });
}
