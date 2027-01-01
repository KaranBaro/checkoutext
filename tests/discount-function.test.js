import { test } from "node:test";
import assert from "node:assert/strict";
import { cartLinesDiscountsGenerateRun as run } from "../extensions/checkout-ext-discount/src/cart_lines_discounts_generate_run.js";

const input = (overrides = {}) => ({
  cart: {
    cost: { subtotalAmount: { amount: "1500.00" } },
    lines: [
      { id: "gid://shopify/CartLine/1", quantity: 1, attribute: null },
      { id: "gid://shopify/CartLine/2", quantity: 1, attribute: { value: "up_1" } },
    ],
    ...overrides.cart,
  },
  discount: {
    discountClasses: ["PRODUCT", "ORDER"],
    metafield: {
      jsonValue: {
        upsells: { up_1: { percent: 15 } },
        tiers: [
          { minSubtotal: 1000, percent: 5 },
          { minSubtotal: 2000, percent: 10 },
        ],
        tierMessage: "Bulk savings",
      },
    },
    ...overrides.discount,
  },
});

test("discounts only the line added from the upsell", () => {
  const { operations } = run(input());
  const product = operations.find((o) => o.productDiscountsAdd).productDiscountsAdd;
  assert.equal(product.candidates.length, 1);
  assert.deepEqual(product.candidates[0].targets, [{ cartLine: { id: "gid://shopify/CartLine/2" } }]);
  assert.equal(product.candidates[0].value.percentage.value, 15);
});

test("applies the best tier the subtotal reaches", () => {
  const { operations } = run(input());
  const order = operations.find((o) => o.orderDiscountsAdd).orderDiscountsAdd;
  assert.equal(order.candidates[0].value.percentage.value, 5);
  assert.match(order.candidates[0].message, /Bulk savings: 5% off/);

  const big = run(input({ cart: { cost: { subtotalAmount: { amount: "2500" } } } }));
  assert.equal(big.operations.find((o) => o.orderDiscountsAdd).orderDiscountsAdd.candidates[0].value.percentage.value, 10);
});

test("no tier below the first threshold", () => {
  const { operations } = run(input({ cart: { cost: { subtotalAmount: { amount: "999" } } } }));
  assert.equal(operations.some((o) => o.orderDiscountsAdd), false);
});

test("respects discount classes", () => {
  const { operations } = run(input({ discount: { discountClasses: ["ORDER"] } }));
  assert.equal(operations.some((o) => o.productDiscountsAdd), false);
});

test("empty config does nothing", () => {
  const { operations } = run(input({ discount: { metafield: null } }));
  assert.deepEqual(operations, []);
});

test("tiers convert the cart to the store's currency first", () => {
  const order = (amount) =>
    run({
      ...input({ cart: { cost: { subtotalAmount: { amount } } } }),
      presentmentCurrencyRate: "150.0",
    }).operations.find((o) => o.orderDiscountsAdd);
  assert.equal(order("1500.00"), undefined); // 10 in store currency
  assert.equal(order("150000.00").orderDiscountsAdd.candidates[0].value.percentage.value, 5); // 1000
});
