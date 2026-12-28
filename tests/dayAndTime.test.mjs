import assert from "node:assert/strict";
import { test } from "node:test";

import { dayAndTime } from "../src/dates.ts";

test("a saved time reads the way people say it", () => {
  assert.equal(dayAndTime("2026-12-22 02:50:10"), "Dec 22, 2026 · 2:50 AM");
  assert.equal(dayAndTime("2026-12-12 21:32:00"), "Dec 12, 2026 · 9:32 PM");
});

test("midnight and noon are 12, not 0", () => {
  assert.equal(dayAndTime("2026-01-01 00:05:00"), "Jan 1, 2026 · 12:05 AM");
  assert.equal(dayAndTime("2026-01-01 12:00:00"), "Jan 1, 2026 · 12:00 PM");
});
