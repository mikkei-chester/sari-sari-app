import assert from "node:assert/strict";
import { test } from "node:test";

import * as data from "@/db";
import { addItem, newStore } from "./testDb.mjs";

async function sale(db, method, customerId = null) {
  const coke = await addItem(db, "Coke", 20, 15, 10);
  return await data.saveReceipt(db, [await data.sell(db, coke, 2)], method, customerId);
}

test("a GCash or Maya sale starts as not seen yet; cash is never asked", async () => {
  const db = await newStore();
  await sale(db, "cash");
  const gcash = await sale(db, "gcash");
  const maya = await sale(db, "maya");
  const list = await data.getUnseenPayments(db);
  assert.deepEqual(list.map((row) => [row.id, row.method, row.total]).sort(), [[gcash, "gcash", 40], [maya, "maya", 40]]);
});

test("Yes takes it off the list, Not yet puts it back", async () => {
  const db = await newStore();
  const id = await sale(db, "gcash");
  await data.setPaymentSeen(db, id, true);
  assert.equal((await data.getUnseenPayments(db)).length, 0);
  await data.setPaymentSeen(db, id, false);
  assert.equal((await data.getUnseenPayments(db)).length, 1);
});

test("changing cash to GCash asks; changing back to cash forgets", async () => {
  const db = await newStore();
  const id = await sale(db, "cash");
  await data.changeReceiptMethod(db, id, "gcash");
  assert.equal((await data.getUnseenPayments(db)).length, 1);
  await data.changeReceiptMethod(db, id, "cash");
  assert.equal((await data.getUnseenPayments(db)).length, 0);
});

test("tapping the same wallet again keeps the Yes; another wallet asks again", async () => {
  const db = await newStore();
  const id = await sale(db, "gcash");
  await data.setPaymentSeen(db, id, true);
  await data.changeReceiptMethod(db, id, "gcash");
  assert.equal((await data.getUnseenPayments(db)).length, 0);
  await data.changeReceiptMethod(db, id, "maya");
  assert.equal((await data.getUnseenPayments(db)).length, 1);
});

test("setPaymentSeen never marks a cash sale", async () => {
  const db = await newStore();
  const id = await sale(db, "cash");
  await data.setPaymentSeen(db, id, false);
  assert.equal((await data.getUnseenPayments(db)).length, 0);
});

test("a voided sale leaves the list", async () => {
  const db = await newStore();
  const id = await sale(db, "gcash");
  await data.voidReceipt(db, id);
  assert.equal((await data.getUnseenPayments(db)).length, 0);
});

test("GCash sales from before 1.11 are not on the list", async () => {
  const db = await newStore();
  const id = await sale(db, "gcash");
  // What an old phone's row looks like after the update adds the column
  await db.runAsync("UPDATE receipts SET wallet_seen = NULL WHERE id = ?", id);
  assert.equal((await data.getUnseenPayments(db)).length, 0);
});

test("checking a payment doesn't change the totals", async () => {
  const db = await newStore();
  const id = await sale(db, "gcash");
  const before = await data.getSalesTotals(db, 1);
  await data.setPaymentSeen(db, id, true);
  assert.deepEqual(await data.getSalesTotals(db, 1), before);
});
