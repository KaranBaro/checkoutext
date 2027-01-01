import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANS, planIncludes } from "../app/lib/plans.js";
import { assertUpsellAllowed, PlanError } from "../app/services/entitlements.server.js";

const base = {
  sourceType: "products",
  placement: "checkout",
  maxProducts: 2,
  triggerType: "always",
  minSubtotal: null,
  discountPercent: null,
  thankYouCode: null,
};

test("Starter: hand-picked products, 2 max, one page per offer", () => {
  assert.doesNotThrow(() => assertUpsellAllowed(PLANS.starter, base));
  assert.throws(() => assertUpsellAllowed(PLANS.starter, { ...base, maxProducts: 3 }), PlanError);
  assert.doesNotThrow(() => assertUpsellAllowed(PLANS.starter, { ...base, placement: "thankyou" }));
  assert.throws(() => assertUpsellAllowed(PLANS.starter, { ...base, placement: "both" }), PlanError);
  assert.throws(() => assertUpsellAllowed(PLANS.starter, { ...base, sourceType: "collections" }), PlanError);
  assert.throws(() => assertUpsellAllowed(PLANS.starter, { ...base, triggerType: "tags" }), PlanError);
});

test("Growth unlocks thank-you, collections, tags and conditions but not discounts", () => {
  const u = { ...base, placement: "both", sourceType: "tags", maxProducts: 8, triggerType: "collections", minSubtotal: 500 };
  assert.doesNotThrow(() => assertUpsellAllowed(PLANS.growth, u));
  assert.throws(() => assertUpsellAllowed(PLANS.growth, { ...u, discountPercent: 10 }), /higher plan/);
  assert.doesNotThrow(() => assertUpsellAllowed(PLANS.pro, { ...u, discountPercent: 10 }));
});

test("upgrade hint names the cheapest plan", () => {
  assert.throws(
    () => assertUpsellAllowed(PLANS.starter, { ...base, placement: "both" }),
    (e) => e.upgradeTo === "Growth",
  );
});

test("plan ladder", () => {
  assert.equal(planIncludes("premium", "pro"), true);
  assert.equal(planIncludes("growth", "pro"), false);
  assert.equal(planIncludes("none", "starter"), false);
  assert.deepEqual(Object.values(PLANS).map((p) => p.price), [7, 11, 16, 20]);
});
