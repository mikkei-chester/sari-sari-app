import assert from "node:assert/strict";
import { test } from "node:test";

import { messengerLink, reportMessage } from "@/report";

const phone = { version: "1.11.0", build: "16", system: "Android 15", model: "Infinix X6851" };

test("the message says which Sarry and which Android, and leaves room to write", () => {
  const text = reportMessage("problem", phone);
  assert.match(text, /1\.11\.0/);
  assert.match(text, /16/);
  assert.match(text, /Android 15/);
  assert.match(text, /Infinix X6851/);
  assert.notEqual(text, reportMessage("idea", phone));
});

test("an iPhone says iOS, not Android", () => {
  const text = reportMessage("problem", { ...phone, system: "iOS 26.1", model: "iPhone" });
  assert.match(text, /iOS 26\.1 · iPhone/);
  assert.doesNotMatch(text, /Android/);
});

test("the Messenger link goes to Sarry's page with the message filled in", () => {
  const url = new URL(messengerLink("Hi & bye?\nLine 2"));
  assert.equal(url.host, "m.me");
  assert.equal(url.pathname, "/61596296861885");
  assert.equal(url.searchParams.get("text"), "Hi & bye?\nLine 2");
});
