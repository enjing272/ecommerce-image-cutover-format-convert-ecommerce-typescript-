import test from "node:test";
import assert from "node:assert/strict";
import { chooseReceiptState } from "./checkout_service.ts";

test("AVIF orders stay queued while WebP orders can issue a receipt", () => {
  assert.equal(chooseReceiptState("webp"), "ready");
  assert.equal(chooseReceiptState("avif"), "queued");
});
