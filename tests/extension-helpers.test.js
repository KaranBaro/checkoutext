/* global globalThis */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { canCompareMinimums, currentPage, isScheduledNow, meetsMinimum, readConfig, absoluteUrl } from "../shared/checkout.js";

beforeEach(() => {
  globalThis.shopify = {
    extension: { target: "purchase.thank-you.block.render" },
    shop: { storefrontUrl: "https://baro.example/" },
    cost: { subtotalAmount: { value: { amount: "800.00", currencyCode: "INR" } } },
    appMetafields: {
      value: [
        { target: { type: "shop" }, metafield: { namespace: "app--123", key: "config", value: JSON.stringify({ upsells: [{ id: "x" }] }) } },
      ],
    },
  };
});

test("reads the published config from the app metafield", () => {
  const c = readConfig();
  assert.equal(c.upsells[0].id, "x");
  assert.deepEqual(c.messages, []);
});

test("bad JSON falls back to an empty config", () => {
  globalThis.shopify.appMetafields.value[0].metafield.value = "{oops";
  assert.deepEqual(readConfig().upsells, []);
});

test("detects the page from the target", () => {
  assert.equal(currentPage(), "thankyou");
  globalThis.shopify.extension.target = "purchase.checkout.block.render";
  assert.equal(currentPage(), "checkout");
});

test("schedule and minimum checks", () => {
  const now = new Date("2026-12-21T10:00:00Z");
  assert.equal(isScheduledNow({ startsAt: "2026-12-22T00:00:00Z" }, now), false);
  assert.equal(isScheduledNow({ endsAt: "2026-12-20T23:59:59Z" }, now), false);
  assert.equal(isScheduledNow({ startsAt: "2026-12-01T00:00:00Z", endsAt: "2026-12-31T23:59:59Z" }, now), true);
  assert.equal(meetsMinimum({ minSubtotal: 1000 }), false);
  assert.equal(meetsMinimum({ minSubtotal: 500 }), true);
});

test("relative links become storefront links", () => {
  assert.equal(absoluteUrl("/collections/sale"), "https://baro.example/collections/sale");
  assert.equal(absoluteUrl("https://x.com"), "https://x.com");
});

test("minimums are only compared in the store's currency", () => {
  const offer = { minSubtotal: 100 };
  assert.equal(canCompareMinimums({ currency: "INR" }), true);
  assert.equal(meetsMinimum(offer, { currency: "INR" }), true);
  assert.equal(canCompareMinimums({ currency: "USD" }), false);
  assert.equal(meetsMinimum(offer, { currency: "USD" }), false);
  assert.equal(meetsMinimum({}, { currency: "USD" }), true);
});
