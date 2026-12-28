import assert from "node:assert/strict";
import { test } from "node:test";

import * as data from "@/db";
import { monthOf } from "@/dateBounds";
import { addItem, newStore } from "./testDb.mjs";

const month = monthOf(new Date());

// Nena took ₱40 on utang (one receipt, one voided receipt) and paid it all
async function paidUpNena(db) {
  const coke = await addItem(db, "Coke", 20, 15, 10);
  await data.addCustomer(db, "Aling Nena");
  const { id } = (await data.getCustomersWithBalance(db))[0];
  await data.updateCustomerDetails(db, id, "0917", 500);
  const wrong = await data.saveReceipt(db, [await data.sell(db, coke, 1)], "cash", id);
  await data.voidReceipt(db, wrong);
  const receipt = await data.saveReceipt(db, [await data.sell(db, coke, 2)], "cash", id);
  await data.addUtangEntry(db, id, "for Nena's kid", 40, true, receipt);
  return id;
}

async function everyText(db) {
  let all = "";
  for (const table of ["customers", "utang_entries", "utang_payments", "voided_sales", "receipts"]) {
    all += JSON.stringify(await db.getAllAsync(`SELECT * FROM ${table}`));
  }
  return all;
}

test("a customer who still owes can't be deleted", async () => {
  const db = await newStore();
  const id = await paidUpNena(db);
  await assert.rejects(data.deletePaidCustomer(db, id), /still owe/i);
  assert.equal((await data.getCustomerById(db, id)).name, "Aling Nena");
});

test("a customer who paid too much can't be deleted (the store owes them)", async () => {
  const db = await newStore();
  const id = await paidUpNena(db);
  await data.addPayment(db, id, 50, "cash", null);
  await assert.rejects(data.deletePaidCustomer(db, id));
});

test("deleting wipes the name, number and notes everywhere", async () => {
  const db = await newStore();
  const id = await paidUpNena(db);
  await data.addPayment(db, id, 40, "gcash", "REF123");
  await data.deletePaidCustomer(db, id);
  assert.deepEqual(await data.getCustomersWithBalance(db), []);
  assert.equal(await data.getCustomerById(db, id), null);
  assert.doesNotMatch(await everyText(db), /Nena|0917|REF123/);
});

test("deleting doesn't change any total", async () => {
  const db = await newStore();
  const id = await paidUpNena(db);
  await data.addPayment(db, id, 40, "cash", null);
  const totals = await data.getMonthTotals(db, month);
  const utang = await data.getMonthUtang(db, month);
  const rows = (await data.getTransactions(db, 7)).length;
  await data.deletePaidCustomer(db, id);
  assert.deepEqual(await data.getMonthTotals(db, month), totals);
  assert.deepEqual(await data.getMonthUtang(db, month), utang);
  assert.equal((await data.getTransactions(db, 7)).length, rows);
});

test("the same name can be added again, as a new person with no history", async () => {
  const db = await newStore();
  const id = await paidUpNena(db);
  await data.addPayment(db, id, 40, "cash", null);
  await data.deletePaidCustomer(db, id);
  await data.addCustomer(db, "Aling Nena");
  const list = await data.getCustomersWithBalance(db);
  assert.equal(list.length, 1);
  assert.notEqual(list[0].id, id);
  assert.equal(list[0].taken, 0);
});
