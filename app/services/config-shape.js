/**
 * Pure function (no database access) that turns saved rows into the
 * plan-filtered JSON the checkout extensions read. Kept separate so it can be
 * unit-tested.
 */
import { parseJson } from "./admin.server.js";
import { allowedPlacements } from "./entitlements.server.js";

const ids = (items) => (items || []).map((i) => i.id).filter(Boolean);
const tags = (items) => (items || []).map((i) => i.tag || i.id).filter(Boolean);
const toPages = (placement) =>
  placement === "both" ? ["checkout", "thankyou"] : placement === "none" ? [] : [placement];

/** Pure: turns DB rows into the plan-filtered config the extensions read. */
export function shapeConfig(plan, { shopRow, upsells, offers, messages, banners }) {
  const publishedUpsells = upsells
    .map((u) => {
      const pages = allowedPlacements(plan, u.placement, shopRow?.isPlus);
      if (!pages.length || !plan.upsell.sources.includes(u.sourceType)) return null;
      const sourceItems = parseJson(u.sourceItems, []);
      const triggerItems = parseJson(u.triggerItems, []);
      const conditions = plan.upsell.conditions;
      return {
        id: u.id,
        heading: u.heading,
        subheading: u.subheading,
        buttonLabel: u.buttonLabel || "Add",
        pages,
        layout: ["grid", "slider", "scroll"].includes(u.layout) ? u.layout : "grid",
        source: {
          type: u.sourceType,
          ids: u.sourceType === "tags" ? [] : ids(sourceItems),
          tags: u.sourceType === "tags" ? tags(sourceItems) : [],
        },
        maxProducts: Math.max(1, Math.min(u.maxProducts, plan.upsell.maxProducts)),
        trigger: conditions
          ? {
              type: u.triggerType,
              ids: u.triggerType === "tags" ? [] : ids(triggerItems),
              tags: u.triggerType === "tags" ? tags(triggerItems) : [],
              minSubtotal: u.minSubtotal ?? null,
            }
          : { type: "always", ids: [], tags: [], minSubtotal: null },
        hideIfInCart: u.hideIfInCart,
        discountPercent: plan.discounts ? u.discountPercent ?? null : null,
        thankYouCode: plan.discounts ? u.thankYouCode || null : null,
      };
    })
    .filter(Boolean);

  const smart = parseJson(shopRow?.smartDiscount, {});
  const tiers =
    plan.discounts && smart.tiersEnabled
      ? (smart.tiers || []).filter((t) => t.minSubtotal > 0 && t.percent > 0).sort((a, b) => a.minSubtotal - b.minSubtotal)
      : [];

  return {
    v: 1,
    tiers,
    tierMessage: smart.tierMessage || "Spend more, save more",
    plan: plan.handle,
    maxProducts: plan.upsell.maxProducts,
    upsells: publishedUpsells,
    offers: (plan.discounts ? offers : [])
      .filter((o) => toPages(o.showOn).length)
      .map((o) => ({
        id: o.id,
        title: o.title,
        text: o.promoText,
        code: o.method === "code" ? o.code : null,
        pages: toPages(o.showOn),
        minSubtotal: o.minSubtotal ?? null,
      })),
    messages: (plan.content ? messages : []).map((m) => ({
      id: m.id,
      heading: m.heading,
      body: m.body,
      tone: m.tone,
      pages: toPages(m.placement),
      minSubtotal: m.minSubtotal ?? null,
      startsAt: m.startsAt?.toISOString() ?? null,
      endsAt: m.endsAt?.toISOString() ?? null,
    })),
    banners: (plan.content ? banners : []).map((b) => ({
      id: b.id,
      imageUrl: b.imageUrl,
      aspectRatio: b.imageRatio ? String(b.imageRatio) : "3",
      altText: b.altText,
      heading: b.heading,
      body: b.body,
      linkUrl: b.linkUrl,
      linkLabel: b.linkLabel,
      pages: toPages(b.placement),
      startsAt: b.startsAt?.toISOString() ?? null,
      endsAt: b.endsAt?.toISOString() ?? null,
    })),
  };
}

