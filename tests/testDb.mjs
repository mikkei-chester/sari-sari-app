// A database in memory that answers like expo-sqlite, so the tests run the
// REAL src/db.ts. Nothing is saved; every test starts with an empty store.
import { DatabaseSync } from "node:sqlite";

import { setUpDatabase } from "@/db";

export function emptyDb() {
  const sqlite = new DatabaseSync(":memory:");
  // expo-sqlite takes the values one by one or as one list
  const values = (params) => (params.length === 1 && Array.isArray(params[0]) ? params[0] : params);
  return {
    async execAsync(sql) {
      sqlite.exec(sql);
    },
    async runAsync(sql, ...params) {
      const result = sqlite.prepare(sql).run(...values(params));
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    async getAllAsync(sql, ...params) {
      return sqlite.prepare(sql).all(...values(params)).map((row) => ({ ...row }));
    },
    async getFirstAsync(sql, ...params) {
      const row = sqlite.prepare(sql).get(...values(params));
      return row === undefined ? null : { ...row };
    },
    async withTransactionAsync(work) {
      sqlite.exec("BEGIN");
      try {
        await work();
        sqlite.exec("COMMIT");
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

export async function newStore() {
  const db = emptyDb();
  await setUpDatabase(db);
  return db;
}

// Adds a product and gives it back as the app sees it
export async function addItem(db, name, price, cost, stock) {
  const result = await db.runAsync(
    "INSERT INTO products (name, price, cost, stock) VALUES (?, ?, ?, ?)", name, price, cost, stock
  );
  const { getProductById } = await import("@/db");
  return await getProductById(db, result.lastInsertRowId);
}
