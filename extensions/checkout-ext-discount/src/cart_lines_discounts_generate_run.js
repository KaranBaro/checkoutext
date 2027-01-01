// @ts-check
/**
 * Checkout EXT smart discounts.
 *
 * Config (discount metafield $app:function-configuration), written by the app:
 * {
 *   upsells: { [upsellId]: { percent } },   // extra % off lines added from that upsell
 *   tiers: [{ minSubtotal, percent }],       // order % off, best tier reached wins
 *   tierMessage: "Spend more, save more"
 * }
 * Upsell lines are recognised by the hidden line attribute _cext_upsell that
 * the checkout extension sets when the customer clicks Add.
 */

const NO_CHANGES = { operations: [] };

/**
 * @param {any} input
 * @returns {{ operations: any[] }}
 */
export function cartLinesDiscountsGenerateRun(input) {
  const config = input?.discount?.metafield?.jsonValue || {};
  const classes = input?.discount?.discountClasses || [];
  const lines = input?.cart?.lines || [];
  if (!lines.length) return NO_CHANGES;

  const operations = [];

  if (classes.includes("PRODUCT") && config.upsells) {
    const candidates = [];
    for (const line of lines) {
      const upsellId = line.attribute?.value;
      const rule = upsellId ? config.upsells[upsellId] : null;
      const percent = Number(rule?.percent);
      if (!rule || !(percent > 0)) continue;
      candidates.push({
        message: `${trim(percent)}% off`,
        targets: [{ cartLine: { id: line.id } }],
        value: { percentage: { value: Math.min(100, percent) } },
      });
    }
    if (candidates.length) {
      operations.push({ productDiscountsAdd: { candidates, selectionStrategy: "ALL" } });
    }
  }

  if (classes.includes("ORDER") && Array.isArray(config.tiers) && config.tiers.length) {
    // The cart is in the shopper's currency; tiers are in the store's currency.
    const rate = Number(input?.presentmentCurrencyRate) || 1;
    const subtotal = Number(input?.cart?.cost?.subtotalAmount?.amount ?? 0) / rate;
    const reached = config.tiers
      .filter((t) => Number(t.percent) > 0 && subtotal >= Number(t.minSubtotal))
      .sort((a, b) => Number(b.percent) - Number(a.percent))[0];

    if (reached) {
      operations.push({
        orderDiscountsAdd: {
          candidates: [
            {
              message: `${config.tierMessage || "Spend more, save more"}: ${trim(reached.percent)}% off`,
              targets: [{ orderSubtotal: { excludedCartLineIds: [] } }],
              value: { percentage: { value: Math.min(100, Number(reached.percent)) } },
            },
          ],
          selectionStrategy: "FIRST",
        },
      });
    }
  }

  return { operations };
}

function trim(n) {
  return String(Number(n)).replace(/\.0+$/, "");
}
