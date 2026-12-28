import assert from "node:assert/strict";
import { test } from "node:test";

import * as data from "@/db";
import { nextCustomWallet } from "@/services";
import { newStore } from "./testDb.mjs";

test("a removed wallet is gone from the balances, the others stay", async () => {
  const db = await newStore();
  await data.setWalletBalance(db, "gcash", 1000);
  await data.setWalletBalance(db, "custom_1", 500, "Cash on Hand");
  await data.removeWallet(db, "custom_1");
  assert.deepEqual(Object.keys(await data.getWalletBalances(db)), ["gcash"]);
});

test("old records of a removed wallet keep its name, and its id is not used again", async () => {
  const db = await newStore();
  await data.setWalletBalance(db, "custom_1", 500, "Cash on Hand");
  await data.addService(db, "cashin", "custom_1", 100, 5);
  await data.removeWallet(db, "custom_1");
  assert.equal((await data.getServices(db, 1)).length, 1);
  const removed = await data.getRemovedWalletNames(db);
  assert.deepEqual(removed, { custom_1: "Cash on Hand" });
  assert.equal(nextCustomWallet(Object.keys({ ...removed })), "custom_2");
});

test("GCash can be removed and set again", async () => {
  const db = await newStore();
  await data.setWalletBalance(db, "gcash", 1000);
  await data.removeWallet(db, "gcash");
  assert.deepEqual(await data.getWalletBalances(db), {});
  await data.setWalletBalance(db, "gcash", 200);
  assert.equal((await data.getWalletBalances(db)).gcash.balance, 200);
});
