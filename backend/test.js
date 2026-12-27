import assert from "node:assert/strict";
import test from "node:test";
import { getRange } from "./controllers/analyticsController.js";
import { validateProductFields } from "./utils/productValidation.js";

test("product validation rejects a discount price that is not a discount", () => {
  assert.throws(
    () => validateProductFields({ discountPrice: 25 }, { price: 25 }),
    /lower than the regular price/
  );
});

test("product validation accepts a lower discount and rejects invalid stock", () => {
  assert.doesNotThrow(() => validateProductFields({ discountPrice: 12, stocks: 3 }, { price: 20 }));
  assert.throws(() => validateProductFields({ stocks: -1 }), /non-negative whole number/);
});

test("analytics date range rejects reversed and overlong date selections", () => {
  assert.equal(getRange({ from: "2026-02-02", to: "2026-02-01" }), null);
  assert.equal(getRange({ from: "2024-01-01", to: "2026-01-01" }), null);
  assert.ok(getRange({ from: "2026-01-01", to: "2026-01-31" }));
});