import assert from "node:assert/strict";
import { test } from "node:test";

import * as data from "@/db";
import { monthOf } from "@/dateBounds";
import { addItem, newStore } from "./testDb.mjs";

const month = monthOf(new Date());

test("a take lowers the stock and is not a sale", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 10);
  await data.takeForHome(db, coke.id, 3);
  assert.equal((await data.getProductById(db, coke.id)).stock, 7);
  const totals = await data.getMonthTotals(db, month);
  assert.equal(totals.pesos, 0);
  assert.equal(totals.items, 0);
  assert.equal(totals.profit, 0);
  assert.equal(totals.cashExpected, 0);
});

test("can't take more than the stock, and nothing changes", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 2);
  await assert.rejects(data.takeForHome(db, coke.id, 3), /Only 2 in stock/);
  assert.equal((await data.getProductById(db, coke.id)).stock, 2);
  assert.equal((await data.getMonthOwnUse(db, month)).pieces, 0);
});

test("the month adds up takes at puhunan, and counts pieces without one", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 10);
  const ice = await addItem(db, "Ice", 5, null, 10);
  await data.takeForHome(db, coke.id, 2);
  await data.takeForHome(db, ice.id, 4);
  assert.deepEqual(await data.getMonthOwnUse(db, month), { pieces: 6, cost: 30, piecesWithoutCost: 4 });
});

test("the month's takes leave out expired pull-outs and other months", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 10);
  await data.pullOut(db, coke.id, 2, "2026-01-01");
  const old = await data.takeForHome(db, coke.id, 1);
  await db.runAsync("UPDATE pull_outs SET pulled_at = '2020-05-10 04:00:00' WHERE id = ?", old);
  assert.equal((await data.getMonthOwnUse(db, month)).pieces, 0);
  assert.equal((await data.getMonthOwnUse(db, "2020-05")).pieces, 1);
});

test("undo puts the pieces back and forgets the take", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 10);
  const takeId = await data.takeForHome(db, coke.id, 3);
  await data.undoPullOut(db, takeId);
  assert.equal((await data.getProductById(db, coke.id)).stock, 10);
  assert.equal((await data.getMonthOwnUse(db, month)).pieces, 0);
});

test("a take is not counted as an expired batch", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 20, 15, 10);
  await data.takeForHome(db, coke.id, 3);
  assert.deepEqual(await data.getPulledBatches(db, coke.id), []);
});
