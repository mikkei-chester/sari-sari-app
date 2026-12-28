import assert from "node:assert/strict";
import { test } from "node:test";

import * as data from "@/db";
import { addItem, newStore } from "./testDb.mjs";

// A phone on 1.10 has the tables without 1.11's columns. Drop them, then open
// the app again: everything must still be there.
test("updating from 1.10 keeps the store's data, and opening twice is fine", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 10);
  await data.addCustomer(db, "Aling Nena");
  const receipt = await data.saveReceipt(db, [await data.sell(db, coke, 1)], "gcash");
  await db.execAsync("ALTER TABLE receipts DROP COLUMN wallet_seen; ALTER TABLE customers DROP COLUMN deleted_at;");
  for (const name of ["customer_name", "customer_number", "reference", "note"]) {
    await db.execAsync(`ALTER TABLE services DROP COLUMN ${name}`);
  }
  await data.setUpDatabase(db);
  await data.setUpDatabase(db);
  assert.equal((await data.getProductById(db, coke.id)).stock, 9);
  assert.equal((await data.getCustomersWithBalance(db))[0].name, "Aling Nena");
  assert.equal((await data.getReceipts(db, 7))[0].id, receipt);
  assert.equal((await data.getUnseenPayments(db)).length, 0);
});
