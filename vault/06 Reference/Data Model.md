# Data Model (draft)

Starting point — change it as the app teaches you what you need. Record big changes in `02 Decisions/`.

## v1
```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price REAL NOT NULL,          -- selling price in pesos
  stock INTEGER NOT NULL DEFAULT 0,
  low_stock_level INTEGER NOT NULL DEFAULT 5,
  barcode TEXT,                 -- v3
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  archived INTEGER NOT NULL DEFAULT 0,  -- 1 = removed, see [[Archive products instead of deleting]]
  track_stock INTEGER NOT NULL DEFAULT 1,  -- 0 = loose item, see [[Loose items do not track stock]]
  photo TEXT,  -- file name in the app's product-photos folder (backups carry the files in a backup_photos table)
  cost REAL,  -- puhunan per piece; NULL = not entered
  category TEXT,  -- e.g. Drinks; NULL = none
  favorite INTEGER NOT NULL DEFAULT 0  -- 1 = in Quick sell on Home
);

CREATE TABLE sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  price_each REAL NOT NULL,     -- price at the time of sale
  sold_at TEXT DEFAULT CURRENT_TIMESTAMP,
  cost_each REAL,               -- cost at the time of sale (NULL = unknown), for profit
  method TEXT NOT NULL DEFAULT 'cash'  -- 'cash' | 'gcash' | 'maya' (v8)
);

CREATE TABLE restocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  restocked_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### stock_counts (v1.5)
```sql
CREATE TABLE stock_counts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id),
  expected INTEGER NOT NULL,   -- what the app said
  counted INTEGER NOT NULL,    -- what was really on the shelf
  counted_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```
counted − expected < 0 = pieces gone without a recorded sale.

### price_changes (v20, 1.9.0, 2026-11-19)
```sql
CREATE TABLE price_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id),
  old_price REAL NOT NULL,
  new_price REAL NOT NULL,
  old_cost REAL,               -- NULL = no puhunan saved
  new_cost REAL,
  source TEXT NOT NULL,        -- 'edit' | 'restock' | 'price_later'
  changed_at TEXT DEFAULT CURRENT_TIMESTAMP
);
-- index: idx_price_changes_product (product_id)
```
One row only when the price or puhunan really changed (down too). Written by `recordPriceChange` in db.ts,
inside the same transaction as the UPDATE. See [[Price change history]].

### drawer_counts (v4)
```sql
CREATE TABLE drawer_counts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  expected REAL NOT NULL,         -- Cash expected from the day's business
  starting_change REAL NOT NULL,  -- put in the drawer in the morning
  counted REAL NOT NULL,          -- everything in the drawer at closing
  counted_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```
difference = (counted − starting_change) − expected. Below 0 = short.

### expenses (v5)
```sql
CREATE TABLE expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  from_drawer INTEGER NOT NULL DEFAULT 1,  -- 1 = paid with drawer cash (lowers Cash expected)
  spent_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```
Net profit = profit − expenses. Cash expected = sales − put on utang + utang paid − expenses from the drawer.

### settings (v5)
```sql
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);  -- e.g. owner_pin
```

## v2 — utang
```sql
CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  note TEXT
);

CREATE TABLE utang_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  description TEXT,
  amount REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  from_sale INTEGER NOT NULL DEFAULT 0  -- 1 = made by "Put on utang" (items already counted as sales)
);

CREATE TABLE utang_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  amount REAL NOT NULL,
  paid_at TEXT DEFAULT CURRENT_TIMESTAMP,
  method TEXT NOT NULL DEFAULT 'cash',  -- 'cash' | 'gcash' | 'maya' (v8)
  reference TEXT                        -- GCash/Maya reference number
);
```
Total owed = sum of `utang_entries.amount` − sum of `utang_payments.amount` for that customer.

## v10: receipts, shopping trips, list prices
```sql
CREATE TABLE receipts (            -- one customer's basket
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  method TEXT NOT NULL DEFAULT 'cash',
  customer_id INTEGER REFERENCES customers(id)  -- put on utang (NULL = paid)
);
-- sales.receipt_id INTEGER (NULL = sold alone, e.g. Home)

CREATE TABLE shopping_trips (id INTEGER PRIMARY KEY AUTOINCREMENT, done_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE shopping_trip_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trip_id INTEGER NOT NULL REFERENCES shopping_trips(id),
  product_id INTEGER REFERENCES products(id),
  name TEXT NOT NULL, quantity INTEGER NOT NULL, price REAL  -- a copy
);
-- shopping_list.price REAL (price each typed on the list; NULL = use products.cost)
-- wallets (wallet TEXT PRIMARY KEY 'gcash'|'maya'|'load', balance REAL, set_at TEXT): 2026-11-05; balance now = this + services.wallet_change + GCash/Maya sales + bayad since set_at
-- shopping_list.by_pack INTEGER DEFAULT 0 (2026-11-05: 1 = counted in the product's pack, "2 cases"; quantity is still PIECES, price still per piece)
```
Decision: [[Receipts and shopping trips as tables]].

## Why `price_each` in sales?
Prices change. Saving the price at the time of sale keeps old sales totals correct.

## v11: customer phone and utang limit
- `customers.phone` TEXT (NULL = none): SMS reminders go straight to it.
- `customers.utang_limit` REAL (NULL = no limit): warn before utang goes above it.

## v12: packs
- `products.pack_name` TEXT (NULL = none), `products.pack_size` INTEGER: restock by the pack; stock stays in pieces.
- v14: `products.other_names` TEXT ("yelo, ice tubig", lowercase, NULL = none): search finds the product by these words too.
- v15: table `snap_photos` (id, product_id → products, file TEXT, created_at): 3–5 reference photos per no-barcode product for [[Snap to identify]]. Backups carry the files.
- v17: `snap_photos.learned` INTEGER 0/1 (1 = kept by Snap after a sale, max 7 per product). Indexes (2026-10-28): `idx_sales_sold_at`, `idx_sales_product`, `idx_utang_entries_customer`, `idx_utang_payments_customer`, `idx_snap_photos_product`.
- v18: `snap_nothing` (id, file, embedding BLOB, created_at): "Not an item" photos Snap ignores (empty counter, hand, face). In backups (photos too).
- v19: `snap_trust` (product_id PK, right_picks): Snap's right picks in a row per product; `EARN_PICKS` (5) = sells without a tap.
- v21: `snap_dots` (id, product_id, embedding BLOB, created_at): Train Snap's dots, one row per side of an item Snap guessed right. Never used for selling.
- v20: `products.pack_price REAL` (NULL = no whole-pack price): a whole pack sold as one. `sellPack` saves 1 sale of `pack_size` pieces at `pack_price / pack_size` each ([[Sell a whole pack]]).
- v16: `snap_photos.embedding` BLOB (the model's 1024 numbers as 4096 bytes, NULL = not read yet).

## v13: promise to pay
- `customers.promise_date` TEXT (local date "2026-10-25", NULL = none), `customers.promise_note` TEXT ("sahod day").

## v24 (1.11, 2026-12-28)
- `receipts.wallet_seen` INTEGER: did the owner see the GCash / Maya payment? 0 = not yet, 1 = seen, NULL = never asked (cash, utang, sales before 1.11). See [[GCash check starts at Not yet]].
- `customers.deleted_at` TEXT (NULL = in use): a deleted, paid-up customer; the row stays without the name. See [[Deleting a paid customer keeps the peso rows]].
- `pull_outs.reason` can be 'own_use' (kuha sa tindahan) besides 'expired'. See [[Kuha sa tindahan uses pull_outs]].
