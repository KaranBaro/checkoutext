import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANS } from "../app/lib/plans.js";
import { shapeConfig } from "../app/services/config-shape.js";

const upsell = (over = {}) => ({
  id: "u1",
  heading: "Add-ons",
  subheading: "",
  buttonLabel: "Add",
  placement: "both",
  layout: "slider",
  sourceType: "collections",
  sourceItems: JSON.stringify([{ id: "gid://shopify/Collection/1", title: "Mugs" }]),
  maxProducts: 6,
  triggerType: "tags",
  triggerItems: JSON.stringify([{ id: "tea", tag: "tea", title: "tea" }]),
  minSubtotal: 500,
  hideIfInCart: true,
  discountPercent: 10,
  thankYouCode: "AGAIN10",
  ...over,
});

const rows = (over = {}) => ({
  shopRow: { smartDiscount: JSON.stringify({ tiersEnabled: true, tiers: [{ minSubtotal: 1000, percent: 5 }] }) },
  upsells: [upsell()],
  offers: [{ id: "o1", title: "10% off", promoText: "", method: "code", code: "SAVE10", showOn: "checkout", minSubtotal: null }],
  messages: [{ id: "m1", heading: "", body: "Ships in 2 days", tone: "info", placement: "both", minSubtotal: null, startsAt: null, endsAt: null }],
  banners: [{ id: "b1", imageUrl: "https://cdn.shopify.com/x.png", altText: "", heading: "", body: "", linkUrl: "", linkLabel: "", placement: "checkout", startsAt: null, endsAt: null }],
  ...over,
});

test("Premium publishes everything", () => {
  const c = shapeConfig(PLANS.premium, rows());
  assert.equal(c.upsells.length, 1);
  assert.deepEqual(c.upsells[0].pages, ["checkout", "thankyou"]);
  assert.equal(c.upsells[0].discountPercent, 10);
  assert.deepEqual(c.upsells[0].trigger.tags, ["tea"]);
  assert.equal(c.offers.length, 1);
  assert.equal(c.messages.length, 1);
  assert.equal(c.banners.length, 1);
  assert.equal(c.tiers.length, 1);
});

test("downgrade to Starter strips paid features from checkout", () => {
  const c = shapeConfig(PLANS.starter, rows({ upsells: [upsell(), upsell({ id: "u2", sourceType: "products", sourceItems: JSON.stringify([{ id: "gid://shopify/Product/9" }]) })] }));
  // u1 uses collections -> hidden; u2 stays but only on checkout, max 2, no conditions or discounts
  assert.equal(c.upsells.length, 1);
  const u = c.upsells[0];
  assert.equal(u.id, "u2");
  assert.deepEqual(u.pages, ["checkout"]);
  assert.equal(u.maxProducts, 2);
  assert.equal(u.trigger.type, "always");
  assert.equal(u.discountPercent, null);
  assert.equal(u.thankYouCode, null);
  assert.deepEqual(c.offers, []);
  assert.deepEqual(c.messages, []);
  assert.deepEqual(c.banners, []);
  assert.deepEqual(c.tiers, []);
});

test("Growth keeps thank-you upsells but not discounts or content", () => {
  const c = shapeConfig(PLANS.growth, rows());
  assert.deepEqual(c.upsells[0].pages, ["checkout", "thankyou"]);
  assert.equal(c.upsells[0].discountPercent, null);
  assert.deepEqual(c.offers, []);
  assert.deepEqual(c.messages, []);
});

test("Starter keeps one page of a both-pages offer: checkout on Plus, Thank-you otherwise", () => {
  const own = upsell({ sourceType: "products" });
  const pages = (isPlus) => shapeConfig(PLANS.starter, rows({ shopRow: { isPlus }, upsells: [own] })).upsells[0].pages;
  assert.deepEqual(pages(true), ["checkout"]);
  assert.deepEqual(pages(false), ["thankyou"]);
});
