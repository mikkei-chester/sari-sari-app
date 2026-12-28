// Everything that talks to the SQLite database lives in this file.
// Screens call these functions instead of writing SQL themselves.
import { SQLiteDatabase } from "expo-sqlite";

import { snapLibraryChanged } from "@/snapLibraryVersion";
import { localDateText } from "@/dates";
import { localDayStartUtc, MonthText, monthBoundsUtc, periodStartUtc } from "@/dateBounds";
import { findUnpaidEntries } from "@/utang";
import { moneyMoves, ServiceKind, ServiceWallet } from "@/services";
import { SavedDetails, ServiceDetails } from "@/serviceDetails";

// Transaction queue: expo-sqlite lets two transactions start at the same time,
// so two fast taps could run two sell() calls on top of each other.
// This promise is the "end of the line": each new transaction waits for the
// one before it to finish, then runs.
let transactionQueue: Promise<unknown> = Promise.resolve();

// Runs `work` inside a transaction, but only after earlier ones are done.
// Do NOT call this from inside another transaction (it would wait for itself).
// `export`: Add Product (src/app/add.tsx) uses it too.
export function runInTransaction(db: SQLiteDatabase, work: () => Promise<void>): Promise<void> {
  const next = transactionQueue.then(() => db.withTransactionAsync(work));
  // A failed transaction must not block the next one, so the queue only
  // remembers "it finished" and swallows the error here. The caller still
  // gets the error, because we return `next` itself.
  transactionQueue = next.catch(() => {});
  return next;
}

// The shape of a product inside the app.
// `export` lets other files import it.
export type Product = {
  id: number;
  name: string;
  price: number; // selling price in pesos
  stock: number;
  lowStockLevel: number; // warn when stock is at or below this
  // The code under the barcode, as TEXT (many start with 0, a number would drop it).
  // null = no barcode (ice, repacked items).
  barcode: string | null;
  // false = loose items like ice: sales are recorded, but no stock number
  trackStock: boolean;
  // File NAME of the product's photo in the app's photo folder (see src/photos.ts).
  // null = no photo.
  photo: string | null;
  // What I pay the supplier for one (puhunan). null = not entered yet.
  cost: number | null;
  // e.g. "Drinks", "Snacks". null = no category
  category: string | null;
  // true = shown in "Quick sell" on Home (one tap sells 1)
  favorite: boolean;
  // How it comes from the supplier, e.g. packName "case", packSize 24.
  // Stock is ALWAYS counted in pieces; the pack is only for restocking.
  // null = no pack (bought by the piece).
  packName: string | null;
  packSize: number | null;
  // v20: the price of a WHOLE pack when sold as one (₱150 for 20 sticks).
  // null = the pack isn't sold as one (only by the piece).
  packPrice: number | null;
  // Other words people use for it, split by commas: "yelo, ice tubig".
  // Search finds the product by these too. null = none.
  otherNames: string | null;
};

// The shape of a row coming out of SQLite.
// SQL columns use snake_case (low_stock_level), the app uses camelCase (lowStockLevel).
type ProductRow = {
  id: number;
  name: string;
  price: number;
  stock: number;
  low_stock_level: number;
  barcode: string | null;
  track_stock: number; // SQLite has no true/false: 1 = track, 0 = don't
  photo: string | null;
  cost: number | null;
  category: string | null;
  favorite: number; // 1 = favorite, 0 = not
  pack_name: string | null;
  pack_size: number | null;
  pack_price: number | null;
  other_names: string | null;
};

// The columns every product query reads, written once so they all match.
const PRODUCT_COLUMNS =
  "id, name, price, stock, low_stock_level, barcode, track_stock, photo, cost, category, favorite, pack_name, pack_size, pack_price, other_names";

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
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      archived INTEGER NOT NULL DEFAULT 0,
      track_stock INTEGER NOT NULL DEFAULT 1,
      photo TEXT,
      cost REAL,
      category TEXT,
      favorite INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price_each REAL NOT NULL,
      sold_at TEXT DEFAULT CURRENT_TIMESTAMP,
      cost_each REAL,
      method TEXT NOT NULL DEFAULT 'cash'
    );

    CREATE TABLE IF NOT EXISTS restocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      restocked_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- A shelf count: what the app expected vs. what was really there.
    -- counted - expected < 0 means pieces left without being recorded.
    CREATE TABLE IF NOT EXISTS stock_counts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      expected INTEGER NOT NULL,
      counted INTEGER NOT NULL,
      counted_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- v2 utang (see vault Data Model). New tables, so no migration needed.
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS utang_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      description TEXT,
      amount REAL NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      from_sale INTEGER NOT NULL DEFAULT 0
    );

    -- v4: closing the day. The cash counted in the drawer vs. what the app expected.
    CREATE TABLE IF NOT EXISTS drawer_counts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expected REAL NOT NULL,         -- Cash expected from today's business
      starting_change REAL NOT NULL,  -- coins/bills put in the drawer in the morning
      counted REAL NOT NULL,          -- everything in the drawer at closing
      counted_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- v5: store expenses (kuryente, transport, plastic...)
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      from_drawer INTEGER NOT NULL DEFAULT 1,  -- 1 = paid with drawer cash
      spent_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- GCash / Maya cash-in and cash-out, and e-load (src/services.ts).
    -- Not product sales: they move money between the drawer and a wallet.
    -- drawer_change / wallet_change are worked out when saved (+ in, − out),
    -- so the totals are simple sums.
    -- 2026-11-05: what a wallet (GCash, Maya, the load SIM) had when the
    -- owner last typed it in. Its balance NOW is worked out from this plus
    -- everything after set_at (getWalletBalances), so a deleted service or a
    -- voided sale corrects it by itself.
    CREATE TABLE IF NOT EXISTS wallets (
      wallet TEXT PRIMARY KEY,        -- 'gcash' | 'maya' | ... | 'custom_1' (own name)
      balance REAL NOT NULL,
      set_at TEXT DEFAULT CURRENT_TIMESTAMP,
      name TEXT                       -- only for 'custom_N' wallets: what the owner called it
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,             -- 'cashin' | 'cashout' | 'load'
      wallet TEXT NOT NULL,           -- 'gcash' | 'maya' | 'load'
      amount REAL NOT NULL,
      fee REAL NOT NULL DEFAULT 0,    -- what the store earns
      drawer_change REAL NOT NULL,
      wallet_change REAL NOT NULL,
      done_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- v10: one receipt = one customer's basket (Scan to sell / Counter Mode).
    -- The sales point to it with sales.receipt_id. customer_id = put on
    -- that customer's utang (NULL = paid right away).
    CREATE TABLE IF NOT EXISTS receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      method TEXT NOT NULL DEFAULT 'cash',
      customer_id INTEGER REFERENCES customers(id)
    );

    -- v23: voided sales. A void used to delete the sale for good; now a copy
    -- is kept here first. It is NOT in "sales", so totals, reports and the
    -- streak skip it without having to remember to.
    CREATE TABLE IF NOT EXISTS voided_sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      receipt_id INTEGER,             -- the basket it was on (null = one-tap sale)
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price_each REAL NOT NULL,
      method TEXT NOT NULL,
      customer_name TEXT,             -- whose utang it was on (null = paid)
      sold_at TEXT,
      voided_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- v10: a finished trip to the supplier ("Done shopping" on the list),
    -- and what was bought on it (a copy, so it stays when the list is cleared)
    CREATE TABLE IF NOT EXISTS shopping_trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      done_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS shopping_trip_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trip_id INTEGER NOT NULL REFERENCES shopping_trips(id),
      product_id INTEGER REFERENCES products(id),
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL
    );

    -- v9: the shopping list. product_id NULL = a thing we don't sell yet
    -- (typed by hand). stocked = 1 once it was added to stock (restock).
    CREATE TABLE IF NOT EXISTS shopping_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER REFERENCES products(id),
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      checked INTEGER NOT NULL DEFAULT 0,
      stocked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      price REAL
    );

    -- v5: app settings as key → value pairs (e.g. key "owner_pin")
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS utang_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      amount REAL NOT NULL,
      paid_at TEXT DEFAULT CURRENT_TIMESTAMP,
      method TEXT NOT NULL DEFAULT 'cash',
      reference TEXT
    );

    -- v15: reference photos for Snap to identify (3-5 per loose product).
    -- A new table, so CREATE TABLE IF NOT EXISTS adds it on old phones too.
    CREATE TABLE IF NOT EXISTS snap_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      file TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migration: phones that made the products table before 2026-10-18 don't have
  // the `archived` column yet (CREATE TABLE IF NOT EXISTS doesn't change old tables).
  // PRAGMA table_info lists the table's columns. If `archived` is missing, add it.
  const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(products)");
  const hasArchived = columns.some((column) => column.name === "archived");
  if (!hasArchived) {
    await db.execAsync(
      "ALTER TABLE products ADD COLUMN archived INTEGER NOT NULL DEFAULT 0"
    );
  }

  // Migration 2 (v1.5): `track_stock`. Existing products keep tracking (1).
  const hasTrackStock = columns.some((column) => column.name === "track_stock");
  if (!hasTrackStock) {
    await db.execAsync(
      "ALTER TABLE products ADD COLUMN track_stock INTEGER NOT NULL DEFAULT 1"
    );
  }

  // Migration 3 (v3): utang_entries.from_sale. 1 = made by "Put on utang"
  // (the items were sold in the app, but no cash came in). Old entries get 0.
  const utangColumns = await db.getAllAsync<{ name: string }>(
    "PRAGMA table_info(utang_entries)"
  );
  const hasFromSale = utangColumns.some((column) => column.name === "from_sale");
  if (!hasFromSale) {
    await db.execAsync(
      "ALTER TABLE utang_entries ADD COLUMN from_sale INTEGER NOT NULL DEFAULT 0"
    );
  }

  // Migration 4: products.photo (file name of the product's photo, or NULL)
  const hasPhoto = columns.some((column) => column.name === "photo");
  if (!hasPhoto) {
    await db.execAsync("ALTER TABLE products ADD COLUMN photo TEXT");
  }

  // Migration 5 (v4): products.cost and sales.cost_each, for profit (tubo).
  // Both stay NULL until a cost is entered: "unknown", not 0.
  const hasCost = columns.some((column) => column.name === "cost");
  if (!hasCost) {
    await db.execAsync("ALTER TABLE products ADD COLUMN cost REAL");
  }
  const salesColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(sales)");
  const hasCostEach = salesColumns.some((column) => column.name === "cost_each");
  if (!hasCostEach) {
    await db.execAsync("ALTER TABLE sales ADD COLUMN cost_each REAL");
  }

  // Migration 6 (v7): products.category (text, NULL = none) and
  // products.favorite (1 = in "Quick sell" on Home)
  const hasCategory = columns.some((column) => column.name === "category");
  if (!hasCategory) {
    await db.execAsync("ALTER TABLE products ADD COLUMN category TEXT");
  }
  const hasFavorite = columns.some((column) => column.name === "favorite");
  if (!hasFavorite) {
    await db.execAsync("ALTER TABLE products ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0");
  }

  // Migration 7 (v8): how money came in. sales.method and utang_payments.method
  // = 'cash', 'gcash' or 'maya' (old rows: 'cash'); utang_payments.reference =
  // the GCash/Maya reference number (NULL for cash)
  const salesCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(sales)");
  if (!salesCols.some((column) => column.name === "method")) {
    await db.execAsync("ALTER TABLE sales ADD COLUMN method TEXT NOT NULL DEFAULT 'cash'");
  }
  const paymentCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(utang_payments)");
  if (!paymentCols.some((column) => column.name === "method")) {
    await db.execAsync("ALTER TABLE utang_payments ADD COLUMN method TEXT NOT NULL DEFAULT 'cash'");
  }
  if (!paymentCols.some((column) => column.name === "reference")) {
    await db.execAsync("ALTER TABLE utang_payments ADD COLUMN reference TEXT");
  }
  // v10: sales.receipt_id = which receipt (basket) a sale belongs to
  // (NULL = sold alone, e.g. from Home)
  const salesReceiptCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(sales)");
  if (!salesReceiptCols.some((column) => column.name === "receipt_id")) {
    await db.execAsync("ALTER TABLE sales ADD COLUMN receipt_id INTEGER");
  }
  // v10: utang_entries.receipt_id = the receipt this utang came from (Put on
  // utang in Scan to sell), so voiding the receipt also removes the utang
  const utangReceiptCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(utang_entries)");
  if (!utangReceiptCols.some((column) => column.name === "receipt_id")) {
    await db.execAsync("ALTER TABLE utang_entries ADD COLUMN receipt_id INTEGER");
  }
  // v10: shopping_list.price = what one costs at the supplier (NULL = not
  // typed; products then use their saved puhunan)
  const shoppingCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(shopping_list)");
  if (!shoppingCols.some((column) => column.name === "price")) {
    await db.execAsync("ALTER TABLE shopping_list ADD COLUMN price REAL");
  }
  // 2026-11-05: shopping_list.by_pack = 1 when the row is counted in the
  // product's pack ("2 cases"). The quantity is still saved in PIECES.
  if (!shoppingCols.some((column) => column.name === "by_pack")) {
    await db.execAsync("ALTER TABLE shopping_list ADD COLUMN by_pack INTEGER NOT NULL DEFAULT 0");
  }

  // 2026-11-10: receipts.cash_given = the cash the customer handed over (from
  // Sukli). NULL = not entered. The change is worked out: cash_given - total.
  const receiptCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(receipts)");
  if (!receiptCols.some((column) => column.name === "cash_given")) {
    await db.execAsync("ALTER TABLE receipts ADD COLUMN cash_given REAL");
  }

  // v24 (1.11): receipts.wallet_seen = did the owner see a GCash / Maya payment
  // in the wallet's own app? 0 = not yet (it's on Home's list), 1 = yes.
  // NULL = never asked: cash, utang, and every sale from before 1.11.
  if (!receiptCols.some((column) => column.name === "wallet_seen")) {
    await db.execAsync("ALTER TABLE receipts ADD COLUMN wallet_seen INTEGER");
  }

  // v11: customers.phone (for SMS reminders) and customers.utang_limit
  // (warn before their utang goes over it). NULL = not set.
  const customerCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(customers)");
  if (!customerCols.some((column) => column.name === "phone")) {
    await db.execAsync("ALTER TABLE customers ADD COLUMN phone TEXT");
  }
  if (!customerCols.some((column) => column.name === "utang_limit")) {
    await db.execAsync("ALTER TABLE customers ADD COLUMN utang_limit REAL");
  }
  // v13: promise to pay: a local date "2026-10-25" + a short note ("sahod").
  // NULL = no promise.
  if (!customerCols.some((column) => column.name === "promise_date")) {
    await db.execAsync("ALTER TABLE customers ADD COLUMN promise_date TEXT");
  }
  if (!customerCols.some((column) => column.name === "promise_note")) {
    await db.execAsync("ALTER TABLE customers ADD COLUMN promise_note TEXT");
  }
  // v24 (1.11): when a paid-up customer was deleted (deletePaidCustomer).
  // The row stays, without their name, so old totals don't change. NULL = in use.
  if (!customerCols.some((column) => column.name === "deleted_at")) {
    await db.execAsync("ALTER TABLE customers ADD COLUMN deleted_at TEXT");
  }

  // v12: products.pack_name ("case") + products.pack_size (24 pieces), for
  // restocking by the pack. NULL = no pack. Stock stays in pieces.
  const productCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(products)");
  if (!productCols.some((column) => column.name === "pack_name")) {
    await db.execAsync("ALTER TABLE products ADD COLUMN pack_name TEXT");
  }
  if (!productCols.some((column) => column.name === "pack_size")) {
    await db.execAsync("ALTER TABLE products ADD COLUMN pack_size INTEGER");
  }
  // v14: products.other_names ("yelo, ice tubig"), so search finds loose
  // items by the word the customer says. NULL = none.
  if (!productCols.some((column) => column.name === "other_names")) {
    await db.execAsync("ALTER TABLE products ADD COLUMN other_names TEXT");
  }
  // v20: products.pack_price (₱150 for a pack of 20), to sell a whole pack.
  // NULL = no pack price.
  if (!productCols.some((column) => column.name === "pack_price")) {
    await db.execAsync("ALTER TABLE products ADD COLUMN pack_price REAL");
  }

  // v16: snap_photos.embedding = the photo's 1024 numbers from the Snap model
  // (src/snap.ts), saved as raw bytes (BLOB). NULL = not read yet.
  const snapCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(snap_photos)");
  if (!snapCols.some((column) => column.name === "embedding")) {
    await db.execAsync("ALTER TABLE snap_photos ADD COLUMN embedding BLOB");
  }
  // v17: snap_photos.learned = 1 for photos Snap kept after a sale
  // (learnFromSnap in src/snap.ts), 0 for the ones I took myself
  if (!snapCols.some((column) => column.name === "learned")) {
    await db.execAsync("ALTER TABLE snap_photos ADD COLUMN learned INTEGER NOT NULL DEFAULT 0");
  }
  // v18 (1.9.0): restocks.expires_on = when that delivery expires, as date
  // text "2026-12-20". NULL = no date given (all old restocks, and restocks
  // where I picked "No date").
  const restockCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(restocks)");
  if (!restockCols.some((column) => column.name === "expires_on")) {
    await db.execAsync("ALTER TABLE restocks ADD COLUMN expires_on TEXT");
  }
  // v19 (1.9.0): pieces taken off the shelf because they expired (a loss).
  // cost_each = the puhunan of one piece at that moment (NULL = not known),
  // so the loss in pesos stays right even if the puhunan changes later.
  // reason = 'expired', or 'own_use' (1.11: the family took it, takeForHome).
  // A new table, so CREATE TABLE IF NOT EXISTS adds it on old phones too.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS pull_outs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      cost_each REAL,
      reason TEXT NOT NULL DEFAULT 'expired',
      pulled_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  // v22: pull_outs.expires_on = the expiry date of the pieces taken off, so
  // nextToExpire knows they're gone (without it, the same pieces were offered
  // again). Old pull-outs get the date of the newest delivery that had already
  // expired when they were pulled.
  const pullOutCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(pull_outs)");
  if (!pullOutCols.some((column) => column.name === "expires_on")) {
    await db.withTransactionAsync(async () => {
      await db.execAsync("ALTER TABLE pull_outs ADD COLUMN expires_on TEXT");
      await db.execAsync(`
        UPDATE pull_outs SET expires_on = (
          SELECT expires_on FROM restocks
          WHERE restocks.product_id = pull_outs.product_id
            AND restocks.restocked_at <= pull_outs.pulled_at
            AND restocks.expires_on < date(pull_outs.pulled_at, 'localtime')
          ORDER BY restocks.id DESC LIMIT 1
        )
      `);
    });
  }

  // v20 (1.9.0): price change history. One row each time a product's selling
  // price or puhunan really changed (down too), so the product screen can
  // show "puhunan ₱14 → ₱15 on Oct 3". old_ / new_ cost may be NULL (= no
  // puhunan saved). source = where it changed: 'edit' (Edit screen),
  // 'restock' (Done shopping with a typed price), 'price_later' ("What's
  // the price?"). A new table, so old phones get it too.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS price_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      old_price REAL NOT NULL,
      new_price REAL NOT NULL,
      old_cost REAL,
      new_cost REAL,
      source TEXT NOT NULL,
      changed_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_price_changes_product ON price_changes (product_id);
  `);

  // v23 (1.11): what the store writes down for a GCash / Maya cash-in or
  // cash-out: who, their number, the reference number, a note. NULL = empty.
  const serviceCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(services)");
  for (const name of ["customer_name", "customer_number", "reference", "note"]) {
    if (!serviceCols.some((column) => column.name === name)) {
      await db.execAsync(`ALTER TABLE services ADD COLUMN ${name} TEXT`);
    }
  }

  // Indexes: like the index at the back of a book, SQLite finds rows by
  // these columns without reading the whole table (Home totals, reports,
  // utang balances and Snap read them all the time). IF NOT EXISTS = only
  // made once; they update by themselves.
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_sales_sold_at ON sales (sold_at);
    CREATE INDEX IF NOT EXISTS idx_sales_product ON sales (product_id);
    CREATE INDEX IF NOT EXISTS idx_utang_entries_customer ON utang_entries (customer_id);
    CREATE INDEX IF NOT EXISTS idx_utang_payments_customer ON utang_payments (customer_id);
    CREATE INDEX IF NOT EXISTS idx_snap_photos_product ON snap_photos (product_id);
    CREATE INDEX IF NOT EXISTS idx_sales_receipt ON sales (receipt_id);
    CREATE INDEX IF NOT EXISTS idx_sales_method_sold_at ON sales (method, sold_at);
    CREATE INDEX IF NOT EXISTS idx_utang_entries_created ON utang_entries (created_at);
    CREATE INDEX IF NOT EXISTS idx_utang_payments_paid ON utang_payments (paid_at);
    CREATE INDEX IF NOT EXISTS idx_services_wallet_done ON services (wallet, done_at);
  `);

  // v18: "Not an item" photos for Snap: the empty counter, a hand, a face.
  // A view that looks more like these than like any product is ignored.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS snap_nothing (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file TEXT NOT NULL,
      embedding BLOB,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // v19: how many times in a row Snap's number 1 was the right item (picked
  // from the 3 choices, no Undo). Enough right picks = Snap may sell that
  // item by itself (src/snap.ts, EARN_PICKS). A wrong one sets it back to 0.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS snap_trust (
      product_id INTEGER PRIMARY KEY REFERENCES products(id),
      right_picks INTEGER NOT NULL DEFAULT 0
    );
  `);

  // v21: Train Snap's dots. One row = one side of an item that Snap guessed
  // right in the game (src/app/train-snap.tsx), as its 1024 numbers, so the
  // same side can't count twice. Dots never let Snap sell by itself.
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS snap_dots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      embedding BLOB NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // A new install starts with NO products (no sample ones): the store adds
  // its own (Add, Scan, or Essentials). Phones that already have products
  // keep them, nothing is deleted here.
}

// Turn one SQLite row into an app Product.
function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    stock: row.stock,
    lowStockLevel: row.low_stock_level,
    barcode: row.barcode,
    trackStock: row.track_stock === 1, // 1 → true, 0 → false
    photo: row.photo,
    cost: row.cost,
    category: row.category,
    favorite: row.favorite === 1,
    packName: row.pack_name,
    packSize: row.pack_size,
    packPrice: row.pack_price,
    otherNames: row.other_names,
  };
}

// Read every product that isn't archived, sorted A to Z by name.
// (archived: 0 = in use, 1 = removed. SQLite has no true/false, so we use 0 and 1.)
export async function getAllProducts(db: SQLiteDatabase): Promise<Product[]> {
  const rows = await db.getAllAsync<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE archived = 0 ORDER BY name`
  );
  return rows.map(rowToProduct);
}

// Read one product by its id. Gives back null if there's no product with that id.
export async function getProductById(db: SQLiteDatabase, id: number): Promise<Product | null> {
  const row = await db.getFirstAsync<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`,
    id
  );

  if (row === null) {
    return null;
  }
  return rowToProduct(row);
}

// Find the product with this barcode (removed ones too). null = no product has it.
export async function getProductByBarcode(
  db: SQLiteDatabase,
  barcode: string
): Promise<Product | null> {
  const row = await db.getFirstAsync<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE barcode = ?`,
    barcode
  );

  if (row === null) {
    return null;
  }
  return rowToProduct(row);
}

// Like getProductByBarcode, but only products in use (not removed).
export async function getActiveProductByBarcode(
  db: SQLiteDatabase,
  barcode: string
): Promise<Product | null> {
  const row = await db.getFirstAsync<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE barcode = ? AND archived = 0`,
    barcode
  );

  if (row === null) {
    return null;
  }
  return rowToProduct(row);
}

// One barcode = one product. Throws an error if ANOTHER product already has
// this barcode. `ownId` = the product being edited (it may keep its own code);
// use null when adding a new product.
export async function checkBarcodeIsFree(
  db: SQLiteDatabase,
  barcode: string | null,
  ownId: number | null
) {
  if (barcode === null) {
    return; // no barcode, nothing to check
  }
  const owner = await getProductByBarcode(db, barcode);
  if (owner !== null && owner.id !== ownId) {
    throw new Error(`This barcode is already on "${owner.name}".`);
  }
}

// Only products at or below their low-stock level, emptiest first.
// This is the shopping list for the next supplier trip.
export async function getLowStockProducts(db: SQLiteDatabase): Promise<Product[]> {
  const rows = await db.getAllAsync<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products
     WHERE stock <= low_stock_level AND archived = 0 AND track_stock = 1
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
  barcode: string | null;
  trackStock: boolean;
  photo: string | null;
  cost: number | null;
  category: string | null;
  packName: string | null;
  packSize: number | null;
  packPrice: number | null;
  otherNames: string | null;
};

// Gives back the new product's id (shopping list: to link the list row)
export async function addProduct(db: SQLiteDatabase, product: NewProduct): Promise<number> {
  const result = await db.runAsync(
    "INSERT INTO products (name, price, stock, low_stock_level, barcode, track_stock, photo, cost, category, pack_name, pack_size, pack_price, other_names) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    product.name,
    product.price,
    product.stock,
    product.lowStockLevel,
    product.barcode,
    product.trackStock ? 1 : 0, // true → 1, false → 0
    product.photo,
    product.cost,
    product.category,
    product.packName,
    product.packSize,
    product.packPrice,
    product.otherNames
  );
  // lastInsertRowId = the id SQLite just gave the new row
  return result.lastInsertRowId;
}

// ─── Price change history (v20) ───────────────────────────────────────

// Where a price change came from. A "union type": `source` may only be one of
// these three words, so a typo like "restok" is a red error in the editor.
export type PriceChangeSource = "edit" | "restock" | "price_later";

// Two money amounts are "the same" when they differ by less than half a
// centavo (decimals like 12.5 can come back as 12.4999999 from math).
// null (no puhunan) is only the same as null.
function sameMoney(a: number | null, b: number | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return Math.abs(a - b) < 0.005;
}

// Call this INSIDE a transaction, BEFORE the UPDATE that changes the product:
// it reads the price and puhunan as they are now, compares them with the new
// ones, and saves one price_changes row only if something really changed.
// (Reading first matters: after the UPDATE, the old numbers are gone.)
async function recordPriceChange(
  db: SQLiteDatabase,
  productId: number,
  newPrice: number,
  newCost: number | null,
  source: PriceChangeSource
) {
  const now = await db.getFirstAsync<{ price: number; cost: number | null }>(
    "SELECT price, cost FROM products WHERE id = ?",
    productId
  );
  if (now === null) {
    return; // no such product: nothing to compare
  }
  if (sameMoney(now.price, newPrice) && sameMoney(now.cost, newCost)) {
    return; // nothing changed (e.g. Edit only renamed it)
  }
  await db.runAsync(
    "INSERT INTO price_changes (product_id, old_price, new_price, old_cost, new_cost, source) VALUES (?, ?, ?, ?, ?, ?)",
    productId,
    now.price,
    newPrice,
    now.cost,
    newCost,
    source
  );
}

// How many price changes a product has (used by the product screen)
export async function countPriceChanges(db: SQLiteDatabase, productId: number): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM price_changes WHERE product_id = ?",
    productId
  );
  return row !== null ? row.n : 0;
}

// One row of the product screen's "Price changes" sheet.
// `number | null`: the puhunan may be missing (null = no puhunan saved).
export type PriceChange = {
  id: number;
  oldPrice: number;
  newPrice: number;
  oldCost: number | null;
  newCost: number | null;
  source: PriceChangeSource;
  changedAt: string; // "2026-12-10 14:05:00" in the phone's own time
};

// A product's price changes, newest first. changed_at is saved in UTC
// (CURRENT_TIMESTAMP), so 'localtime' turns it into the phone's time: a
// change made at 7 am in Manila doesn't show as the day before.
export async function getPriceChanges(db: SQLiteDatabase, productId: number): Promise<PriceChange[]> {
  return await db.getAllAsync<PriceChange>(
    `SELECT id,
            old_price AS oldPrice,
            new_price AS newPrice,
            old_cost AS oldCost,
            new_cost AS newCost,
            source,
            datetime(changed_at, 'localtime') AS changedAt
     FROM price_changes
     WHERE product_id = ?
     ORDER BY changed_at DESC, id DESC`,
    productId
  );
}

// Change a product's name, price, low-stock level and barcode.
// Stock is left alone on purpose: it only changes through sell and restock.
// A changed price or puhunan is written to price_changes in the SAME
// transaction: both happen, or neither.
export async function updateProduct(db: SQLiteDatabase, id: number, product: NewProduct) {
  await runInTransaction(db, async () => {
    await recordPriceChange(db, id, product.price, product.cost, "edit");
    await db.runAsync(
      "UPDATE products SET name = ?, price = ?, low_stock_level = ?, barcode = ?, track_stock = ?, photo = ?, cost = ?, category = ?, pack_name = ?, pack_size = ?, pack_price = ?, other_names = ? WHERE id = ?",
      product.name,
      product.price,
      product.lowStockLevel,
      product.barcode,
      product.trackStock ? 1 : 0,
      product.photo,
      product.cost,
      product.category,
      product.packName,
      product.packSize,
      product.packPrice,
      product.otherNames,
      id
    );
  });
}

// Every product photo's file name, removed products too (Shrink old photos)
export async function getProductPhotoNames(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ photo: string }>(
    "SELECT DISTINCT photo FROM products WHERE photo IS NOT NULL AND photo != ''"
  );
  return rows.map((row) => row.photo);
}

// Start fresh: how many products (removed ones too) and sales would go
export async function countForDeleteAll(db: SQLiteDatabase): Promise<{ products: number; sales: number }> {
  const products = await db.getFirstAsync<{ total: number }>("SELECT COUNT(*) AS total FROM products");
  const sales = await db.getFirstAsync<{ total: number }>("SELECT COUNT(*) AS total FROM sales");
  return { products: products?.total ?? 0, sales: sales?.total ?? 0 };
}

// Start fresh: every product and everything made from products goes.
// What people owe stays: their utang is real, even if the sale is gone. It
// stops counting as "from a sale", or the report would subtract it from sales
// that aren't there any more. Customers, payments, expenses, closing history,
// settings and "Not an item" photos stay too.
// (Call through deleteAllProductsSafely in backup.ts: that saves a copy first.)
export async function deleteAllProducts(db: SQLiteDatabase) {
  await runInTransaction(db, async () => {
    await db.runAsync("UPDATE utang_entries SET from_sale = 0, receipt_id = NULL");
    for (const table of [
      "sales",
      "voided_sales",
      "receipts",
      "restocks",
      "stock_counts",
      "pull_outs",
      "shopping_list",
      "shopping_trip_items",
      "shopping_trips",
      "snap_photos",
      "snap_trust",
      "snap_dots",
      "price_changes",
      "products",
    ]) {
      await db.runAsync(`DELETE FROM ${table}`);
    }
    // The streak's record came from those sales
    await db.runAsync("DELETE FROM settings WHERE key IN ('streak_record', 'streak_asked', 'snap_mixups')");
  });
  snapLibraryChanged(); // the Snap photos went with the products
}

// Save a new photo for a product (the Catalogue's "Take photo" button).
// `photo` = the file name from takeProductPhoto() in src/photos.ts.
// Give a product a barcode (e.g. its printed label's code, src/labels.ts)
export async function setProductBarcode(db: SQLiteDatabase, id: number, barcode: string) {
  await db.runAsync("UPDATE products SET barcode = ? WHERE id = ?", barcode, id);
}

export async function setProductPhoto(db: SQLiteDatabase, id: number, photo: string) {
  await db.runAsync("UPDATE products SET photo = ? WHERE id = ?", photo, id);
}

// "Remove" a product: hide it from every list, but keep the row so its
// old sales and restocks still point at a real product (see vault decision).
export async function archiveProduct(db: SQLiteDatabase, id: number) {
  await db.runAsync("UPDATE products SET archived = 1 WHERE id = ?", id);
  snapLibraryChanged(); // Snap stops comparing with its photos
}

// Removed (archived) products, A to Z.
export async function getArchivedProducts(db: SQLiteDatabase): Promise<Product[]> {
  const rows = await db.getAllAsync<ProductRow>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE archived = 1 ORDER BY name`
  );
  return rows.map(rowToProduct);
}

// Bring a removed product back into the lists.
export async function unarchiveProduct(db: SQLiteDatabase, id: number) {
  await db.runAsync("UPDATE products SET archived = 0 WHERE id = ?", id);
  snapLibraryChanged(); // Snap compares with its photos again
}

// Sell some pieces: lower the stock and record the sale.
// withTransactionAsync means "all or nothing": if the second step fails,
// the first one is undone too, so stock and sales never disagree.
// Gives back the new sale's id, or null if there wasn't enough stock (nothing sold).
// `amount?` is OPTIONAL (the ? means it can be left out): for loose items sold
// by peso amount (ice ₱10). Then that amount is the price, and the cost is
// unknown (null), because the product's cost is per piece, not per peso.
export async function sell(
  db: SQLiteDatabase,
  product: Product,
  quantity: number,
  amount?: number
): Promise<number | null> {
  let saleId: number | null = null;
  // Left out → undefined → the normal price and cost
  const priceEach = amount !== undefined ? amount : product.price;
  const costEach = amount !== undefined ? null : product.cost;

  // Safety net: a product with no price yet (0) is never sold for ₱0. Screens
  // call askPrice() first, so this should never happen.
  if (priceEach <= 0) {
    throw new Error("sell(): product " + product.id + " has no price yet");
  }

  await runInTransaction(db, async () => {
    // Loose items (trackStock false) skip this: no stock to lower
    if (product.trackStock) {
      // `AND stock >= ?` makes sure the stock can never go below 0
      const result = await db.runAsync(
        "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
        quantity,
        product.id,
        quantity
      );

      // result.changes = how many rows were updated. 0 means not enough stock.
      if (result.changes === 0) {
        return;
      }
    }

    // Save the price at the time of the sale (prices can change later)
    const insert = await db.runAsync(
      "INSERT INTO sales (product_id, quantity, price_each, cost_each) VALUES (?, ?, ?, ?)",
      product.id,
      quantity,
      priceEach,
      costEach // the cost at the time of the sale (null = unknown)
    );
    // lastInsertRowId = the id SQLite gave the new row
    saleId = insert.lastInsertRowId;
  });

  return saleId;
}

// v20: sell ONE WHOLE PACK at its pack price (a pack of 20 for ₱150).
// Saved as one sale of 20 pieces at ₱7.50 each, so totals, tubo, receipts
// and reports stay right without a new kind of sale. Stock goes down by 20.
// Gives back the sale id, or null (no pack price, or not enough stock).
export async function sellPack(db: SQLiteDatabase, product: Product): Promise<number | null> {
  if (product.packPrice === null || product.packSize === null || product.packSize < 2) {
    return null;
  }
  const pieces = product.packSize;
  const priceEach = product.packPrice / pieces;
  let saleId: number | null = null;
  await runInTransaction(db, async () => {
    if (product.trackStock) {
      const result = await db.runAsync(
        "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
        pieces,
        product.id,
        pieces
      );
      if (result.changes === 0) {
        return; // not a whole pack left
      }
    }
    const insert = await db.runAsync(
      "INSERT INTO sales (product_id, quantity, price_each, cost_each) VALUES (?, ?, ?, ?)",
      product.id,
      pieces,
      priceEach,
      product.cost
    );
    saleId = insert.lastInsertRowId;
  });
  return saleId;
}

// Count the shelf: set the stock to what's really there, and save the
// difference in stock_counts so it isn't hidden.
// Gives back the difference: counted - expected (e.g. -3 = 3 missing).
export async function countStock(
  db: SQLiteDatabase,
  productId: number,
  counted: number
): Promise<number> {
  let difference = 0;

  await runInTransaction(db, async () => {
    // What the app thinks is on the shelf right now
    const row = await db.getFirstAsync<{ stock: number }>(
      "SELECT stock FROM products WHERE id = ?",
      productId
    );
    if (row === null) {
      throw new Error("Product not found.");
    }
    const expected = row.stock;
    difference = counted - expected;

    await db.runAsync(
      "INSERT INTO stock_counts (product_id, expected, counted) VALUES (?, ?, ?)",
      productId,
      expected,
      counted
    );
    await db.runAsync("UPDATE products SET stock = ? WHERE id = ?", counted, productId);
  });

  return difference;
}

// The newest count of a product, for the detail screen. null = never counted.
export type LastCount = {
  expected: number;
  counted: number;
  countedAt: string; // local time as text, e.g. "2026-10-18 14:05:00"
};

export async function getLastCount(
  db: SQLiteDatabase,
  productId: number
): Promise<LastCount | null> {
  // datetime(..., 'localtime') turns the saved UTC time into Philippine time
  const row = await db.getFirstAsync<{
    expected: number;
    counted: number;
    counted_at: string;
  }>(
    `SELECT expected, counted, datetime(counted_at, 'localtime') AS counted_at
     FROM stock_counts
     WHERE product_id = ?
     ORDER BY id DESC
     LIMIT 1`,
    productId
  );

  if (row === null) {
    return null;
  }
  return {
    expected: row.expected,
    counted: row.counted,
    countedAt: row.counted_at,
  };
}

// The newest sale, with the product's name, for the Undo bar.
export type RecentSale = {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  // true = this sale is in a basket put on someone's utang. The `?` means it
  // can be left out (screens that just sold something leave it out = false).
  onUtang?: boolean;
  // What this sale cost in pesos (pieces × the price it was sold at). Only
  // getRecentSale fills it in: Sukli needs it after an Undo.
  amount?: number;
};

// Only sales from the last 5 minutes count, so Undo is for fixing a wrong tap,
// not for changing old history. Gives back null if there's no recent sale.
export async function getRecentSale(db: SQLiteDatabase): Promise<RecentSale | null> {
  // JOIN connects each sale to its product, so we can get the product's name too
  const row = await db.getFirstAsync<{
    id: number;
    product_id: number;
    name: string;
    quantity: number;
    price_each: number;
    on_utang: number;
  }>(
    `SELECT sales.id, sales.product_id, products.name, sales.quantity, sales.price_each,
            (SELECT COUNT(*) FROM receipts
             WHERE receipts.id = sales.receipt_id AND receipts.customer_id IS NOT NULL) AS on_utang
     FROM sales
     JOIN products ON products.id = sales.product_id
     WHERE sales.sold_at >= datetime('now', '-5 minutes')
     ORDER BY sales.id DESC
     LIMIT 1`
  );

  if (row === null) {
    return null;
  }
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.name,
    quantity: row.quantity,
    onUtang: row.on_utang > 0,
    // Round to whole centavos (0.1 + 0.2 is not exactly 0.3 in JS)
    amount: Math.round(row.quantity * row.price_each * 100) / 100,
  };
}

// Copy the sales that are about to be voided into voided_sales. `where`
// picks them: one sale, or every sale on a receipt.
async function keepVoided(db: SQLiteDatabase, where: "sales.id = ?" | "sales.receipt_id = ?", value: number) {
  await db.runAsync(
    `INSERT INTO voided_sales
       (sale_id, receipt_id, product_id, quantity, price_each, method, sold_at, customer_name)
     SELECT sales.id, sales.receipt_id, sales.product_id, sales.quantity,
            sales.price_each, sales.method, sales.sold_at, customers.name
     FROM sales
     LEFT JOIN receipts ON receipts.id = sales.receipt_id
     LEFT JOIN customers ON customers.id = receipts.customer_id
     WHERE ${where}`,
    value
  );
}

// Undo a sale: put the pieces back in stock and move the sale to voided_sales.
// In a transaction so stock and sales stay in agreement.
// A sale on someone's utang is refused: deleting only the sale would leave the
// customer owing for it. Its receipt removes both ([[Utang sale changed outside its receipt]]).
export async function undoSale(db: SQLiteDatabase, sale: RecentSale) {
  const onUtang = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM sales
     JOIN receipts ON receipts.id = sales.receipt_id
     WHERE sales.id = ? AND receipts.customer_id IS NOT NULL`,
    sale.id
  );
  if (onUtang !== null && onUtang.count > 0) {
    throw new Error("This sale is on utang. Void it in Sales records to remove the sale and the utang together.");
  }
  await runInTransaction(db, async () => {
    await db.runAsync(
      // Only products that track stock get pieces back
      "UPDATE products SET stock = stock + ? WHERE id = ? AND track_stock = 1",
      sale.quantity,
      sale.productId
    );
    await keepVoided(db, "sales.id = ?", sale.id);
    await db.runAsync("DELETE FROM sales WHERE id = ?", sale.id);
  });
}

// Add stock when a delivery arrives, and record the restock.
// `newCost?` is optional: when the supplier's price changed, the product's
// cost (puhunan) is updated in the same step, so new sales get the new cost.
// `expiresOn?` is optional too: the delivery's expiry date ("2026-12-20").
// Left out (or null) = no date, like every restock before 1.9.0.
export async function restock(
  db: SQLiteDatabase,
  productId: number,
  quantity: number,
  newCost?: number,
  expiresOn?: string | null
): Promise<number> {
  let restockId = 0;
  await runInTransaction(db, async () => {
    await db.runAsync(
      "UPDATE products SET stock = stock + ? WHERE id = ?",
      quantity,
      productId
    );

    const result = await db.runAsync(
      "INSERT INTO restocks (product_id, quantity, expires_on) VALUES (?, ?, ?)",
      productId,
      quantity,
      expiresOn ?? null
    );
    restockId = result.lastInsertRowId;

    if (newCost !== undefined) {
      // The price stays the same, only the puhunan may change. We read the
      // price first so recordPriceChange gets "new price = old price".
      const current = await db.getFirstAsync<{ price: number }>(
        "SELECT price FROM products WHERE id = ?",
        productId
      );
      if (current !== null) {
        await recordPriceChange(db, productId, current.price, newCost, "restock");
      }
      await db.runAsync("UPDATE products SET cost = ? WHERE id = ?", newCost, productId);
    }

    // It arrived: tick it on the shopping list (and mark it as in stock)
    await db.runAsync(
      "UPDATE shopping_list SET checked = 1, stocked = 1 WHERE product_id = ? AND stocked = 0",
      productId
    );
  });
  // The new restocks row's id (for Undo)
  return restockId;
}

// Add Product with a starting stock AND an expiry date: remember that stock as
// its first delivery (a restocks row), so "Next to expire" and the bell know
// its date. The stock itself is already in products.stock (addProduct), so
// this does NOT add stock again. Without a date nothing is saved here.
export async function addStartingBatch(
  db: SQLiteDatabase,
  productId: number,
  quantity: number,
  expiresOn: string
) {
  await db.runAsync(
    "INSERT INTO restocks (product_id, quantity, expires_on) VALUES (?, ?, ?)",
    productId,
    quantity,
    expiresOn
  );
}

// How many pieces each product got at its LAST restock: { productId: pieces }
// (the restock picker's "Same as last time" chip)
// One delivery of a product: how many pieces came, and when they expire
// ("2026-12-20", or null = no date given). See src/expiry.ts → nextToExpire.
export type RestockBatch = {
  quantity: number;
  expiresOn: string | null;
  restockedAt: string; // UTC, like every saved time
};

// Expired pieces already taken off the shelf (one pull_outs row)
export type PulledBatch = {
  quantity: number;
  expiresOn: string;
  pulledAt: string;
};

// A product's restocks, NEWEST first (the pieces on the shelf now are
// mostly from the newest deliveries: the older ones were sold first)
export async function getRestockBatches(db: SQLiteDatabase, productId: number): Promise<RestockBatch[]> {
  const rows = await db.getAllAsync<{ quantity: number; expires_on: string | null; restocked_at: string }>(
    "SELECT quantity, expires_on, restocked_at FROM restocks WHERE product_id = ? ORDER BY id DESC",
    productId
  );
  const batches: RestockBatch[] = [];
  for (const row of rows) {
    batches.push({ quantity: row.quantity, expiresOn: row.expires_on, restockedAt: row.restocked_at });
  }
  return batches;
}

// A product's pulled-out pieces, with their expiry date
export async function getPulledBatches(db: SQLiteDatabase, productId: number): Promise<PulledBatch[]> {
  const all = await getAllPulledBatches(db);
  return all[productId] ?? [];
}

// The same for every product at once: { productId: [pulled] }
export async function getAllPulledBatches(db: SQLiteDatabase): Promise<Record<number, PulledBatch[]>> {
  const rows = await db.getAllAsync<{ product_id: number; quantity: number; expires_on: string; pulled_at: string }>(
    "SELECT product_id, quantity, expires_on, pulled_at FROM pull_outs WHERE expires_on IS NOT NULL"
  );
  const pulled: Record<number, PulledBatch[]> = {};
  for (const row of rows) {
    if (pulled[row.product_id] === undefined) {
      pulled[row.product_id] = [];
    }
    pulled[row.product_id].push({ quantity: row.quantity, expiresOn: row.expires_on, pulledAt: row.pulled_at });
  }
  return pulled;
}

// Take expired pieces off the shelf: stock goes down and the loss is written
// in pull_outs (with the puhunan of one piece). Gives back the new row's id
// (for Undo). Throws if there aren't that many in stock.
// expiresOn = the date of the pieces being taken off.
export async function pullOut(
  db: SQLiteDatabase,
  productId: number,
  quantity: number,
  expiresOn: string
): Promise<number> {
  let pullOutId = 0;
  await runInTransaction(db, async () => {
    const row = await db.getFirstAsync<{ stock: number; cost: number | null }>(
      "SELECT stock, cost FROM products WHERE id = ?",
      productId
    );
    if (row === null) {
      throw new Error("Product not found.");
    }
    if (quantity > row.stock) {
      throw new Error(`Only ${row.stock} in stock.`);
    }
    await db.runAsync("UPDATE products SET stock = stock - ? WHERE id = ?", quantity, productId);
    const result = await db.runAsync(
      "INSERT INTO pull_outs (product_id, quantity, cost_each, expires_on) VALUES (?, ?, ?, ?)",
      productId,
      quantity,
      row.cost,
      expiresOn
    );
    pullOutId = result.lastInsertRowId;
  });
  return pullOutId;
}

// "Kuha sa tindahan": the family takes something for the house. Stock goes
// down, but it's not a sale: no money came in, so no sales total changes.
// Saved in pull_outs like expired pieces, with the reason 'own_use' and no
// expiry date (so nextToExpire never thinks a whole batch was pulled out).
// Gives back the new row's id: undoPullOut(db, id) puts it back.
export async function takeForHome(db: SQLiteDatabase, productId: number, quantity: number): Promise<number> {
  let takeId = 0;
  await runInTransaction(db, async () => {
    const row = await db.getFirstAsync<{ stock: number; cost: number | null }>(
      "SELECT stock, cost FROM products WHERE id = ?",
      productId
    );
    if (row === null) {
      throw new Error("Product not found.");
    }
    if (quantity > row.stock) {
      throw new Error(`Only ${row.stock} in stock.`);
    }
    await db.runAsync("UPDATE products SET stock = stock - ? WHERE id = ?", quantity, productId);
    const result = await db.runAsync(
      "INSERT INTO pull_outs (product_id, quantity, cost_each, reason) VALUES (?, ?, ?, 'own_use')",
      productId,
      quantity,
      row.cost
    );
    takeId = result.lastInsertRowId;
  });
  return takeId;
}

// What the family took in a calendar month (Monthly report)
export type MonthOwnUse = {
  pieces: number;
  cost: number; // at puhunan, only the pieces that had one
  piecesWithoutCost: number; // pieces with no puhunan saved (not in cost)
};

export async function getMonthOwnUse(db: SQLiteDatabase, month: MonthText): Promise<MonthOwnUse> {
  const bounds = monthBoundsUtc(month);
  const row = await db.getFirstAsync<{ pieces: number; cost: number; without_cost: number }>(
    `SELECT COALESCE(SUM(quantity), 0) AS pieces,
            COALESCE(SUM(quantity * cost_each), 0) AS cost,
            COALESCE(SUM(CASE WHEN cost_each IS NULL THEN quantity ELSE 0 END), 0) AS without_cost
     FROM pull_outs
     WHERE reason = 'own_use' AND pulled_at >= ? AND pulled_at < ?`,
    bounds.start,
    bounds.end
  );
  if (row === null) {
    return { pieces: 0, cost: 0, piecesWithoutCost: 0 };
  }
  return { pieces: row.pieces, cost: Math.round(row.cost * 100) / 100, piecesWithoutCost: row.without_cost };
}

// Undo a pull-out (or a take for the house): the pieces go back into stock
// and the row is gone
export async function undoPullOut(db: SQLiteDatabase, pullOutId: number) {
  await runInTransaction(db, async () => {
    const row = await db.getFirstAsync<{ product_id: number; quantity: number }>(
      "SELECT product_id, quantity FROM pull_outs WHERE id = ?",
      pullOutId
    );
    if (row === null) {
      return; // already undone
    }
    await db.runAsync("UPDATE products SET stock = stock + ? WHERE id = ?", row.quantity, row.product_id);
    await db.runAsync("DELETE FROM pull_outs WHERE id = ?", pullOutId);
  });
}

// The bell: restocks of every product that has at least one dated restock,
// grouped per product, newest first: { productId: [batches] }.
// Undated restocks of those products are included too, because nextToExpire
// needs every delivery to work out which pieces are still on the shelf.
// One query for all products (not one per product).
export async function getAllDatedRestockBatches(db: SQLiteDatabase): Promise<Record<number, RestockBatch[]>> {
  const rows = await db.getAllAsync<{
    product_id: number;
    quantity: number;
    expires_on: string | null;
    restocked_at: string;
  }>(
    `SELECT product_id, quantity, expires_on, restocked_at FROM restocks
     WHERE product_id IN (SELECT DISTINCT product_id FROM restocks WHERE expires_on IS NOT NULL)
     ORDER BY product_id, id DESC`
  );
  const batches: Record<number, RestockBatch[]> = {};
  for (const row of rows) {
    if (batches[row.product_id] === undefined) {
      batches[row.product_id] = []; // this product's first row: start its list
    }
    batches[row.product_id].push({ quantity: row.quantity, expiresOn: row.expires_on, restockedAt: row.restocked_at });
  }
  return batches;
}

export async function getLastRestockAmounts(db: SQLiteDatabase): Promise<Record<number, number>> {
  const rows = await db.getAllAsync<{ product_id: number; quantity: number }>(
    `SELECT product_id, quantity FROM restocks
     WHERE id IN (SELECT MAX(id) FROM restocks GROUP BY product_id)`
  );
  const amounts: Record<number, number> = {};
  for (const row of rows) {
    amounts[row.product_id] = row.quantity;
  }
  return amounts;
}

// Undo a restock (the quick +1 case on Low stock): stock back down and the
// restocks row gone. The puhunan isn't touched (a quick restock never changes it).
// `oldCost?` is optional: pass it only when that restock ALSO changed the
// puhunan (the product screen's "Puhunan per piece" box). Then the undo puts
// the old puhunan back and removes the price_changes row the restock wrote.
// Left out (undefined) = the restock didn't touch the puhunan.
// `number | null` because a product can have no puhunan at all (null).
export async function undoRestock(db: SQLiteDatabase, restockId: number, oldCost?: number | null) {
  await runInTransaction(db, async () => {
    const row = await db.getFirstAsync<{ product_id: number; quantity: number }>(
      "SELECT product_id, quantity FROM restocks WHERE id = ?",
      restockId
    );
    if (row === null) {
      return; // already gone
    }
    // MAX(0, ...): if some of these pieces were already sold, the stock can't
    // go below 0 (+1 restock, sell it, then Undo would have made it -1)
    await db.runAsync("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", row.quantity, row.product_id);
    await db.runAsync("DELETE FROM restocks WHERE id = ?", restockId);
    if (oldCost !== undefined) {
      // The newest "restock" price change of this product is the one this
      // restock wrote (restock() only writes one when the puhunan changed)
      await db.runAsync(
        "DELETE FROM price_changes WHERE id = (SELECT id FROM price_changes WHERE product_id = ? AND source = 'restock' ORDER BY id DESC LIMIT 1)",
        row.product_id
      );
      await db.runAsync("UPDATE products SET cost = ? WHERE id = ?", oldCost, row.product_id);
    }
  });
}

// ─── v2: utang (credit) ───────────────────────────────────────────────

// A person who can take things on utang
export type Customer = {
  id: number;
  name: string;
  phone: string | null; // for SMS reminders (null = not saved)
  utangLimit: number | null; // warn above this (null = no limit)
  promiseDate: string | null; // "2026-10-25": when they promised to pay
  promiseNote: string | null; // e.g. "sahod day"
};

// A customer plus how much they still owe, for the Customers list
export type CustomerWithBalance = {
  id: number;
  name: string;
  balance: number;
  // Local time of the oldest utang that isn't paid yet (null = owes nothing).
  // Payments pay off the oldest utang first (see findUnpaidEntries in src/utang.ts).
  unpaidSince: string | null;
  taken: number; // all utang ever (v9: for the "how much is paid" bar)
  paid: number; // all payments ever
  phone: string | null;
  utangLimit: number | null;
  promiseDate: string | null;
  promiseNote: string | null;
  lastPaidAt: string | null; // local time of their newest payment (null = never paid)
};

// Every customer with their balance (utang − payments), A to Z.
// COLLATE NOCASE = sort without caring about capital letters ("ana" next to "Ana")
// The (SELECT SUM(...) ...) parts are SUBQUERIES: a small query that runs
// once for each customer row, using that row's id (customers.id).
// SUM of no rows is NULL, so COALESCE(x, 0) turns "nothing" into 0.
// ROUND(..., 2) rounds to centavos.
export async function getCustomersWithBalance(
  db: SQLiteDatabase
): Promise<CustomerWithBalance[]> {
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    balance: number;
    paid: number;
    phone: string | null;
    utangLimit: number | null;
    promiseDate: string | null;
    promiseNote: string | null;
    lastPaidAt: string | null;
  }>(
    `SELECT customers.id, customers.name, customers.phone, customers.utang_limit AS utangLimit,
            (SELECT MAX(datetime(paid_at, 'localtime')) FROM utang_payments
             WHERE utang_payments.customer_id = customers.id) AS lastPaidAt,
            customers.promise_date AS promiseDate, customers.promise_note AS promiseNote,
            ROUND(
              COALESCE((SELECT SUM(amount) FROM utang_entries
                        WHERE utang_entries.customer_id = customers.id), 0)
              -
              COALESCE((SELECT SUM(amount) FROM utang_payments
                        WHERE utang_payments.customer_id = customers.id), 0),
            2) AS balance,
            COALESCE((SELECT SUM(amount) FROM utang_payments
                      WHERE utang_payments.customer_id = customers.id), 0) AS paid
     FROM customers
     WHERE customers.deleted_at IS NULL
     ORDER BY customers.name COLLATE NOCASE`
  );

  // Every utang entry, oldest first, to find each customer's oldest unpaid one
  const entries = await db.getAllAsync<{ customer_id: number; id: number; amount: number; at: string }>(
    `SELECT customer_id, id, amount, datetime(created_at, 'localtime') AS at
     FROM utang_entries
     ORDER BY created_at, id`
  );

  // Group the entries by customer once, so each customer's list is a quick
  // lookup instead of a filter over every entry (order stays oldest first).
  const entriesByCustomer = new Map<number, typeof entries>();
  for (const entry of entries) {
    const list = entriesByCustomer.get(entry.customer_id);
    if (list) {
      list.push(entry);
    } else {
      entriesByCustomer.set(entry.customer_id, [entry]);
    }
  }

  return rows.map((row) => {
    let unpaidSince: string | null = null;
    if (row.balance > 0) {
      const mine = entriesByCustomer.get(row.id) ?? [];
      const unpaid = findUnpaidEntries(mine, row.paid);
      if (unpaid.length > 0) {
        unpaidSince = unpaid[0].at;
      }
    }
    return {
      id: row.id,
      name: row.name,
      balance: row.balance,
      unpaidSince: unpaidSince,
      // balance = taken − paid, so taken = balance + paid
      taken: Math.round((row.balance + row.paid) * 100) / 100,
      paid: row.paid,
      phone: row.phone,
      utangLimit: row.utangLimit,
      promiseDate: row.promiseDate,
      promiseNote: row.promiseNote,
      lastPaidAt: row.lastPaidAt,
    };
  });
}

// Add a customer. Throws an error if the name is already taken
// ("nena" and "Nena" count as the same name).
export async function addCustomer(db: SQLiteDatabase, name: string) {
  const existing = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM customers WHERE name = ? COLLATE NOCASE AND deleted_at IS NULL",
    name
  );
  if (existing !== null) {
    throw new Error(`"${name}" is already on the list.`);
  }

  await db.runAsync("INSERT INTO customers (name) VALUES (?)", name);
}

// One customer by id. null = not found.
export async function getCustomerById(
  db: SQLiteDatabase,
  id: number
): Promise<Customer | null> {
  return await db.getFirstAsync<Customer>(
    `SELECT id, name, phone, utang_limit AS utangLimit,
            promise_date AS promiseDate, promise_note AS promiseNote
     FROM customers WHERE id = ? AND deleted_at IS NULL`,
    id
  );
}

// Fix a customer's name. Their history stays: it's linked by id, not by name.
export async function renameCustomer(db: SQLiteDatabase, id: number, name: string) {
  const existing = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM customers WHERE name = ? COLLATE NOCASE AND id != ? AND deleted_at IS NULL",
    name,
    id
  );
  if (existing !== null) {
    throw new Error(`"${name}" is already on the list.`);
  }
  await db.runAsync("UPDATE customers SET name = ? WHERE id = ?", name, id);
}

// What a deleted customer is called in old records (sales, payments)
const DELETED_CUSTOMER = "Deleted customer";

// Delete a customer who paid everything. Their name, number, notes and
// reference numbers are wiped. The peso amounts stay (without a name): they
// are part of old days' sales and drawer totals, which must not change.
// Can't be undone. Throws if they owe the store, or the store owes them.
export async function deletePaidCustomer(db: SQLiteDatabase, id: number) {
  await runInTransaction(db, async () => {
    const customer = await getCustomerById(db, id);
    if (customer === null) {
      return; // already deleted
    }
    const balance = await getCustomerBalance(db, id);
    if (balance > 0) {
      throw new Error("They still owe the store.");
    }
    if (balance < 0) {
      throw new Error("They paid too much: the store owes them.");
    }
    // Voided sales keep the name as text, not the customer's id
    await db.runAsync(
      "UPDATE voided_sales SET customer_name = ? WHERE customer_name = ? COLLATE NOCASE",
      DELETED_CUSTOMER,
      customer.name
    );
    await db.runAsync("UPDATE utang_entries SET description = NULL WHERE customer_id = ?", id);
    await db.runAsync("UPDATE utang_payments SET reference = NULL WHERE customer_id = ?", id);
    await db.runAsync(
      `UPDATE customers
       SET name = ?, note = NULL, phone = NULL, utang_limit = NULL,
           promise_date = NULL, promise_note = NULL, deleted_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      DELETED_CUSTOMER,
      id
    );
  });
}

// Save a customer's phone number and utang limit (null = clear it)
export async function updateCustomerDetails(
  db: SQLiteDatabase,
  id: number,
  phone: string | null,
  utangLimit: number | null
) {
  await db.runAsync("UPDATE customers SET phone = ?, utang_limit = ? WHERE id = ?", phone, utangLimit, id);
}

// Save (or clear, with nulls) a customer's promise-to-pay date and note
export async function setCustomerPromise(
  db: SQLiteDatabase,
  id: number,
  promiseDate: string | null,
  promiseNote: string | null
) {
  await db.runAsync(
    "UPDATE customers SET promise_date = ?, promise_note = ? WHERE id = ?",
    promiseDate,
    promiseNote,
    id
  );
}

// One line in a customer's history: either utang taken or a payment.
// `"utang" | "payment"` is a union of two exact texts: `kind` can only be one of them.
export type HistoryItem = {
  kind: "utang" | "payment";
  id: number;
  description: string; // "" for payments
  amount: number;
  at: string; // local time as text, e.g. "2026-10-18 14:05:00"
  method: PaymentMethod | null; // payments only: cash / GCash / Maya
  reference: string | null; // payments only: GCash / Maya reference number
  fromSale: boolean; // utang only: these items are already counted as sales
  receiptId: number | null; // utang only: the receipt it came from, if any
};

// A customer's utang AND payments in one list, newest first.
// UNION ALL glues the rows of two SELECTs together into one result.
// Both SELECTs must give the same columns in the same order.
export async function getUtangHistory(
  db: SQLiteDatabase,
  customerId: number
): Promise<HistoryItem[]> {
  const rows = await db.getAllAsync<{
    kind: string;
    id: number;
    description: string | null;
    amount: number;
    at: string;
    method: string | null;
    reference: string | null;
    from_sale: number;
    receipt_id: number | null;
  }>(
    `SELECT 'utang' AS kind, id, description, amount,
            datetime(created_at, 'localtime') AS at,
            NULL AS method, NULL AS reference, from_sale, receipt_id
     FROM utang_entries WHERE customer_id = ?
     UNION ALL
     SELECT 'payment' AS kind, id, '' AS description, amount,
            datetime(paid_at, 'localtime') AS at,
            method, reference, 0 AS from_sale, NULL AS receipt_id
     FROM utang_payments WHERE customer_id = ?
     ORDER BY at DESC, kind`,
    customerId,
    customerId
  );

  return rows.map((row) => {
    return {
      // SQLite only knows it's text; we know it's one of our two kinds
      kind: row.kind === "payment" ? "payment" : "utang",
      id: row.id,
      // description is optional in the table, so it can be null
      description: row.description !== null ? row.description : "",
      amount: row.amount,
      at: row.at,
      method: row.method !== null ? toMethod(row.method) : null,
      reference: row.reference,
      fromSale: row.from_sale === 1,
      receiptId: row.receipt_id,
    };
  });
}

// Write down a new utang
// fromSale: true when it comes from "Put on utang" on Scan to sell
// (those items are already counted as sales), false when typed in by hand.
export async function addUtangEntry(
  db: SQLiteDatabase,
  customerId: number,
  description: string,
  amount: number,
  fromSale: boolean,
  receiptId: number | null = null // the receipt it came from (Scan to sell), if any
) {
  await db.runAsync(
    "INSERT INTO utang_entries (customer_id, description, amount, from_sale, receipt_id) VALUES (?, ?, ?, ?, ?)",
    customerId,
    description,
    amount,
    fromSale ? 1 : 0,
    receiptId
  );
}

// Write down a payment (part or all of what they owe)
// `method: PaymentMethod = "cash"` is a DEFAULT value: leave it out and it's "cash".
// clearPromise = true when this payment pays everything: the promise-to-pay
// date is cleared in the SAME transaction (both saved, or neither).
export async function addPayment(
  db: SQLiteDatabase,
  customerId: number,
  amount: number,
  method: PaymentMethod = "cash",
  reference: string | null = null,
  clearPromise: boolean = false
) {
  await runInTransaction(db, async () => {
    await db.runAsync(
      "INSERT INTO utang_payments (customer_id, amount, method, reference) VALUES (?, ?, ?, ?)",
      customerId,
      amount,
      method,
      reference
    );
    if (clearPromise) {
      await db.runAsync("UPDATE customers SET promise_date = NULL, promise_note = NULL WHERE id = ?", customerId);
    }
  });
}

// ─── v3: reports ──────────────────────────────────────────────────────

// Sales totals for a period: today (days = 1) or the last 7 days (days = 7)
export type SalesTotals = {
  pesos: number; // money from sales in the period
  items: number; // pieces sold
  sales: number; // how many times Sell was used
  paymentsReceived: number; // utang payments received
  putOnUtang: number; // sales that went on utang (no cash yet)
  salesGcash: number; // sales paid by GCash (not in the drawer)
  salesMaya: number; // sales paid by Maya (not in the drawer)
  paymentsCash: number; // utang payments in cash (the only ones in the drawer)
  cashExpected: number; // pesos - putOnUtang - gcash - maya + cash payments - expenses from the drawer
  profit: number; // (price - cost) × quantity, only for sales with a known cost
  pesosWithoutCost: number; // sales where the cost wasn't entered (not in profit)
  serviceFees: number; // what GCash / Maya / load services earned
  serviceCount: number; // how many services
  serviceDrawer: number; // what services did to the drawer (+ cash-in / load, − cash-out)
  expenses: number; // all store expenses in the period
  expensesFromDrawer: number; // the expenses paid with drawer cash
  netProfit: number; // profit - expenses
};

// The first local date of the period, as an SQLite date modifier.
// days = 1 → "-0 days" (today), days = 7 → "-6 days" (today and the 6 days before).
function periodStart(days: number): string {
  return `-${days - 1} days`;
}

// Dates are compared in LOCAL time (Philippine time), not UTC.
// date(sold_at, 'localtime') turns the saved UTC time into a local date like
// "2026-10-18". date('now', 'localtime', '-6 days') = the local date 6 days ago.
export async function getSalesTotals(db: SQLiteDatabase, days: number): Promise<SalesTotals> {
  // The UTC text of local midnight at the start of the period. Comparing the
  // raw column to it (instead of date(col,'localtime')) lets SQLite use its indexes.
  // No end: the period runs up to now (and any time after, so a far-off end).
  return getTotalsBetween(db, periodStartUtc(days), NO_END);
}

// When today's last sale happened, as the saved UTC text ("2026-11-19 04:13:00"),
// or null when nothing was sold today. The widget shows it as "Last sale 12:13 PM":
// unlike "Updated", that time stays true even when Android doesn't redraw
// the widget for hours (every sale redraws it, see src/widget/widget.ts).
export async function getLastSaleToday(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ last: string | null }>(
    `SELECT MAX(sold_at) AS last FROM sales WHERE sold_at >= ?`,
    periodStartUtc(1)
  );
  if (row === null) {
    return null;
  }
  return row.last;
}

// "No end date": later than any saved time ("9999..." sorts after "2026...")
const NO_END = "9999-12-31 23:59:59";

// The same totals for a calendar month, like "2026-10" (Monthly report).
// `upToDay` (optional): only the 1st up to that day (see monthBoundsUtc).
export async function getMonthTotals(db: SQLiteDatabase, month: MonthText, upToDay?: number): Promise<SalesTotals> {
  const bounds = monthBoundsUtc(month, upToDay);
  return getTotalsBetween(db, bounds.start, bounds.end);
}

// The totals for every row from `start` (included) up to `end` (not included).
// Both are UTC text from src/dateBounds.ts. One place does the math, so the
// Report and the Monthly report can never disagree.
async function getTotalsBetween(db: SQLiteDatabase, start: string, end: string): Promise<SalesTotals> {

  // CASE WHEN ... THEN ... ELSE ... END is SQL's "if": it picks a value per row.
  // Profit only adds sales with a known cost; the rest is counted separately.
  const salesRow = await db.getFirstAsync<{
    pesos: number;
    items: number;
    sales: number;
    profit: number;
    without_cost: number;
    gcash: number;
    maya: number;
  }>(
    `SELECT COALESCE(SUM(quantity * price_each), 0) AS pesos,
            COALESCE(SUM(CASE WHEN method = 'gcash' THEN quantity * price_each ELSE 0 END), 0) AS gcash,
            COALESCE(SUM(CASE WHEN method = 'maya' THEN quantity * price_each ELSE 0 END), 0) AS maya,
            COALESCE(SUM(quantity), 0) AS items,
            COUNT(*) AS sales,
            COALESCE(SUM(CASE WHEN cost_each IS NOT NULL
                              THEN quantity * (price_each - cost_each) ELSE 0 END), 0) AS profit,
            COALESCE(SUM(CASE WHEN cost_each IS NULL
                              THEN quantity * price_each ELSE 0 END), 0) AS without_cost
     FROM sales
     WHERE sold_at >= ? AND sold_at < ?`,
    start,
    end
  );
  // All utang payments, and the ones paid in cash (only those go in the drawer)
  const paymentsRow = await db.getFirstAsync<{ paid: number; cash: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS paid,
            COALESCE(SUM(CASE WHEN method = 'cash' THEN amount ELSE 0 END), 0) AS cash
     FROM utang_payments
     WHERE paid_at >= ? AND paid_at < ?`,
    start,
    end
  );

  // Only "Put on utang" entries: those were sales without cash
  const utangRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM utang_entries
     WHERE from_sale = 1 AND created_at >= ? AND created_at < ?`,
    start,
    end
  );

  // Expenses: all of them for net profit, and the ones paid from the drawer
  // separately, because only those take cash out of the drawer
  const expensesRow = await db.getFirstAsync<{ total: number; from_drawer: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total,
            COALESCE(SUM(CASE WHEN from_drawer = 1 THEN amount ELSE 0 END), 0) AS from_drawer
     FROM expenses
     WHERE spent_at >= ? AND spent_at < ?`,
    start,
    end
  );

  // GCash / Maya / load services: their fees, and what they did to the drawer
  const servicesRow = await db.getFirstAsync<{ fees: number; count: number; drawer: number }>(
    `SELECT COALESCE(SUM(fee), 0) AS fees, COUNT(*) AS count, COALESCE(SUM(drawer_change), 0) AS drawer
     FROM services
     WHERE done_at >= ? AND done_at < ?`,
    start,
    end
  );
  const serviceFees = servicesRow !== null ? servicesRow.fees : 0;
  const serviceDrawer = servicesRow !== null ? servicesRow.drawer : 0;

  const pesos = salesRow !== null ? salesRow.pesos : 0;
  const paymentsReceived = paymentsRow !== null ? paymentsRow.paid : 0;
  const paymentsCash = paymentsRow !== null ? paymentsRow.cash : 0;
  const salesGcash = salesRow !== null ? salesRow.gcash : 0;
  const salesMaya = salesRow !== null ? salesRow.maya : 0;
  const putOnUtang = utangRow !== null ? utangRow.total : 0;
  const expenses = expensesRow !== null ? expensesRow.total : 0;
  const expensesFromDrawer = expensesRow !== null ? expensesRow.from_drawer : 0;
  const profit = salesRow !== null ? Math.round(salesRow.profit * 100) / 100 : 0;

  return {
    pesos: pesos,
    items: salesRow !== null ? salesRow.items : 0,
    sales: salesRow !== null ? salesRow.sales : 0,
    paymentsReceived: paymentsReceived,
    putOnUtang: putOnUtang,
    salesGcash: Math.round(salesGcash * 100) / 100,
    salesMaya: Math.round(salesMaya * 100) / 100,
    paymentsCash: Math.round(paymentsCash * 100) / 100,
    // Cash that should be in the drawer from the period:
    // all sales − the ones on utang − the ones paid by GCash/Maya
    // + utang paid back IN CASH − expenses paid with drawer cash
    // + what GCash / load services did to the drawer (cash-out takes cash out)
    cashExpected:
      Math.round(
        (pesos - putOnUtang - salesGcash - salesMaya + paymentsCash - expensesFromDrawer + serviceDrawer) * 100
      ) / 100,
    profit: profit,
    pesosWithoutCost: salesRow !== null ? Math.round(salesRow.without_cost * 100) / 100 : 0,
    serviceFees: Math.round(serviceFees * 100) / 100,
    serviceCount: servicesRow !== null ? servicesRow.count : 0,
    serviceDrawer: Math.round(serviceDrawer * 100) / 100,
    expenses: Math.round(expenses * 100) / 100,
    expensesFromDrawer: Math.round(expensesFromDrawer * 100) / 100,
    // Tubo on products + what services earned − expenses
    netProfit: Math.round((profit + serviceFees - expenses) * 100) / 100,
  };
}

// One product's sales in the period
export type ProductSales = {
  productId: number;
  name: string;
  quantity: number;
  pesos: number;
};

// Sales added up per product, biggest money first (= best-sellers of the period).
// GROUP BY makes one result row per product; SUM adds up inside each group.
export async function getSalesByProduct(
  db: SQLiteDatabase,
  days: number
): Promise<ProductSales[]> {
  const rows = await db.getAllAsync<{
    product_id: number;
    name: string;
    quantity: number;
    pesos: number;
  }>(
    `SELECT sales.product_id, products.name,
            SUM(sales.quantity) AS quantity,
            SUM(sales.quantity * sales.price_each) AS pesos
     FROM sales
     JOIN products ON products.id = sales.product_id
     WHERE sales.sold_at >= ?
     GROUP BY sales.product_id
     ORDER BY pesos DESC`,
    periodStartUtc(days)
  );

  return rows.map((row) => {
    return {
      productId: row.product_id,
      name: row.name,
      quantity: row.quantity,
      pesos: row.pesos,
    };
  });
}

// Delete a wrong utang entry or payment (a typo, a mistake).
// `kind` says which table: the same id can exist in both.
export async function deleteHistoryItem(
  db: SQLiteDatabase,
  kind: "utang" | "payment",
  id: number
) {
  if (kind === "utang") {
    await db.runAsync("DELETE FROM utang_entries WHERE id = ?", id);
  } else {
    await db.runAsync("DELETE FROM utang_payments WHERE id = ?", id);
  }
}

// Every sale, oldest first, for the spreadsheet export
export type SaleForExport = {
  soldAt: string; // local time, e.g. "2026-10-18 14:05:00"
  productName: string;
  quantity: number;
  priceEach: number;
};

export async function getSalesForExport(db: SQLiteDatabase): Promise<SaleForExport[]> {
  const rows = await db.getAllAsync<{
    sold_at: string;
    name: string;
    quantity: number;
    price_each: number;
  }>(
    `SELECT datetime(sales.sold_at, 'localtime') AS sold_at, products.name,
            sales.quantity, sales.price_each
     FROM sales
     JOIN products ON products.id = sales.product_id
     ORDER BY sales.id`
  );

  return rows.map((row) => {
    return {
      soldAt: row.sold_at,
      productName: row.name,
      quantity: row.quantity,
      priceEach: row.price_each,
    };
  });
}

// Every product (removed ones too) for the spreadsheet export
export type ProductForExport = {
  product: Product;
  archived: boolean; // true = removed
};

export async function getProductsForExport(db: SQLiteDatabase): Promise<ProductForExport[]> {
  // `ProductRow & { archived: number }` = a ProductRow PLUS one more field.
  // The & joins two types into one ("this AND that").
  const rows = await db.getAllAsync<ProductRow & { archived: number }>(
    `SELECT ${PRODUCT_COLUMNS}, archived FROM products
     ORDER BY archived, name COLLATE NOCASE`
  );

  return rows.map((row) => {
    return {
      product: rowToProduct(row),
      archived: row.archived === 1,
    };
  });
}

// One day of business, for the daily summary export
export type DaySummary = {
  day: string; // local date, e.g. "2026-10-18"
  pesos: number; // sales
  items: number;
  sales: number;
  putOnUtang: number; // sales that went on utang
  utangPaid: number; // utang payments received
  digitalSales: number; // sales paid by GCash or Maya
  digitalPaid: number; // utang paid by GCash or Maya
  expenses: number; // all expenses that day
  expensesFromDrawer: number; // the ones paid with drawer cash
  serviceDrawer: number; // GCash / load services' effect on the drawer (+ / −)
  serviceFees: number; // what the services earned
};

// One row per day, oldest first.
// The inner SELECTs (glued with UNION ALL) give every sale, Put-on-utang entry,
// payment and expense as a row with its local date; the outer SELECT then groups those
// rows by day and adds them up. A SELECT inside FROM (...) is a "derived table".
export async function getDailySummary(db: SQLiteDatabase): Promise<DaySummary[]> {
  const rows = await db.getAllAsync<{
    day: string;
    pesos: number;
    items: number;
    sales: number;
    put_on_utang: number;
    utang_paid: number;
    expenses: number;
    expenses_from_drawer: number;
    digital_sales: number;
    digital_paid: number;
    service_drawer: number;
    service_fees: number;
  }>(
    `SELECT day,
            SUM(pesos) AS pesos,
            SUM(items) AS items,
            SUM(sales) AS sales,
            SUM(put_on_utang) AS put_on_utang,
            SUM(utang_paid) AS utang_paid,
            SUM(expenses) AS expenses,
            SUM(expenses_from_drawer) AS expenses_from_drawer,
            SUM(digital_sales) AS digital_sales,
            SUM(digital_paid) AS digital_paid,
            SUM(service_drawer) AS service_drawer,
            SUM(service_fees) AS service_fees
     FROM (
       SELECT date(sold_at, 'localtime') AS day, quantity * price_each AS pesos,
              quantity AS items, 1 AS sales, 0 AS put_on_utang, 0 AS utang_paid,
              0 AS expenses, 0 AS expenses_from_drawer,
              CASE WHEN method != 'cash' THEN quantity * price_each ELSE 0 END AS digital_sales,
              0 AS digital_paid, 0 AS service_drawer, 0 AS service_fees
       FROM sales
       UNION ALL
       SELECT date(created_at, 'localtime'), 0, 0, 0, amount, 0, 0, 0, 0, 0, 0, 0
       FROM utang_entries WHERE from_sale = 1
       UNION ALL
       SELECT date(paid_at, 'localtime'), 0, 0, 0, 0, amount, 0, 0, 0,
              CASE WHEN method != 'cash' THEN amount ELSE 0 END, 0, 0
       FROM utang_payments
       UNION ALL
       SELECT date(spent_at, 'localtime'), 0, 0, 0, 0, 0, amount,
              CASE WHEN from_drawer = 1 THEN amount ELSE 0 END, 0, 0, 0, 0
       FROM expenses
       UNION ALL
       -- GCash / Maya / load services: what they did to the drawer, and their fees
       SELECT date(done_at, 'localtime'), 0, 0, 0, 0, 0, 0, 0, 0, 0, drawer_change, fee
       FROM services
     )
     GROUP BY day
     ORDER BY day`
  );

  return rows.map((row) => {
    return {
      day: row.day,
      pesos: row.pesos,
      items: row.items,
      sales: row.sales,
      putOnUtang: row.put_on_utang,
      utangPaid: row.utang_paid,
      expenses: row.expenses,
      expensesFromDrawer: row.expenses_from_drawer,
      digitalSales: row.digital_sales,
      digitalPaid: row.digital_paid,
      serviceDrawer: row.service_drawer,
      serviceFees: row.service_fees,
    };
  });
}

// ─── v4: close the day ───────────────────────────────────────────────

// One closing count
export type DrawerCount = {
  expected: number;
  startingChange: number;
  counted: number;
  difference: number; // (counted - startingChange) - expected. Below 0 = short
  countedAt: string; // local time, e.g. "2026-10-18 20:05:00"
};

// Save a closing count. Gives back the difference (below 0 = money short).
export async function saveDrawerCount(
  db: SQLiteDatabase,
  expected: number,
  startingChange: number,
  counted: number
): Promise<number> {
  await db.runAsync(
    "INSERT INTO drawer_counts (expected, starting_change, counted) VALUES (?, ?, ?)",
    expected,
    startingChange,
    counted
  );
  return Math.round((counted - startingChange - expected) * 100) / 100;
}

// Today's newest closing count, or null if the day hasn't been closed yet
export async function getTodayDrawerCount(db: SQLiteDatabase): Promise<DrawerCount | null> {
  const row = await db.getFirstAsync<{
    expected: number;
    starting_change: number;
    counted: number;
    counted_at: string;
  }>(
    `SELECT expected, starting_change, counted,
            datetime(counted_at, 'localtime') AS counted_at
     FROM drawer_counts
     WHERE date(counted_at, 'localtime') = date('now', 'localtime')
     ORDER BY id DESC
     LIMIT 1`
  );

  if (row === null) {
    return null;
  }
  return {
    expected: row.expected,
    startingChange: row.starting_change,
    counted: row.counted,
    difference: Math.round((row.counted - row.starting_change - row.expected) * 100) / 100,
    countedAt: row.counted_at,
  };
}

// Today's starting cash: what was in the drawer before the first sale. Home
// adds it, so a cash-out in the morning doesn't show a drawer below ₱0.
// Kept in settings with its day; tomorrow it no longer counts.
// null = not typed today.
export async function getDrawerStart(db: SQLiteDatabase): Promise<number | null> {
  return readDrawerStart(await getSetting(db, "drawer_start"));
}

export async function setDrawerStart(db: SQLiteDatabase, amount: number) {
  await setSetting(db, "drawer_start", JSON.stringify({ day: localDateText(new Date()), amount: amount }));
}

// The saved text → today's amount, or null (another day, or not readable)
export function readDrawerStart(saved: string | null): number | null {
  if (saved === null) {
    return null;
  }
  try {
    const start = JSON.parse(saved);
    if (start.day === localDateText(new Date()) && typeof start.amount === "number") {
      return start.amount;
    }
  } catch {
    // not readable: the same as not typed
  }
  return null;
}

// The starting change used last time, to fill the box in (usually the same every day).
// null = never closed a day yet.
export async function getLastStartingChange(db: SQLiteDatabase): Promise<number | null> {
  const row = await db.getFirstAsync<{ starting_change: number }>(
    "SELECT starting_change FROM drawer_counts ORDER BY id DESC LIMIT 1"
  );
  return row !== null ? row.starting_change : null;
}

// Every closed day, newest first. If a day was closed more than once
// ("Close again"), only its LAST count is used.
// `id IN (SELECT MAX(id) ... GROUP BY day)` = the newest count of each day.
export async function getClosingHistory(db: SQLiteDatabase): Promise<DrawerCount[]> {
  const rows = await db.getAllAsync<{
    expected: number;
    starting_change: number;
    counted: number;
    counted_at: string;
  }>(
    `SELECT expected, starting_change, counted,
            datetime(counted_at, 'localtime') AS counted_at
     FROM drawer_counts
     WHERE id IN (SELECT MAX(id) FROM drawer_counts
                  GROUP BY date(counted_at, 'localtime'))
     ORDER BY id DESC`
  );

  return rows.map((row) => {
    return {
      expected: row.expected,
      startingChange: row.starting_change,
      counted: row.counted,
      difference: Math.round((row.counted - row.starting_change - row.expected) * 100) / 100,
      countedAt: row.counted_at,
    };
  });
}

// What made up the drawer's expected cash on ONE day (for the Closing History detail).
// Same rules as `cashExpected` in getSalesTotals, but for a single date.
export type DayDrawerBreakdown = {
  cashSales: number; // sales paid in cash (not utang, not GCash / Maya)
  utangPaymentsCash: number; // utang paid back in cash
  servicesDrawer: number; // GCash / load services (+ cash-in, − cash-out)
  expensesFromDrawer: number; // expenses paid with drawer cash (shown as a minus)
  total: number; // all of the above added up
};

// `day` is a local date like "2026-11-05"
export async function getDayDrawerBreakdown(
  db: SQLiteDatabase,
  day: string
): Promise<DayDrawerBreakdown> {
  const salesRow = await db.getFirstAsync<{ cash: number }>(
    `SELECT COALESCE(SUM(CASE WHEN method IN ('gcash', 'maya') THEN 0
                              ELSE quantity * price_each END), 0) AS cash
     FROM sales
     WHERE date(sold_at, 'localtime') = ?`,
    day
  );
  // Sales put on utang are in `sales` too, so take them out here
  const utangRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM utang_entries
     WHERE from_sale = 1 AND date(created_at, 'localtime') = ?`,
    day
  );
  const paymentsRow = await db.getFirstAsync<{ cash: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS cash
     FROM utang_payments
     WHERE method = 'cash' AND date(paid_at, 'localtime') = ?`,
    day
  );
  const servicesRow = await db.getFirstAsync<{ drawer: number }>(
    `SELECT COALESCE(SUM(drawer_change), 0) AS drawer
     FROM services
     WHERE date(done_at, 'localtime') = ?`,
    day
  );
  const expensesRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM expenses
     WHERE from_drawer = 1 AND date(spent_at, 'localtime') = ?`,
    day
  );

  const cashSales = (salesRow !== null ? salesRow.cash : 0) - (utangRow !== null ? utangRow.total : 0);
  const utangPaymentsCash = paymentsRow !== null ? paymentsRow.cash : 0;
  const servicesDrawer = servicesRow !== null ? servicesRow.drawer : 0;
  const expensesFromDrawer = expensesRow !== null ? expensesRow.total : 0;

  return {
    cashSales: Math.round(cashSales * 100) / 100,
    utangPaymentsCash: Math.round(utangPaymentsCash * 100) / 100,
    servicesDrawer: Math.round(servicesDrawer * 100) / 100,
    expensesFromDrawer: Math.round(expensesFromDrawer * 100) / 100,
    total: Math.round((cashSales + utangPaymentsCash + servicesDrawer - expensesFromDrawer) * 100) / 100,
  };
}

// ─── v5: expenses ─────────────────────────────────────────────────────

export type Expense = {
  id: number;
  description: string;
  amount: number;
  fromDrawer: boolean; // true = paid with cash from the drawer
  spentAt: string; // local time, e.g. "2026-10-18 14:05:00"
};

// ─── GCash / Maya / load services (src/services.ts) ────────────────

// An empty box is saved as NULL
function emptyToNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
}

// Save one service. Gives back its id (for UNDO).
// `details?` = may be left out (load has no details).
export async function addService(
  db: SQLiteDatabase,
  kind: ServiceKind,
  wallet: ServiceWallet,
  amount: number,
  fee: number,
  details?: ServiceDetails
): Promise<number> {
  const moves = moneyMoves(kind, amount, fee);
  const result = await db.runAsync(
    `INSERT INTO services (kind, wallet, amount, fee, drawer_change, wallet_change,
                           customer_name, customer_number, reference, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    kind,
    wallet,
    amount,
    fee,
    Math.round(moves.drawer * 100) / 100,
    Math.round(moves.wallet * 100) / 100,
    emptyToNull(details?.customerName ?? ""),
    emptyToNull(details?.customerNumber ?? ""),
    emptyToNull(details?.reference ?? ""),
    emptyToNull(details?.note ?? "")
  );
  return result.lastInsertRowId;
}

// One saved service, for the history screen (src/app/services.tsx).
// `& SavedDetails` = it also has the four detail fields.
export type ServiceRow = SavedDetails & {
  id: number;
  kind: ServiceKind;
  wallet: ServiceWallet;
  amount: number;
  fee: number;
  drawerChange: number;
  at: string; // local time, e.g. "2026-11-03 14:05:00"
};

// The columns both lists below read, named like ServiceRow's fields
const SERVICE_COLUMNS = `
  id, kind, wallet, amount, fee, drawer_change AS drawerChange,
  datetime(done_at, 'localtime') AS at,
  customer_name AS customerName, customer_number AS customerNumber, reference, note`;

// The services of the last `days` days (1 = today), newest first
export async function getServices(db: SQLiteDatabase, days: number): Promise<ServiceRow[]> {
  return db.getAllAsync<ServiceRow>(
    `SELECT ${SERVICE_COLUMNS}
     FROM services
     WHERE date(done_at, 'localtime') >= date('now', 'localtime', ?)
     ORDER BY id DESC`,
    periodStart(days)
  );
}

// Every service (any date) with something written down, newest first: the
// history's search looks here, and so does the reused reference warning
export async function getServicesWithDetails(db: SQLiteDatabase): Promise<ServiceRow[]> {
  return db.getAllAsync<ServiceRow>(
    `SELECT ${SERVICE_COLUMNS}
     FROM services
     WHERE customer_name IS NOT NULL OR customer_number IS NOT NULL
        OR reference IS NOT NULL OR note IS NOT NULL
     ORDER BY id DESC`
  );
}

// UNDO after saving a service (or a mistake)
export async function deleteService(db: SQLiteDatabase, serviceId: number) {
  await db.runAsync("DELETE FROM services WHERE id = ?", serviceId);
}

export async function addExpense(
  db: SQLiteDatabase,
  description: string,
  amount: number,
  fromDrawer: boolean
) {
  await db.runAsync(
    "INSERT INTO expenses (description, amount, from_drawer) VALUES (?, ?, ?)",
    description,
    amount,
    fromDrawer ? 1 : 0
  );
}

// The newest 100 expenses
export async function getExpenses(db: SQLiteDatabase): Promise<Expense[]> {
  const rows = await db.getAllAsync<{
    id: number;
    description: string;
    amount: number;
    from_drawer: number;
    spent_at: string;
  }>(
    `SELECT id, description, amount, from_drawer,
            datetime(spent_at, 'localtime') AS spent_at
     FROM expenses
     ORDER BY id DESC
     LIMIT 100`
  );

  return rows.map((row) => {
    return {
      id: row.id,
      description: row.description,
      amount: row.amount,
      fromDrawer: row.from_drawer === 1,
      spentAt: row.spent_at,
    };
  });
}

// ─── v5: settings and the owner PIN ──────────────────────────────────

// Read one setting. null = not set.
export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string | null }>(
    "SELECT value FROM settings WHERE key = ?",
    key
  );
  return row !== null ? row.value : null;
}

// The sales of an unfinished basket that still have no receipt (src/openBasket.ts).
// Sales already in a receipt, or undone since, are left out.
export async function getUnfinishedSales(
  db: SQLiteDatabase,
  saleIds: number[]
): Promise<{ saleId: number; productId: number; name: string; price: number; quantity: number }[]> {
  if (saleIds.length === 0) {
    return [];
  }
  // One "?" per id: "?, ?, ?"
  const marks = saleIds.map(() => "?").join(", ");
  const rows = await db.getAllAsync<{ id: number; product_id: number; name: string; price_each: number; quantity: number }>(
    `SELECT sales.id, sales.product_id, products.name, sales.price_each, sales.quantity
     FROM sales
     JOIN products ON products.id = sales.product_id
     WHERE sales.id IN (${marks}) AND sales.receipt_id IS NULL
     ORDER BY sales.id`,
    ...saleIds
  );
  return rows.map((row) => ({
    saleId: row.id,
    productId: row.product_id,
    name: row.name,
    price: row.price_each,
    quantity: row.quantity,
  }));
}

// Is this photo file used by a product (its photo, or a Snap photo)?
// Add Product's "Start over" only deletes draft photos nobody uses: after a
// crash the product may have been saved while its draft stayed behind.
export async function isPhotoInUse(db: SQLiteDatabase, file: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT (SELECT COUNT(*) FROM products WHERE photo = ?)
          + (SELECT COUNT(*) FROM snap_photos WHERE file = ?) AS count`,
    file,
    file
  );
  return row !== null && row.count > 0;
}

// Save one setting. null = remove it.
// INSERT OR REPLACE: add the row, or replace it if the key is already there.
export async function setSetting(db: SQLiteDatabase, key: string, value: string | null) {
  if (value === null) {
    await db.runAsync("DELETE FROM settings WHERE key = ?", key);
  } else {
    await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", key, value);
  }
}

// The owner PIN (null = no PIN, nothing is locked).
// It's kept in the app's own database: enough to stop helpers from changing
// prices or deleting things, not bank-level security.
export async function getOwnerPin(db: SQLiteDatabase): Promise<string | null> {
  return await getSetting(db, "owner_pin");
}

export async function setOwnerPin(db: SQLiteDatabase, pin: string | null) {
  await setSetting(db, "owner_pin", pin);
}

// Sales per day for the last `days` days (today included), for the chart.
// Days without sales are missing here; the screen fills them with 0.
export type DaySales = {
  day: string; // local date, e.g. "2026-10-18"
  pesos: number;
};

// The products that made the most tubo (profit) in the last `days` days.
// Tubo of a sale = pieces × (price − puhunan). Sales without a puhunan
// (cost_each NULL) can't be counted, so they're left out.
export type ProductTubo = { id: number; name: string; tubo: number; pieces: number };

export async function getTopTubo(db: SQLiteDatabase, days: number, limit: number): Promise<ProductTubo[]> {
  return await db.getAllAsync<ProductTubo>(
    `SELECT p.id AS id, p.name AS name,
            ROUND(SUM(s.quantity * (s.price_each - s.cost_each)), 2) AS tubo,
            SUM(s.quantity) AS pieces
     FROM sales s JOIN products p ON p.id = s.product_id
     WHERE s.cost_each IS NOT NULL
       AND s.sold_at >= ?
     GROUP BY s.product_id
     HAVING tubo > 0
     ORDER BY tubo DESC
     LIMIT ?`,
    periodStartUtc(days),
    limit
  );
}

// The product sold most (by pieces) in the last `days` days, or null
export async function getBestSeller(db: SQLiteDatabase, days: number): Promise<string | null> {
  const row = await db.getFirstAsync<{ name: string }>(
    `SELECT p.name AS name
     FROM sales s JOIN products p ON p.id = s.product_id
     WHERE s.sold_at >= ?
     GROUP BY s.product_id
     ORDER BY SUM(s.quantity) DESC
     LIMIT 1`,
    periodStartUtc(days)
  );
  return row !== null ? row.name : null;
}

export async function getSalesPerDay(db: SQLiteDatabase, days: number): Promise<DaySales[]> {
  return await db.getAllAsync<DaySales>(
    `SELECT date(sold_at, 'localtime') AS day,
            SUM(quantity * price_each) AS pesos
     FROM sales
     WHERE sold_at >= ?
     GROUP BY day
     ORDER BY day`,
    periodStartUtc(days)
  );
}

// Sales per day in a calendar month ("2026-10"), only days that had sales,
// oldest first. The Monthly report fills in the empty days itself.
export async function getMonthDays(db: SQLiteDatabase, month: MonthText): Promise<DaySales[]> {
  const bounds = monthBoundsUtc(month);
  return await db.getAllAsync<DaySales>(
    `SELECT date(sold_at, 'localtime') AS day,
            SUM(quantity * price_each) AS pesos
     FROM sales
     WHERE sold_at >= ? AND sold_at < ?
     GROUP BY day
     ORDER BY day`,
    bounds.start,
    bounds.end
  );
}

// Utang in a calendar month (Monthly report)
export type MonthUtang = {
  given: number; // all utang added in the month (from sales and by hand)
  collected: number; // all utang payments received in the month
  owedAtEnd: number; // what customers still owed when the month ended (or now, this month)
};

export async function getMonthUtang(db: SQLiteDatabase, month: MonthText): Promise<MonthUtang> {
  const bounds = monthBoundsUtc(month);
  const givenRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM utang_entries
     WHERE created_at >= ? AND created_at < ?`,
    bounds.start,
    bounds.end
  );
  const collectedRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM utang_payments
     WHERE paid_at >= ? AND paid_at < ?`,
    bounds.start,
    bounds.end
  );
  // Each customer's balance at the end of the month = their utang − their
  // payments up to then. UNION ALL stacks both lists into one (payments as
  // minus amounts), GROUP BY adds them per customer. Only balances above 0
  // count: a customer with credit (paid too much) doesn't lower what others owe.
  const owedRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END), 0) AS total
     FROM (
       SELECT customer_id, SUM(amount) AS balance
       FROM (
         SELECT customer_id, amount FROM utang_entries WHERE created_at < ?
         UNION ALL
         SELECT customer_id, -amount FROM utang_payments WHERE paid_at < ?
       )
       GROUP BY customer_id
     )`,
    bounds.end,
    bounds.end
  );
  return {
    given: givenRow !== null ? Math.round(givenRow.total * 100) / 100 : 0,
    collected: collectedRow !== null ? Math.round(collectedRow.total * 100) / 100 : 0,
    owedAtEnd: owedRow !== null ? Math.round(owedRow.total * 100) / 100 : 0,
  };
}

// The month's best sellers by pieces (Monthly report). `tubo` is left at 0 here.
export async function getMonthTopSellers(db: SQLiteDatabase, month: MonthText, limit: number): Promise<ProductTubo[]> {
  const bounds = monthBoundsUtc(month);
  return await db.getAllAsync<ProductTubo>(
    `SELECT p.id AS id, p.name AS name, 0 AS tubo, SUM(s.quantity) AS pieces
     FROM sales s JOIN products p ON p.id = s.product_id
     WHERE s.sold_at >= ? AND s.sold_at < ?
     GROUP BY s.product_id
     ORDER BY pieces DESC
     LIMIT ?`,
    bounds.start,
    bounds.end,
    limit
  );
}

// The month's top tubo makers in pesos: the same math as getTopTubo,
// only sales with a puhunan count (Monthly report)
export async function getMonthTopTubo(db: SQLiteDatabase, month: MonthText, limit: number): Promise<ProductTubo[]> {
  const bounds = monthBoundsUtc(month);
  return await db.getAllAsync<ProductTubo>(
    `SELECT p.id AS id, p.name AS name,
            ROUND(SUM(s.quantity * (s.price_each - s.cost_each)), 2) AS tubo,
            SUM(s.quantity) AS pieces
     FROM sales s JOIN products p ON p.id = s.product_id
     WHERE s.cost_each IS NOT NULL
       AND s.sold_at >= ? AND s.sold_at < ?
     GROUP BY s.product_id
     HAVING tubo > 0
     ORDER BY tubo DESC
     LIMIT ?`,
    bounds.start,
    bounds.end,
    limit
  );
}

// The month's expenses added up per description, biggest first.
// "Ice" and "ice " count as one (LOWER + TRIM). MIN picks the capitalised
// spelling to show ("I" sorts before "i").
export type ExpenseGroup = { description: string; total: number; count: number };

export async function getMonthExpenseGroups(db: SQLiteDatabase, month: MonthText): Promise<ExpenseGroup[]> {
  const bounds = monthBoundsUtc(month);
  return await db.getAllAsync<ExpenseGroup>(
    `SELECT MIN(TRIM(description)) AS description,
            ROUND(SUM(amount), 2) AS total,
            COUNT(*) AS count
     FROM expenses
     WHERE spent_at >= ? AND spent_at < ?
     GROUP BY LOWER(TRIM(description))
     ORDER BY total DESC`,
    bounds.start,
    bounds.end
  );
}

// The money sitting on the shelves right now, at puhunan: stock × puhunan of
// every counted product that has a puhunan (Monthly report, "Stock on the shelf").
// Loose items (no stock number) and products without a puhunan are left out.
export async function getShelfValue(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(stock * cost), 0) AS total
     FROM products
     WHERE archived = 0 AND track_stock = 1 AND cost IS NOT NULL AND stock > 0`
  );
  return row !== null ? Math.round(row.total * 100) / 100 : 0;
}

// ─── v7: categories and favorites ────────────────────────────────────

// The category for things sold loose (ice, rice by the kilo). Choosing it in
// the form turns "Count the stock" off, so the item shows under Home's Loose chip.
export const LOOSE_CATEGORY = "Loose items";

// Categories shown in the form even before any product uses them
export const DEFAULT_CATEGORIES = [
  "Drinks",
  "Snacks",
  "Noodles",
  "Canned",
  "Rice & grains",
  "Condiments",
  "Coffee & milk",
  "Household",
  "Personal care",
  LOOSE_CATEGORY,
];

// Every category that a product in use has, A to Z (for the Home chips)
export async function getUsedCategories(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ category: string }>(
    `SELECT DISTINCT category FROM products
     WHERE category IS NOT NULL AND category != '' AND archived = 0
     ORDER BY category COLLATE NOCASE`
  );
  return rows.map((row) => row.category);
}

// Star / un-star a product for "Quick sell" on Home
export async function setFavorite(db: SQLiteDatabase, id: number, favorite: boolean) {
  await db.runAsync("UPDATE products SET favorite = ? WHERE id = ?", favorite ? 1 : 0, id);
}

// ─── v7: insights (analytics and forecasting) ────────────────────────

// How fast each product sells: pieces sold in the last 14 days.
// Used for "running out soon", "how many to order" and "slow movers".
export type ProductMovement = {
  id: number;
  name: string;
  stock: number;
  lowStockLevel: number;
  trackStock: boolean;
  price: number;
  cost: number | null;
  sold14: number; // pieces sold in the last 14 days
};

export async function getProductMovement(db: SQLiteDatabase): Promise<ProductMovement[]> {
  // LEFT JOIN keeps EVERY product, even those with no sales at all
  // (a normal JOIN would drop them). Their SUM is NULL → COALESCE makes it 0.
  // The date check is in the ON part, so old sales aren't counted but the
  // product still stays in the list.
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    stock: number;
    low_stock_level: number;
    track_stock: number;
    price: number;
    cost: number | null;
    sold14: number;
  }>(
    `SELECT products.id, products.name, products.stock, products.low_stock_level,
            products.track_stock, products.price, products.cost,
            COALESCE(SUM(sales.quantity), 0) AS sold14
     FROM products
     LEFT JOIN sales ON sales.product_id = products.id
          AND sales.sold_at >= ?
     WHERE products.archived = 0
     GROUP BY products.id`,
    localDayStartUtc(13)
  );

  return rows.map((row) => {
    return {
      id: row.id,
      name: row.name,
      stock: row.stock,
      lowStockLevel: row.low_stock_level,
      trackStock: row.track_stock === 1,
      price: row.price,
      cost: row.cost,
      sold14: row.sold14,
    };
  });
}

// Sales per day of the week over the last 8 weeks.
// strftime('%w', ...) gives the weekday as a number: 0 = Sunday … 6 = Saturday.
// `days` = on how many different dates there were sales, so we can average.
export type WeekdaySales = {
  weekday: number;
  pesos: number;
  days: number;
};

export async function getSalesByWeekday(db: SQLiteDatabase): Promise<WeekdaySales[]> {
  const rows = await db.getAllAsync<{ weekday: string; pesos: number; days: number }>(
    `SELECT strftime('%w', sold_at, 'localtime') AS weekday,
            SUM(quantity * price_each) AS pesos,
            COUNT(DISTINCT date(sold_at, 'localtime')) AS days
     FROM sales
     WHERE sold_at >= ?
     GROUP BY weekday`,
    localDayStartUtc(55)
  );
  // strftime gives text ("0"…"6"); turn it into a number
  return rows.map((row) => {
    return { weekday: parseInt(row.weekday, 10), pesos: row.pesos, days: row.days };
  });
}

// How many sales per hour of the day, last 30 days. '%H' = the hour "00"…"23".
export async function getSalesByHour(
  db: SQLiteDatabase
): Promise<{ hour: number; sales: number }[]> {
  const rows = await db.getAllAsync<{ hour: string; sales: number }>(
    `SELECT strftime('%H', sold_at, 'localtime') AS hour, COUNT(*) AS sales
     FROM sales
     WHERE sold_at >= ?
     GROUP BY hour`,
    localDayStartUtc(29)
  );
  return rows.map((row) => {
    return { hour: parseInt(row.hour, 10), sales: row.sales };
  });
}

// Sales per category, last 30 days. Products without one count as "No category".
export async function getSalesByCategory(
  db: SQLiteDatabase
): Promise<{ category: string; pesos: number }[]> {
  return await db.getAllAsync<{ category: string; pesos: number }>(
    `SELECT COALESCE(products.category, 'No category') AS category,
            SUM(sales.quantity * sales.price_each) AS pesos
     FROM sales
     JOIN products ON products.id = sales.product_id
     WHERE sales.sold_at >= ?
     GROUP BY category
     ORDER BY pesos DESC`,
    localDayStartUtc(29)
  );
}

// The local date of the very first sale (null = no sales yet).
// Tells the forecast how much history there is.
export async function getFirstSaleDate(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ first: string | null }>(
    "SELECT MIN(date(sold_at, 'localtime')) AS first FROM sales"
  );
  return row !== null ? row.first : null;
}

// ─── v8: payment methods ─────────────────────────────────────────────

// How money came in. A union of exact texts: only these 3 are allowed.
export type PaymentMethod = "cash" | "gcash" | "maya";

// For buttons and lists: the method and how to show it
export const PAYMENT_METHODS: { method: PaymentMethod; label: string }[] = [
  { method: "cash", label: "Cash" },
  { method: "gcash", label: "GCash" },
  { method: "maya", label: "Maya" },
];

// Set how some sales were paid (e.g. one customer's sales in Scan to sell).
// One ? per id: [12, 13, 14] becomes "?, ?, ?".
export async function setSalesMethod(db: SQLiteDatabase, saleIds: number[], method: PaymentMethod) {
  if (saleIds.length === 0) {
    return;
  }
  const marks = saleIds.map(() => "?").join(", ");
  // ...saleIds = "spread": the ids one by one as separate values after `method`
  await db.runAsync(`UPDATE sales SET method = ? WHERE id IN (${marks})`, method, ...saleIds);
}

// ─── v8: transaction history ─────────────────────────────────────────

// One line in the history: a sale or an utang payment
export type Transaction = {
  kind: "sale" | "payment";
  id: number; // the sale's id or the payment's id
  title: string; // the product's name (sale) or the customer's name (payment)
  quantity: number; // pieces sold (0 for payments)
  amount: number; // pesos
  method: PaymentMethod;
  at: string; // local time, e.g. "2026-10-19 14:05:00"
  otherId: number; // the product's id (sale) or the customer's id (payment)
  reference: string | null; // GCash/Maya reference number (payments only)
  onUtang: boolean; // a sale on a receipt that was put on someone's utang
  voidedAt: string | null; // local time it was voided (null = counts)
  receiptId: number | null; // the basket the sale was on (null = one-tap sale or a payment)
};

// Text from the database → a PaymentMethod (anything unknown counts as cash)
function toMethod(text: string): PaymentMethod {
  if (text === "gcash" || text === "maya") {
    return text;
  }
  return "cash";
}

// Sales and utang payments of the last `days` days, newest first (max 500).
// UNION ALL glues the two lists; both SELECTs give the same columns.
export async function getTransactions(db: SQLiteDatabase, days: number): Promise<Transaction[]> {
  const rows = await db.getAllAsync<{
    kind: string;
    id: number;
    title: string;
    quantity: number;
    amount: number;
    method: string;
    at: string;
    other_id: number;
    reference: string | null;
    on_utang: number;
    voided_at: string | null;
    receipt_id: number | null;
  }>(
    `SELECT 'sale' AS kind, sales.id, products.name AS title, sales.quantity,
            sales.quantity * sales.price_each AS amount, sales.method,
            datetime(sales.sold_at, 'localtime') AS at, sales.product_id AS other_id,
            NULL AS reference,
            (SELECT COUNT(*) FROM receipts
             WHERE receipts.id = sales.receipt_id AND receipts.customer_id IS NOT NULL) AS on_utang,
            NULL AS voided_at, sales.receipt_id AS receipt_id
     FROM sales
     JOIN products ON products.id = sales.product_id
     WHERE sales.sold_at >= ?
     UNION ALL
     SELECT 'payment', utang_payments.id, customers.name, 0,
            utang_payments.amount, utang_payments.method,
            datetime(utang_payments.paid_at, 'localtime'), utang_payments.customer_id,
            utang_payments.reference, 0, NULL, NULL
     FROM utang_payments
     JOIN customers ON customers.id = utang_payments.customer_id
     WHERE utang_payments.paid_at >= ?
     UNION ALL
     SELECT 'sale', voided_sales.id, products.name, voided_sales.quantity,
            voided_sales.quantity * voided_sales.price_each, voided_sales.method,
            datetime(voided_sales.sold_at, 'localtime'), voided_sales.product_id, NULL,
            voided_sales.customer_name IS NOT NULL,
            datetime(voided_sales.voided_at, 'localtime'), voided_sales.receipt_id
     FROM voided_sales
     JOIN products ON products.id = voided_sales.product_id
     WHERE voided_sales.sold_at >= ?
     ORDER BY at DESC
     LIMIT 500`,
    periodStartUtc(days),
    periodStartUtc(days),
    periodStartUtc(days)
  );

  return rows.map((row) => {
    return {
      kind: row.kind === "payment" ? "payment" : "sale",
      id: row.id,
      title: row.title,
      quantity: row.quantity,
      amount: Math.round(row.amount * 100) / 100,
      method: toMethod(row.method),
      at: row.at,
      otherId: row.other_id,
      reference: row.reference,
      onUtang: row.on_utang > 0,
      voidedAt: row.voided_at,
      receiptId: row.receipt_id,
    };
  });
}

// Pesos per payment method
export type MethodTotals = Record<PaymentMethod, number>;

// The totals on top of Transactions. Added up by the database over the WHOLE
// period: the list itself stops at 500 rows, so adding up the rows gave a
// total that was too low in a busy month. Voided sales are not counted.
// Sales put on utang are left out too: no money came in yet. Their payments
// count on the day they are paid.
export async function getTransactionTotals(
  db: SQLiteDatabase,
  days: number
): Promise<{ sale: MethodTotals; payment: MethodTotals }> {
  const start = periodStartUtc(days);
  const rows = await db.getAllAsync<{ kind: string; method: string; total: number }>(
    `SELECT 'sale' AS kind, method, SUM(quantity * price_each) AS total
     FROM sales
     WHERE sold_at >= ?
       AND NOT EXISTS (SELECT 1 FROM receipts
                       WHERE receipts.id = sales.receipt_id AND receipts.customer_id IS NOT NULL)
     GROUP BY method
     UNION ALL
     SELECT 'payment', method, SUM(amount)
     FROM utang_payments
     WHERE paid_at >= ?
     GROUP BY method`,
    start,
    start
  );
  const sale: MethodTotals = { cash: 0, gcash: 0, maya: 0 };
  const payment: MethodTotals = { cash: 0, gcash: 0, maya: 0 };
  for (const row of rows) {
    const totals = row.kind === "payment" ? payment : sale;
    const method = toMethod(row.method);
    totals[method] = Math.round((totals[method] + row.total) * 100) / 100;
  }
  return { sale: sale, payment: payment };
}

// ─── v9: shopping list ────────────────────────────────────────────────

export type ShoppingItem = {
  id: number;
  productId: number | null; // null = typed by hand (not a product yet)
  name: string;
  quantity: number;
  checked: boolean; // bought
  stocked: boolean; // already added to stock
  stock: number | null; // how many are on the shelf now (products only)
  cost: number | null; // the product's saved puhunan each, if known
  price: number | null; // price each typed on the list (null = not typed)
  priceEach: number | null; // what we count with: typed price, else puhunan
  photo: string | null;
  category: string | null; // the product's category, for its icon (null = typed by hand)
  packName: string | null; // the product's pack ("case"), if it comes in one
  packSize: number | null; // pieces in that pack (24)
  byPack: boolean; // counted in packs on the list ("2 cases"); quantity is still pieces
};

// The whole list: still to buy first, then the bought ones; oldest first
export async function getShoppingList(db: SQLiteDatabase): Promise<ShoppingItem[]> {
  // LEFT JOIN: items typed by hand have no product, but must still show
  const rows = await db.getAllAsync<{
    id: number;
    product_id: number | null;
    name: string;
    quantity: number;
    checked: number;
    stocked: number;
    stock: number | null;
    cost: number | null;
    price: number | null;
    photo: string | null;
    category: string | null;
    pack_name: string | null;
    pack_size: number | null;
    by_pack: number;
  }>(
    `SELECT shopping_list.id, shopping_list.product_id, shopping_list.name,
            shopping_list.quantity, shopping_list.checked, shopping_list.stocked,
            shopping_list.price, shopping_list.by_pack, products.stock, products.cost,
            products.photo, products.category, products.pack_name, products.pack_size
     FROM shopping_list
     LEFT JOIN products ON products.id = shopping_list.product_id
     ORDER BY shopping_list.checked, shopping_list.id`
  );
  return rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    name: row.name,
    quantity: row.quantity,
    checked: row.checked === 1,
    stocked: row.stocked === 1,
    stock: row.stock,
    cost: row.cost,
    price: row.price,
    // ?? = "use the right side when the left is null"
    priceEach: row.price ?? row.cost,
    photo: row.photo,
    category: row.category,
    packName: row.pack_name,
    packSize: row.pack_size,
    byPack: row.by_pack === 1,
  }));
}

// Add one thing. A product that's already on the list (not bought yet) just
// gets the new quantity, so it never shows twice.
export async function addShoppingItem(
  db: SQLiteDatabase,
  name: string,
  quantity: number,
  productId: number | null,
  price: number | null = null
) {
  if (productId !== null) {
    const existing = await db.getFirstAsync<{ id: number }>(
      "SELECT id FROM shopping_list WHERE product_id = ? AND checked = 0",
      productId
    );
    if (existing !== null) {
      await db.runAsync("UPDATE shopping_list SET quantity = ? WHERE id = ?", quantity, existing.id);
      return;
    }
  }
  await db.runAsync(
    "INSERT INTO shopping_list (product_id, name, quantity, price) VALUES (?, ?, ?, ?)",
    productId,
    name,
    quantity,
    price
  );
}

// How many to buy of a product that's running low: enough for about a week
// at its speed of the last 14 days, and at least back to twice its alert
// level. Always at least 1.
function suggestedQuantity(movement: ProductMovement): number {
  const perDay = movement.sold14 / 14;
  const forAWeek = Math.ceil(perDay * 7) - movement.stock;
  const backToSafe = movement.lowStockLevel * 2 - movement.stock;
  return Math.max(1, forAWeek, backToSafe);
}

// Put every low-stock product on the list (not the ones already on it).
// Gives back how many were added.
export async function addLowStockToList(db: SQLiteDatabase): Promise<number> {
  const movements = await getProductMovement(db);
  let added = 0;
  for (const movement of movements) {
    const isLow = movement.trackStock && movement.stock <= movement.lowStockLevel;
    if (!isLow) {
      continue;
    }
    const onList = await db.getFirstAsync<{ id: number }>(
      "SELECT id FROM shopping_list WHERE product_id = ? AND checked = 0",
      movement.id
    );
    if (onList !== null) {
      continue;
    }
    await db.runAsync(
      "INSERT INTO shopping_list (product_id, name, quantity) VALUES (?, ?, ?)",
      movement.id,
      movement.name,
      suggestedQuantity(movement)
    );
    added = added + 1;
  }
  return added;
}

export async function setShoppingChecked(db: SQLiteDatabase, id: number, checked: boolean) {
  await db.runAsync("UPDATE shopping_list SET checked = ? WHERE id = ?", checked ? 1 : 0, id);
}

// Count a row in its product's pack (byPack true) or in pieces, with its
// quantity (still in pieces, e.g. 48 for 2 cases of 24)
export async function setShoppingByPack(db: SQLiteDatabase, id: number, byPack: boolean, quantity: number) {
  await db.runAsync("UPDATE shopping_list SET by_pack = ?, quantity = ? WHERE id = ?", [byPack ? 1 : 0, quantity, id]);
}

export async function setShoppingQuantity(db: SQLiteDatabase, id: number, quantity: number) {
  await db.runAsync("UPDATE shopping_list SET quantity = ? WHERE id = ?", Math.max(1, quantity), id);
}

// A new thing typed on the list became a real product (Add product form,
// with its stock already counted in): link the row and mark it bought + stocked
export async function linkShoppingToProduct(db: SQLiteDatabase, shoppingId: number, productId: number) {
  await db.runAsync(
    "UPDATE shopping_list SET product_id = ?, checked = 1, stocked = 1 WHERE id = ?",
    productId,
    shoppingId
  );
}

// The price each for one list item (null = clear it, use the puhunan again)
export async function setShoppingPrice(db: SQLiteDatabase, id: number, price: number | null) {
  await db.runAsync("UPDATE shopping_list SET price = ? WHERE id = ?", price, id);
}

// ─── Price later: a product with price 0 has no selling price yet ─────

// Save a price on a product that had none (or change it)
export async function setProductPrice(db: SQLiteDatabase, id: number, price: number) {
  await runInTransaction(db, async () => {
    // The puhunan stays the same, only the price changes
    const current = await db.getFirstAsync<{ cost: number | null }>(
      "SELECT cost FROM products WHERE id = ?",
      id
    );
    if (current !== null) {
      await recordPriceChange(db, id, price, current.cost, "price_later");
    }
    await db.runAsync("UPDATE products SET price = ? WHERE id = ?", price, id);
  });
}

// The store's usual markup, in percent: for each product that has both a
// price and a puhunan, (price - puhunan) / puhunan. We give back the MIDDLE
// one (the median), so one odd product doesn't pull it. Fewer than 3 products
// to learn from = null (the caller then uses a plain guess).
export async function getTypicalMarkupPercent(db: SQLiteDatabase): Promise<number | null> {
  const rows = await db.getAllAsync<{ price: number; cost: number }>(
    "SELECT price, cost FROM products WHERE archived = 0 AND price > 0 AND cost > 0"
  );
  if (rows.length < 3) {
    return null;
  }
  const markups = rows.map((row) => ((row.price - row.cost) / row.cost) * 100);
  markups.sort((a, b) => a - b);
  const middle = Math.floor(markups.length / 2);
  return markups.length % 2 === 1 ? markups[middle] : (markups[middle - 1] + markups[middle]) / 2;
}

// ─── 1.6: undo ───────────────────────────────────────────────────────

// For UNDO: before deleting a row we keep a copy of ALL its columns
// (SELECT *), so putBack() can insert exactly the same row again
// (same id, same date). Only for tables nothing else points to.
export type UndoTable = "shopping_list" | "expenses";
export type DeletedRow = {
  table: UndoTable;
  // Record<string, ...> = an object with any column names as keys
  values: Record<string, string | number | null>;
};

export async function deleteWithUndo(db: SQLiteDatabase, table: UndoTable, id: number): Promise<DeletedRow | null> {
  const values = await db.getFirstAsync<Record<string, string | number | null>>(
    `SELECT * FROM ${table} WHERE id = ?`,
    id
  );
  if (values === null) {
    return null; // already gone
  }
  await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
  return { table: table, values: values };
}

// INSERT INTO expenses (id, description, ...) VALUES (?, ?, ...)
export async function putBack(db: SQLiteDatabase, row: DeletedRow) {
  const columns = Object.keys(row.values);
  const questionMarks = columns.map(() => "?").join(", ");
  const values = columns.map((column) => row.values[column]);
  await db.runAsync(`INSERT INTO ${row.table} (${columns.join(", ")}) VALUES (${questionMarks})`, values);
}

// ─── v10: shopping trips (history) ───────────────────────────────────

export type ShoppingTrip = {
  id: number;
  at: string; // local time
  items: number; // how many lines
  total: number; // of the items that have a price
  noPrice: number; // items without a price (not in the total)
};

export type ShoppingTripItem = {
  name: string;
  quantity: number;
  price: number | null;
};

// "Done shopping": copy every bought (ticked) item into a new trip, then take
// them off the list. Gives back the trip's id, or null if nothing was bought.
export async function saveShoppingTrip(db: SQLiteDatabase): Promise<number | null> {
  let tripId: number | null = null;
  await runInTransaction(db, async () => {
    // The price we count with: typed on the list, else the product's puhunan
    const bought = await db.getAllAsync<{
      product_id: number | null;
      name: string;
      quantity: number;
      price: number | null;
    }>(
      `SELECT shopping_list.product_id, shopping_list.name, shopping_list.quantity,
              COALESCE(shopping_list.price, products.cost) AS price
       FROM shopping_list
       LEFT JOIN products ON products.id = shopping_list.product_id
       WHERE shopping_list.checked = 1
       ORDER BY shopping_list.id`
    );
    if (bought.length === 0) {
      return;
    }
    const result = await db.runAsync("INSERT INTO shopping_trips DEFAULT VALUES");
    tripId = result.lastInsertRowId;
    for (const item of bought) {
      await db.runAsync(
        "INSERT INTO shopping_trip_items (trip_id, product_id, name, quantity, price) VALUES (?, ?, ?, ?, ?)",
        tripId,
        item.product_id,
        item.name,
        item.quantity,
        item.price
      );
    }
    await db.runAsync("DELETE FROM shopping_list WHERE checked = 1");
  });
  return tripId;
}

// Every trip, newest first, with its total
export async function getShoppingTrips(db: SQLiteDatabase): Promise<ShoppingTrip[]> {
  const rows = await db.getAllAsync<{
    id: number;
    at: string;
    items: number;
    total: number | null;
    no_price: number;
  }>(
    `SELECT shopping_trips.id, datetime(shopping_trips.done_at, 'localtime') AS at,
            COUNT(shopping_trip_items.id) AS items,
            SUM(shopping_trip_items.quantity * shopping_trip_items.price) AS total,
            SUM(CASE WHEN shopping_trip_items.price IS NULL THEN 1 ELSE 0 END) AS no_price
     FROM shopping_trips
     JOIN shopping_trip_items ON shopping_trip_items.trip_id = shopping_trips.id
     GROUP BY shopping_trips.id
     ORDER BY shopping_trips.id DESC
     LIMIT 200`
  );
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    items: row.items,
    // SUM of nothing is NULL in SQL; ?? 0 turns that into 0
    total: Math.round((row.total ?? 0) * 100) / 100,
    noPrice: row.no_price,
  }));
}

export async function getShoppingTripItems(db: SQLiteDatabase, tripId: number): Promise<ShoppingTripItem[]> {
  return await db.getAllAsync<ShoppingTripItem>(
    "SELECT name, quantity, price FROM shopping_trip_items WHERE trip_id = ? ORDER BY id",
    tripId
  );
}

// "Buy these again": copy a past trip's items onto the shopping list, with
// the same quantities and prices. Items already on the list (not ticked yet)
// are skipped, so nothing is there twice. A product that was removed since
// goes on as a plain name. Gives back how many were added and skipped.
export async function copyTripToList(
  db: SQLiteDatabase,
  tripId: number
): Promise<{ added: number; skipped: number }> {
  let added = 0;
  let skipped = 0;
  await runInTransaction(db, async () => {
    // LEFT JOIN: also the items without a product (typed by hand).
    // products.archived is NULL for those (no product row joined).
    const rows = await db.getAllAsync<{
      product_id: number | null;
      name: string;
      quantity: number;
      price: number | null;
      archived: number | null;
    }>(
      `SELECT shopping_trip_items.product_id, shopping_trip_items.name,
              shopping_trip_items.quantity, shopping_trip_items.price, products.archived
       FROM shopping_trip_items
       LEFT JOIN products ON products.id = shopping_trip_items.product_id
       WHERE shopping_trip_items.trip_id = ?
       ORDER BY shopping_trip_items.id`,
      tripId
    );
    for (const row of rows) {
      const productId = row.product_id !== null && row.archived !== 1 ? row.product_id : null;
      // Already on the list? Same product, or the same name for hand-typed ones
      const existing =
        productId !== null
          ? await db.getFirstAsync<{ id: number }>(
              "SELECT id FROM shopping_list WHERE product_id = ? AND checked = 0",
              productId
            )
          : await db.getFirstAsync<{ id: number }>(
              "SELECT id FROM shopping_list WHERE name = ? COLLATE NOCASE AND checked = 0",
              row.name
            );
      if (existing !== null) {
        skipped = skipped + 1;
        continue;
      }
      await db.runAsync(
        "INSERT INTO shopping_list (product_id, name, quantity, price) VALUES (?, ?, ?, ?)",
        productId,
        row.name,
        row.quantity,
        row.price
      );
      added = added + 1;
    }
  });
  return { added: added, skipped: skipped };
}

// "Add bought items to stock": every ticked product that isn't in stock yet
// gets restocked with its list quantity (restock() then marks it stocked).
// Gives back how many products were restocked.
// ─── 2026-11-05: wallet balances (GCash, Maya, the load SIM) ─────────

// One wallet: what it has now, and when the owner last typed it in
export type WalletBalance = {
  balance: number; // now: what was typed + everything since
  setAt: string; // when it was typed (UTC, like every saved time)
  name: string | null; // the owner's own name for a 'custom_N' wallet (null for the others)
};

// The wallets table is made when the app starts (setUpDatabase). After an
// update while the app was open that hasn't happened yet, so these two make
// it first if it's missing (IF NOT EXISTS: nothing happens when it's there).
// 2026-11-06 migration: phones that made the table earlier have no `name`
// column (own-named wallets), so add it when PRAGMA table_info doesn't list it.
let walletsTableReady = false; // checked once per app start, not on every Home load

async function ensureWalletsTable(db: SQLiteDatabase) {
  if (walletsTableReady) {
    return;
  }
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS wallets (wallet TEXT PRIMARY KEY, balance REAL NOT NULL, set_at TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT)"
  );
  const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(wallets)");
  if (!columns.some((column) => column.name === "name")) {
    await db.execAsync("ALTER TABLE wallets ADD COLUMN name TEXT");
  }
  walletsTableReady = true;
}

// The owner checked the GCash app (or the load SIM) and types what it shows.
// One row per wallet: the new number replaces the old one. `name` is only for
// an own-named wallet; leaving it out keeps the name that is already saved
// (COALESCE = "the first one that isn't empty").
export async function setWalletBalance(db: SQLiteDatabase, wallet: string, balance: number, name?: string) {
  await ensureWalletsTable(db);
  await db.runAsync(
    `INSERT INTO wallets (wallet, balance, set_at, name) VALUES (?, ?, CURRENT_TIMESTAMP, ?)
     ON CONFLICT(wallet) DO UPDATE SET
       balance = excluded.balance,
       set_at = excluded.set_at,
       name = COALESCE(excluded.name, wallets.name)`,
    [wallet, balance, name !== undefined ? name : null]
  );
}

// Names of own-named wallets that were removed: { custom_1: "Cash on Hand" }.
// Their old cash-ins and cash-outs still show the name, and the id is never
// given to a new wallet.
export async function getRemovedWalletNames(db: SQLiteDatabase): Promise<Record<string, string>> {
  const saved = await getSetting(db, "removed_wallets");
  if (saved === null) {
    return {};
  }
  try {
    return JSON.parse(saved) ?? {};
  } catch {
    return {};
  }
}

// Take a wallet off the list. Only its balance goes: the cash-ins, cash-outs
// and sales stay as they are.
export async function removeWallet(db: SQLiteDatabase, wallet: string) {
  await ensureWalletsTable(db);
  const row = await db.getFirstAsync<{ name: string | null }>("SELECT name FROM wallets WHERE wallet = ?", wallet);
  // The name first: if saving it fails, the wallet is still there
  if (row !== null && row.name !== null) {
    const removed = await getRemovedWalletNames(db);
    removed[wallet] = row.name;
    await setSetting(db, "removed_wallets", JSON.stringify(removed));
  }
  await db.runAsync("DELETE FROM wallets WHERE wallet = ?", wallet);
}

// Every wallet the owner has set, with its balance now:
//   what was typed
//   + services since then (cash-in −, cash-out +, load −: services.wallet_change)
//   + sales paid by this wallet since then (GCash / Maya only)
//   + utang paid by this wallet since then (GCash / Maya only)
// Money moved some other way (the owner's own transfers) isn't known:
// that's why the owner can type the real number again any time.
export async function getWalletBalances(db: SQLiteDatabase): Promise<Record<string, WalletBalance>> {
  await ensureWalletsTable(db);
  const rows = await db.getAllAsync<{ wallet: string; balance: number; set_at: string; name: string | null }>(
    "SELECT wallet, balance, set_at, name FROM wallets"
  );
  const result: Record<string, WalletBalance> = {};
  if (rows.length === 0) {
    return result;
  }

  // The oldest "typed in" time of all wallets. Nothing older than this can
  // count for any wallet, so each table is read ONCE from here on (3 queries
  // in total, instead of up to 3 per wallet).
  let oldest = rows[0].set_at;
  for (const row of rows) {
    if (row.set_at < oldest) {
      oldest = row.set_at;
    }
  }

  const serviceRows = await db.getAllAsync<{ wallet: string; done_at: string; change: number }>(
    "SELECT wallet, done_at, wallet_change AS change FROM services WHERE done_at >= ?",
    [oldest]
  );
  const saleRows = await db.getAllAsync<{ method: string; sold_at: string; total: number }>(
    "SELECT method, sold_at, quantity * price_each AS total FROM sales WHERE method IN ('gcash', 'maya') AND sold_at >= ?",
    [oldest]
  );
  const paymentRows = await db.getAllAsync<{ method: string; paid_at: string; amount: number }>(
    "SELECT method, paid_at, amount FROM utang_payments WHERE method IN ('gcash', 'maya') AND paid_at >= ?",
    [oldest]
  );

  for (const row of rows) {
    // Same arithmetic as before, but each wallet only adds the rows that
    // belong to it and are newer than its own set_at.
    let total = row.balance;
    for (const service of serviceRows) {
      if (service.wallet === row.wallet && service.done_at >= row.set_at) {
        total = total + (service.change ?? 0);
      }
    }
    if (row.wallet === "gcash" || row.wallet === "maya") {
      for (const sale of saleRows) {
        if (sale.method === row.wallet && sale.sold_at >= row.set_at) {
          total = total + (sale.total ?? 0);
        }
      }
      for (const payment of paymentRows) {
        if (payment.method === row.wallet && payment.paid_at >= row.set_at) {
          total = total + (payment.amount ?? 0);
        }
      }
    }
    result[row.wallet] = { balance: Math.round(total * 100) / 100, setAt: row.set_at, name: row.name };
  }
  return result;
}

// One bought item whose price on the list is not its puhunan now
export type ShoppingCostChange = {
  name: string;
  oldCost: number | null; // the product's puhunan now (null = none yet)
  newCost: number; // the price each typed on the list
  price: number; // the selling price (0 = no price yet)
};

// Before "Stock what I bought": which bought products have a typed price
// that differs from their puhunan? Only reads, saves nothing, so the screen
// can ask first.
export async function getShoppingCostChanges(db: SQLiteDatabase): Promise<ShoppingCostChange[]> {
  const rows = await db.getAllAsync<{ name: string; cost: number | null; typed: number; price: number }>(
    `SELECT products.name AS name, products.cost AS cost, shopping_list.price AS typed, products.price AS price
     FROM shopping_list JOIN products ON products.id = shopping_list.product_id
     WHERE shopping_list.checked = 1 AND shopping_list.stocked = 0 AND shopping_list.price IS NOT NULL`
  );
  const changes: ShoppingCostChange[] = [];
  for (const row of rows) {
    if (!sameMoney(row.cost, row.typed)) {
      changes.push({ name: row.name, oldCost: row.cost, newCost: row.typed, price: row.price });
    }
  }
  return changes;
}

// Add the bought products to stock. `updateCost`: true = a price typed on
// the list becomes the new puhunan (the owner said Update); false = only
// the stock goes up, the puhunan stays as it was.
export async function restockBoughtShopping(db: SQLiteDatabase, updateCost: boolean): Promise<number> {
  const rows = await db.getAllAsync<{ product_id: number; quantity: number; price: number | null }>(
    `SELECT product_id, quantity, price FROM shopping_list
     WHERE checked = 1 AND stocked = 0 AND product_id IS NOT NULL`
  );
  for (const row of rows) {
    if (updateCost && row.price !== null) {
      // A price typed on the list = what we really paid → the new puhunan
      await restock(db, row.product_id, row.quantity, row.price);
    } else {
      await restock(db, row.product_id, row.quantity);
    }
  }
  return rows.length;
}

// ─── v10: receipts (one customer's basket) ───────────────────────────

// One receipt in the list
export type Receipt = {
  id: number;
  at: string; // local time, e.g. "2026-10-20 14:05:00"
  method: PaymentMethod;
  customerName: string | null; // put on this customer's utang (null = paid)
  customerId: number | null; // the same customer's id (null = paid)
  total: number;
  pieces: number;
  cashGiven: number | null; // cash handed over (null = not entered)
  voidedAt: string | null; // local time it was voided (null = a normal receipt)
};

// One line on a receipt: the same product at the same price, added up
export type ReceiptLine = {
  name: string;
  quantity: number;
  priceEach: number;
};

// "R-000012": the number printed on a receipt
export function receiptNumber(id: number): string {
  return `R-${String(id).padStart(6, "0")}`;
}

// Save one customer's sales as a receipt. Gives back the receipt's id.
// The sales are already saved (stock already went down); this only groups
// them and saves how they paid.
export async function saveReceipt(
  db: SQLiteDatabase,
  saleIds: number[],
  method: PaymentMethod,
  customerId: number | null = null
): Promise<number> {
  let receiptId = 0;
  await runInTransaction(db, async () => {
    // GCash / Maya: "not seen yet" (0) until the owner says Yes. Cash and
    // utang are never asked (null).
    const walletSeen = method === "cash" || customerId !== null ? null : 0;
    const result = await db.runAsync(
      "INSERT INTO receipts (method, customer_id, wallet_seen) VALUES (?, ?, ?)",
      method,
      customerId,
      walletSeen
    );
    receiptId = result.lastInsertRowId;
    if (saleIds.length > 0) {
      const marks = saleIds.map(() => "?").join(", ");
      await db.runAsync(
        `UPDATE sales SET receipt_id = ?, method = ? WHERE id IN (${marks})`,
        receiptId,
        method,
        ...saleIds
      );
    }
  });
  return receiptId;
}

// Change how a receipt was paid (on the receipt AND on its sales)
export async function changeReceiptMethod(db: SQLiteDatabase, receiptId: number, method: PaymentMethod) {
  await runInTransaction(db, async () => {
    // In an UPDATE, `method` on the right side is still the OLD one: the same
    // wallet keeps its answer, a new wallet asks again, cash is never asked.
    await db.runAsync(
      `UPDATE receipts
       SET wallet_seen = CASE WHEN ? = 'cash' THEN NULL WHEN method = ? THEN wallet_seen ELSE 0 END,
           method = ?
       WHERE id = ?`,
      method,
      method,
      method,
      receiptId
    );
    await db.runAsync("UPDATE sales SET method = ? WHERE receipt_id = ?", method, receiptId);
    // Cash given only makes sense for cash
    if (method !== "cash") {
      await db.runAsync("UPDATE receipts SET cash_given = NULL WHERE id = ?", receiptId);
    }
  });
}

// Save how much cash the customer gave (null = clear it, e.g. when the
// payment is changed to GCash)
export async function setReceiptCashGiven(db: SQLiteDatabase, receiptId: number, cashGiven: number | null) {
  await db.runAsync("UPDATE receipts SET cash_given = ? WHERE id = ?", cashGiven, receiptId);
}

// The sukli numbers of ONE day, shown as two quiet lines under Cash sales.
// Only for looking: it never changes the expected cash.
// ─── v24: "Did you see it in GCash?" ──────────────────────────────────

// A GCash / Maya sale the owner hasn't seen in the wallet's own app yet.
// Sarry can't check GCash itself: this only remembers what the owner said.
export type UnseenPayment = {
  id: number; // the receipt's id
  at: string; // local time, e.g. "2026-10-20 14:05:00"
  method: PaymentMethod;
  total: number;
};

export async function getUnseenPayments(db: SQLiteDatabase): Promise<UnseenPayment[]> {
  const rows = await db.getAllAsync<{ id: number; at: string; method: string; total: number }>(
    `SELECT receipts.id, datetime(receipts.created_at, 'localtime') AS at, receipts.method,
            SUM(sales.quantity * sales.price_each) AS total
     FROM receipts
     JOIN sales ON sales.receipt_id = receipts.id
     WHERE receipts.wallet_seen = 0
     GROUP BY receipts.id
     ORDER BY receipts.id DESC`
  );
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    method: toMethod(row.method),
    total: Math.round(row.total * 100) / 100,
  }));
}

// The owner's answer: true = "I saw it", false = "Not yet". Only for GCash /
// Maya sales. In the queue, so it waits for a method change tapped just before.
export async function setPaymentSeen(db: SQLiteDatabase, receiptId: number, seen: boolean) {
  await runInTransaction(db, async () => {
    await db.runAsync(
      "UPDATE receipts SET wallet_seen = ? WHERE id = ? AND method != 'cash'",
      seen ? 1 : 0,
      receiptId
    );
  });
}

export type DaySukliSummary = {
  handedOver: number; // total cash the customers handed over (receipts that saved it)
  sukliBack: number; // total sukli given back on those receipts
  withCash: number; // N: cash receipts that saved how much the customer gave
  cashReceipts: number; // M: all cash receipts of the day
};

// `day` is a local date like "2026-11-05" (same as getDayDrawerBreakdown)
export async function getDaySukliSummary(db: SQLiteDatabase, day: string): Promise<DaySukliSummary> {
  // One row per receipt: its total (from its sales) and the cash given.
  // A voided receipt is deleted, so it is not here. A receipt put on
  // utang (customer_id set) is not a cash sale, so it is skipped too.
  const row = await db.getFirstAsync<{
    handed: number | null;
    sukli: number | null;
    with_cash: number | null;
    all_cash: number | null;
  }>(
    `SELECT SUM(cash_given) AS handed,
            SUM(CASE WHEN cash_given IS NOT NULL AND cash_given > total
                     THEN cash_given - total ELSE 0 END) AS sukli,
            SUM(CASE WHEN cash_given IS NOT NULL THEN 1 ELSE 0 END) AS with_cash,
            COUNT(*) AS all_cash
     FROM (
       SELECT receipts.cash_given AS cash_given,
              SUM(sales.quantity * sales.price_each) AS total
       FROM receipts
       JOIN sales ON sales.receipt_id = receipts.id
       WHERE receipts.method = 'cash'
         AND receipts.customer_id IS NULL
         AND date(receipts.created_at, 'localtime') = ?
       GROUP BY receipts.id
     )`,
    day
  );
  if (row === null) {
    return { handedOver: 0, sukliBack: 0, withCash: 0, cashReceipts: 0 };
  }
  return {
    handedOver: Math.round((row.handed ?? 0) * 100) / 100,
    sukliBack: Math.round((row.sukli ?? 0) * 100) / 100,
    withCash: row.with_cash ?? 0,
    cashReceipts: row.all_cash ?? 0,
  };
}

// The receipts of the last `days` days, newest first, with their totals
// (worked out from their sales). Receipts with no sales left are skipped.
export async function getReceipts(db: SQLiteDatabase, days: number): Promise<Receipt[]> {
  const rows = await db.getAllAsync<{
    id: number;
    at: string;
    method: string;
    customer_name: string | null;
    customer_id: number | null;
    total: number;
    pieces: number;
    cash_given: number | null;
  }>(
    `SELECT receipts.id, datetime(receipts.created_at, 'localtime') AS at,
            receipts.method, customers.name AS customer_name, receipts.customer_id,
            receipts.cash_given,
            SUM(sales.quantity * sales.price_each) AS total,
            SUM(sales.quantity) AS pieces
     FROM receipts
     JOIN sales ON sales.receipt_id = receipts.id
     LEFT JOIN customers ON customers.id = receipts.customer_id
     WHERE receipts.created_at >= ?
     GROUP BY receipts.id
     ORDER BY receipts.id DESC
     LIMIT 300`,
    periodStartUtc(days)
  );
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    method: toMethod(row.method),
    customerName: row.customer_name,
    customerId: row.customer_id,
    total: Math.round(row.total * 100) / 100,
    pieces: row.pieces,
    cashGiven: row.cash_given,
    voidedAt: null,
  }));
}

// How many receipts in the last `days` days, and their total. Counted by the
// database over the whole period: the list above stops at 300 receipts.
export async function getReceiptsSummary(db: SQLiteDatabase, days: number): Promise<{ count: number; total: number }> {
  const row = await db.getFirstAsync<{ count: number; total: number | null }>(
    `SELECT COUNT(DISTINCT receipts.id) AS count, SUM(sales.quantity * sales.price_each) AS total
     FROM receipts
     JOIN sales ON sales.receipt_id = receipts.id
     WHERE receipts.created_at >= ?`,
    periodStartUtc(days)
  );
  return { count: row?.count ?? 0, total: Math.round((row?.total ?? 0) * 100) / 100 };
}

// The voided receipts of the last `days` days, newest first. A basket with
// some pieces still sold is not one of them (it shows as a normal receipt).
export async function getVoidedReceipts(db: SQLiteDatabase, days: number): Promise<Receipt[]> {
  const rows = await db.getAllAsync<{
    id: number;
    at: string;
    method: string;
    customer_name: string | null;
    total: number;
    pieces: number;
    voided_at: string;
  }>(
    `SELECT receipt_id AS id, datetime(MIN(sold_at), 'localtime') AS at,
            MIN(method) AS method, MAX(customer_name) AS customer_name,
            SUM(quantity * price_each) AS total, SUM(quantity) AS pieces,
            datetime(MAX(voided_at), 'localtime') AS voided_at
     FROM voided_sales
     WHERE receipt_id IS NOT NULL AND sold_at >= ?
       AND receipt_id NOT IN (SELECT receipt_id FROM sales WHERE receipt_id IS NOT NULL)
     GROUP BY receipt_id
     ORDER BY receipt_id DESC
     LIMIT 300`,
    periodStartUtc(days)
  );
  return rows.map((row) => ({
    id: row.id,
    at: row.at,
    method: toMethod(row.method),
    customerName: row.customer_name,
    customerId: null,
    total: Math.round(row.total * 100) / 100,
    pieces: row.pieces,
    cashGiven: null,
    voidedAt: row.voided_at,
  }));
}

// What was on a voided receipt
export async function getVoidedReceiptLines(db: SQLiteDatabase, receiptId: number): Promise<ReceiptLine[]> {
  const rows = await db.getAllAsync<{ name: string; quantity: number; price_each: number }>(
    `SELECT products.name, SUM(voided_sales.quantity) AS quantity, voided_sales.price_each
     FROM voided_sales
     JOIN products ON products.id = voided_sales.product_id
     WHERE voided_sales.receipt_id = ?
     GROUP BY voided_sales.product_id, voided_sales.price_each
     ORDER BY MIN(voided_sales.sale_id)`,
    receiptId
  );
  return rows.map((row) => ({ name: row.name, quantity: row.quantity, priceEach: row.price_each }));
}

// One customer's balance: all utang minus all payments (below 0 = they paid
// more than they owe, e.g. after a voided utang they had partly paid)
export async function getCustomerBalance(db: SQLiteDatabase, customerId: number): Promise<number> {
  const row = await db.getFirstAsync<{ balance: number }>(
    `SELECT COALESCE((SELECT SUM(amount) FROM utang_entries WHERE customer_id = ?), 0)
          - COALESCE((SELECT SUM(amount) FROM utang_payments WHERE customer_id = ?), 0) AS balance`,
    customerId,
    customerId
  );
  return row !== null ? Math.round(row.balance * 100) / 100 : 0;
}

// What's on one receipt
export async function getReceiptLines(db: SQLiteDatabase, receiptId: number): Promise<ReceiptLine[]> {
  const rows = await db.getAllAsync<{ name: string; quantity: number; price_each: number }>(
    `SELECT products.name, SUM(sales.quantity) AS quantity, sales.price_each
     FROM sales
     JOIN products ON products.id = sales.product_id
     WHERE sales.receipt_id = ?
     GROUP BY sales.product_id, sales.price_each
     ORDER BY MIN(sales.id)`,
    receiptId
  );
  return rows.map((row) => ({ name: row.name, quantity: row.quantity, priceEach: row.price_each }));
}

// Void a whole receipt: every sale on it goes back on the shelf (products
// that count stock) and moves to voided_sales, then the receipt goes. An
// utang written for it is removed too. (Receipt numbers are never reused.)
export async function voidReceipt(db: SQLiteDatabase, receiptId: number) {
  await runInTransaction(db, async () => {
    const sales = await db.getAllAsync<{ product_id: number; quantity: number }>(
      "SELECT product_id, quantity FROM sales WHERE receipt_id = ?",
      receiptId
    );
    for (const sale of sales) {
      await db.runAsync(
        "UPDATE products SET stock = stock + ? WHERE id = ? AND track_stock = 1",
        sale.quantity,
        sale.product_id
      );
    }
    await keepVoided(db, "sales.receipt_id = ?", receiptId);
    await db.runAsync("DELETE FROM sales WHERE receipt_id = ?", receiptId);
    // Put on utang? Then the customer doesn't owe it any more either
    // (otherwise they'd still owe for a sale that's gone, and the report's
    // "put on utang" would be subtracted from a sale that doesn't exist)
    await db.runAsync("DELETE FROM utang_entries WHERE receipt_id = ?", receiptId);
    await db.runAsync("DELETE FROM receipts WHERE id = ?", receiptId);
  });
}

// ─── v15: reference photos for Snap to identify ─────────────────────

// Snap to identify needs a few photos of each loose / no-barcode product,
// taken in the store. Fewer than SNAP_MIN = "needs photos".
export const SNAP_MIN = 3;
export const SNAP_MAX = 5;

export type SnapPhoto = {
  id: number;
  file: string; // file name in the photo folder (src/photos.ts)
};

// One product's reference photos that I took myself, oldest first
// (learned ones are counted separately: countLearnedSnapPhotos)
export async function getSnapPhotos(db: SQLiteDatabase, productId: number): Promise<SnapPhoto[]> {
  return await db.getAllAsync<SnapPhoto>(
    "SELECT id, file FROM snap_photos WHERE product_id = ? AND learned = 0 ORDER BY id",
    productId
  );
}

// The photos Snap kept after sales of this product, oldest first
export async function getLearnedSnapPhotos(db: SQLiteDatabase, productId: number): Promise<SnapPhoto[]> {
  return await db.getAllAsync<SnapPhoto>(
    "SELECT id, file FROM snap_photos WHERE product_id = ? AND learned = 1 ORDER BY id",
    productId
  );
}

export async function countLearnedSnapPhotos(db: SQLiteDatabase, productId: number): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM snap_photos WHERE product_id = ? AND learned = 1",
    productId
  );
  return row !== null ? row.count : 0;
}

// Gives back the new photo's id (to save its embedding right after).
// learned = true: Snap kept it after a sale (not taken by me).
export async function addSnapPhoto(
  db: SQLiteDatabase,
  productId: number,
  file: string,
  learned: boolean = false
): Promise<number> {
  const result = await db.runAsync(
    "INSERT INTO snap_photos (product_id, file, learned) VALUES (?, ?, ?)",
    productId,
    file,
    learned ? 1 : 0
  );
  snapLibraryChanged();
  return result.lastInsertRowId;
}

// Snap's habit tie-breaker: how many of each product were sold around this
// hour (this hour, the one before and the one after) in the last 30 days.
// { 12: 30, 15: 4 }. Products with none are not in it.
export async function getSalesAroundThisHour(db: SQLiteDatabase): Promise<Record<number, number>> {
  const hour = new Date().getHours(); // 0-23, phone time
  const rows = await db.getAllAsync<{ product_id: number; count: number }>(
    `SELECT product_id, SUM(quantity) AS count FROM sales
     WHERE sold_at >= datetime('now', '-30 days')
       AND CAST(strftime('%H', sold_at, 'localtime') AS INTEGER) BETWEEN ? AND ?
     GROUP BY product_id`,
    hour - 1,
    hour + 1
  );
  const counts: Record<number, number> = {};
  for (const row of rows) {
    counts[row.product_id] = row.count;
  }
  return counts;
}

// Save a photo's embedding (bytes from embeddingToBytes in src/snap.ts)
export async function setSnapEmbedding(db: SQLiteDatabase, id: number, bytes: Uint8Array) {
  await db.runAsync("UPDATE snap_photos SET embedding = ? WHERE id = ?", bytes, id);
}

// Every Snap photo of products still in use, with its saved embedding
// (null = not read by the model yet). For the Snap button.
export type SnapPhotoForMatching = {
  id: number;
  productId: number;
  file: string;
  learned: number; // 1 = Snap kept it after a sale, 0 = taken by the owner (SQLite has no booleans)
  embedding: Uint8Array | null; // SQLite gives a BLOB back as bytes
};

export async function getSnapPhotosForMatching(db: SQLiteDatabase): Promise<SnapPhotoForMatching[]> {
  return await db.getAllAsync<SnapPhotoForMatching>(
    `SELECT snap_photos.id AS id, snap_photos.product_id AS productId,
            snap_photos.file AS file, snap_photos.learned AS learned,
            snap_photos.embedding AS embedding
     FROM snap_photos
     JOIN products ON products.id = snap_photos.product_id
     WHERE products.archived = 0`
  );
}

// A cheap "fingerprint" of what Snap compares with: how many Snap photos of
// products in use (and the newest id), and the same for "Not an item" photos.
// No BLOBs are read, so it is quick. Snap asks now and then (every few
// seconds, not every frame) to notice a change nobody announced.
export async function getSnapLibrarySignature(db: SQLiteDatabase): Promise<string> {
  const photos = await db.getFirstAsync<{ count: number; newest: number | null }>(
    `SELECT COUNT(*) AS count, MAX(snap_photos.id) AS newest
     FROM snap_photos
     JOIN products ON products.id = snap_photos.product_id
     WHERE products.archived = 0`
  );
  const nothing = await db.getFirstAsync<{ count: number; newest: number | null }>(
    "SELECT COUNT(*) AS count, MAX(id) AS newest FROM snap_nothing"
  );
  return (
    (photos?.count ?? 0) + "/" + (photos?.newest ?? 0) + "/" + (nothing?.count ?? 0) + "/" + (nothing?.newest ?? 0)
  );
}

// ─── "Not an item" photos (snap_nothing) ────────────────────────────

export type NothingPhoto = {
  id: number;
  file: string;
  embedding: Uint8Array | null; // null = not read by the model yet
};

export async function getNothingPhotos(db: SQLiteDatabase): Promise<NothingPhoto[]> {
  return await db.getAllAsync<NothingPhoto>("SELECT id, file, embedding FROM snap_nothing ORDER BY id");
}

// How many "Not an item" photos there are (only counts them, so it's quick)
export async function countNothingPhotos(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM snap_nothing");
  if (row === null) {
    return 0;
  }
  return row.count;
}

// Gives back the new photo's id
export async function addNothingPhoto(db: SQLiteDatabase, file: string): Promise<number> {
  const result = await db.runAsync("INSERT INTO snap_nothing (file) VALUES (?)", file);
  snapLibraryChanged();
  return result.lastInsertRowId;
}

export async function setNothingEmbedding(db: SQLiteDatabase, id: number, bytes: Uint8Array) {
  await db.runAsync("UPDATE snap_nothing SET embedding = ? WHERE id = ?", bytes, id);
}

// ─── Snap's right picks per product (snap_trust) ────────────────────

// { 12: 10, 15: 3 }: right picks in a row. Products with none are not in it.
export async function getAllSnapTrust(db: SQLiteDatabase): Promise<Record<number, number>> {
  const rows = await db.getAllAsync<{ product_id: number; right_picks: number }>(
    "SELECT product_id, right_picks FROM snap_trust"
  );
  const trust: Record<number, number> = {};
  for (const row of rows) {
    trust[row.product_id] = row.right_picks;
  }
  return trust;
}

export async function getSnapTrust(db: SQLiteDatabase, productId: number): Promise<number> {
  const row = await db.getFirstAsync<{ right_picks: number }>(
    "SELECT right_picks FROM snap_trust WHERE product_id = ?",
    productId
  );
  return row !== null ? row.right_picks : 0;
}

// Add the row, or change it if the product already has one
// (ON CONFLICT ... DO UPDATE = SQLite's "insert or update")
export async function setSnapTrust(db: SQLiteDatabase, productId: number, rightPicks: number) {
  await db.runAsync(
    `INSERT INTO snap_trust (product_id, right_picks) VALUES (?, ?)
     ON CONFLICT(product_id) DO UPDATE SET right_picks = excluded.right_picks`,
    productId,
    rightPicks
  );
}

// ─── Train Snap's dots (snap_dots) ──────────────────────────────────

export type SnapDot = {
  productId: number;
  embedding: Uint8Array; // bytes from embeddingToBytes in src/snap.ts
};

// Every side Snap has proven, oldest first
export async function getSnapDots(db: SQLiteDatabase): Promise<SnapDot[]> {
  return await db.getAllAsync<SnapDot>("SELECT product_id AS productId, embedding FROM snap_dots ORDER BY id");
}

export async function addSnapDot(db: SQLiteDatabase, productId: number, embedding: Uint8Array) {
  await db.runAsync("INSERT INTO snap_dots (product_id, embedding) VALUES (?, ?)", productId, embedding);
}

// Removes the row only. The file stays, so Undo can put the row back.
export async function deleteNothingPhoto(db: SQLiteDatabase, id: number) {
  await db.runAsync("DELETE FROM snap_nothing WHERE id = ?", id);
  snapLibraryChanged();
}

// Removes the row only. The file stays, so Undo can put the row back.
export async function deleteSnapPhoto(db: SQLiteDatabase, id: number) {
  await db.runAsync("DELETE FROM snap_photos WHERE id = ?", id);
  snapLibraryChanged();
}

// How many reference photos each product has: { 12: 3, 15: 1 }.
// Products with none are not in it (read them as 0).
export async function getSnapPhotoCounts(db: SQLiteDatabase): Promise<Record<number, number>> {
  const rows = await db.getAllAsync<{ product_id: number; count: number }>(
    "SELECT product_id, COUNT(*) AS count FROM snap_photos GROUP BY product_id"
  );
  const counts: Record<number, number> = {};
  for (const row of rows) {
    counts[row.product_id] = row.count;
  }
  return counts;
}

// Every Snap photo of products still in use, with the product's name
// (Snap test screen, and later the Snap button)
export type SnapPhotoWithProduct = {
  id: number;
  productId: number;
  productName: string;
  file: string;
  learned: number; // 1 = Snap kept it after a sale, 0 = taken by the owner
};

export async function getAllSnapPhotos(db: SQLiteDatabase): Promise<SnapPhotoWithProduct[]> {
  return await db.getAllAsync<SnapPhotoWithProduct>(
    `SELECT snap_photos.id AS id, snap_photos.product_id AS productId, products.name AS productName,
            snap_photos.file AS file, snap_photos.learned AS learned
     FROM snap_photos
     JOIN products ON products.id = snap_photos.product_id
     WHERE products.archived = 0
     ORDER BY products.name, snap_photos.id`
  );
}

// ─── Speed test (Sarry Dev only): a real-size store ─────────────────

// Test products carry this in other_names, so they can be found and removed
export const TEST_PRODUCT_MARK = "speed-test-item";

// Adds `count` products like a real store has (prices, stock, categories),
// each with a few sales spread over the last 30 days (never today, so
// today's money stays real). One transaction: all or nothing, and fast.
export async function addTestProducts(db: SQLiteDatabase, count: number) {
  await runInTransaction(db, async () => {
    for (let i = 1; i <= count; i++) {
      const price = 5 + (i % 40) * 2.5; // ₱5 to ₱102.50
      const result = await db.runAsync(
        "INSERT INTO products (name, price, stock, low_stock_level, barcode, track_stock, photo, cost, category, other_names) VALUES (?, ?, ?, ?, NULL, 1, NULL, ?, ?, ?)",
        `Test item ${String(i).padStart(3, "0")}`,
        price,
        i % 25, // some sold out, some low
        5,
        Math.round(price * 0.8 * 100) / 100,
        DEFAULT_CATEGORIES[i % DEFAULT_CATEGORIES.length],
        TEST_PRODUCT_MARK
      );
      const productId = result.lastInsertRowId;
      for (let s = 0; s < 4; s++) {
        const daysBack = 1 + ((i + s * 7) % 30);
        await db.runAsync(
          "INSERT INTO sales (product_id, quantity, price_each, cost_each, sold_at) VALUES (?, ?, ?, ?, datetime('now', ?))",
          productId,
          1 + (s % 3),
          price,
          Math.round(price * 0.8 * 100) / 100,
          `-${daysBack} days`
        );
      }
    }
  });
}

// How many test products there are now
export async function countTestProducts(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM products WHERE other_names = ?",
    TEST_PRODUCT_MARK
  );
  return row !== null ? row.n : 0;
}

// Removes the test products and everything that points to them (their
// sales, restocks, counts, list rows, Snap photos and trust)
export async function removeTestProducts(db: SQLiteDatabase) {
  const ids = "SELECT id FROM products WHERE other_names = ?";
  await runInTransaction(db, async () => {
    for (const table of [
      "sales",
      "voided_sales",
      "restocks",
      "stock_counts",
      "pull_outs",
      "shopping_list",
      "shopping_trip_items",
      "snap_photos",
      "snap_trust",
      "snap_dots",
      "price_changes",
    ]) {
      await db.runAsync(`DELETE FROM ${table} WHERE product_id IN (${ids})`, TEST_PRODUCT_MARK);
    }
    await db.runAsync("DELETE FROM products WHERE other_names = ?", TEST_PRODUCT_MARK);
  });
  snapLibraryChanged();
}

// Read several settings in ONE query. Keys never saved are simply missing
// from the result (so the caller's default still applies).
export async function getSettings(
  db: SQLiteDatabase,
  keys: string[]
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  if (keys.length === 0) {
    return result;
  }
  // One "?" per key: "?, ?, ?"
  const marks = keys.map(() => "?").join(", ");
  const rows = await db.getAllAsync<{ key: string; value: string | null }>(
    `SELECT key, value FROM settings WHERE key IN (${marks})`,
    keys
  );
  for (const row of rows) {
    if (row.value !== null) {
      result[row.key] = row.value;
    }
  }
  return result;
}
