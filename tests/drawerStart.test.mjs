import assert from "node:assert/strict";
import { test } from "node:test";

import * as data from "@/db";
import { addItem, newStore } from "./testDb.mjs";

test("no starting cash typed today: 0, and it says so", async () => {
  const db = await newStore();
  assert.equal(await data.getDrawerStart(db), null);
});

test("starting cash is remembered for today and can be changed", async () => {
  const db = await newStore();
  await data.setDrawerStart(db, 500);
  assert.equal(await data.getDrawerStart(db), 500);
  await data.setDrawerStart(db, 0);
  assert.equal(await data.getDrawerStart(db), 0);
});

test("yesterday's starting cash is not used today", async () => {
  const db = await newStore();
  await data.setSetting(db, "drawer_start", JSON.stringify({ day: "2020-01-01", amount: 500 }));
  assert.equal(await data.getDrawerStart(db), null);
});

test("a broken saved value counts as not typed", async () => {
  const db = await newStore();
  for (const bad of ["", "oops", "null", '{"day":1}']) {
    await data.setSetting(db, "drawer_start", bad);
    assert.equal(await data.getDrawerStart(db), null);
  }
});

test("starting cash is not a sale and leaves the closing math alone", async () => {
  const db = await newStore();
  const coke = await addItem(db, "Coke", 38, 30, 10);
  await data.sell(db, coke, 1);
  await data.addService(db, "cashout", "gcash", 500, 10);
  await data.setDrawerStart(db, 1000);
  const today = await data.getSalesTotals(db, 1);
  assert.equal(today.pesos, 38);
  assert.equal(today.cashExpected, -452); // the tester's screenshot
  // 1000 to start with, 452 less now: counting 548 matches
  assert.equal(await data.saveDrawerCount(db, today.cashExpected, 1000, 548), 0);
});
