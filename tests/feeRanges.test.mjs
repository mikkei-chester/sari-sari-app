import assert from "node:assert/strict";
import { test } from "node:test";

import { feeFor, readFeeRanges } from "@/services";

const ranges = [
  { upTo: 250, fee: 5 },
  { upTo: 500, fee: 10 },
];

test("no ranges: the per 500 rule, as before", () => {
  assert.equal(feeFor(500, 10, []), 10);
  assert.equal(feeFor(1200, 10, []), 30);
});

test("a range gives its own fee, up to and including its amount", () => {
  assert.equal(feeFor(1, 10, ranges), 5);
  assert.equal(feeFor(250, 10, ranges), 5);
  assert.equal(feeFor(251, 10, ranges), 10);
  assert.equal(feeFor(500, 10, ranges), 10);
});

test("above the last range: the per 500 rule", () => {
  assert.equal(feeFor(501, 10, ranges), 20);
});

test("no amount, no fee", () => {
  assert.equal(feeFor(0, 10, ranges), 0);
  assert.equal(feeFor(NaN, 10, ranges), 0);
});

test("saved ranges are read smallest first, and bad ones are left out", () => {
  const saved = JSON.stringify([{ upTo: 500, fee: 10 }, { upTo: 250, fee: 5 }, { upTo: 0, fee: 3 }, { upTo: 100 }, null]);
  assert.deepEqual(readFeeRanges(saved), ranges);
  assert.deepEqual(readFeeRanges(null), []);
  assert.deepEqual(readFeeRanges("oops"), []);
  assert.deepEqual(readFeeRanges("{}"), []);
});
