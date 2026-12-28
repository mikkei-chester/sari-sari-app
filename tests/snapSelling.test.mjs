import assert from "node:assert/strict";
import { test } from "node:test";

import { snapSellsItself } from "@/snapSelling";

test("Snap never sells by itself, whatever this phone saved before", () => {
  for (const saved of [null, "1", "0"]) {
    assert.equal(snapSellsItself(saved), false);
  }
});
