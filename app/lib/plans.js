// Single source of truth for pricing and what each plan unlocks.
// The same handles must be used for the plans you create in the
// Partner Dashboard (Shopify App Pricing). Each plan includes the one below it.
//
// onePageOnly: each offer shows on checkout OR the Thank-you page, not both.
// Checkout-step blocks need Shopify Plus, so other stores use the Thank-you page.

export const PLAN_ORDER = ["starter", "growth", "pro", "premium"];

export const PLANS = {
  starter: {
    handle: "starter",
    name: "Starter",
    price: 7,
    tagline: "Hand-picked upsells on checkout or Thank-you",
    upsell: {
      sources: ["products"],
      maxProducts: 2,
      placements: ["checkout", "thankyou"],
      onePageOnly: true,
      conditions: false,
    },
    discounts: false,
    content: false,
  },
  growth: {
    handle: "growth",
    name: "Growth",
    price: 11,
    tagline: "Smarter upsells on checkout and Thank-you",
    upsell: {
      sources: ["products", "collections", "tags"],
      maxProducts: 8,
      placements: ["checkout", "thankyou"],
      onePageOnly: false,
      conditions: true,
    },
    discounts: false,
    content: false,
  },
  pro: {
    handle: "pro",
    name: "Pro",
    price: 16,
    tagline: "Everything in Growth plus discounts",
    upsell: {
      sources: ["products", "collections", "tags"],
      maxProducts: 8,
      placements: ["checkout", "thankyou"],
      onePageOnly: false,
      conditions: true,
    },
    discounts: true,
    content: false,
  },
  premium: {
    handle: "premium",
    name: "Premium",
    price: 20,
    tagline: "Everything, including messages and banners",
    upsell: {
      sources: ["products", "collections", "tags"],
      maxProducts: 8,
      placements: ["checkout", "thankyou"],
      onePageOnly: false,
      conditions: true,
    },
    discounts: true,
    content: true,
  },
};

export const NO_PLAN = {
  handle: "none",
  name: "No plan",
  price: 0,
  tagline: "",
  upsell: { sources: [], maxProducts: 0, placements: [], onePageOnly: false, conditions: false },
  discounts: false,
  content: false,
};

export const FEATURE_LIST = [
  { label: "Upsells with grid, slider and horizontal scroll layouts", minPlan: "starter" },
  { label: "Recommend hand-picked products", minPlan: "starter" },
  { label: "Upsell products shown per offer", values: { starter: "2", growth: "8", pro: "8", premium: "8" } },
  { label: "Upsells on checkout (Shopify Plus stores) or the Thank-you page", minPlan: "starter" },
  { label: "Show the same offer on both pages", minPlan: "growth" },
  { label: "Recommend from collections and tags", minPlan: "growth" },
  { label: "Show offers only for certain products, collections, tags or cart totals", minPlan: "growth" },
  { label: "Create Shopify discounts and show them at checkout", minPlan: "pro" },
  { label: "Extra % off on upsell items", minPlan: "pro" },
  { label: "Spend-more-save-more tiers", minPlan: "pro" },
  { label: "\"Next order\" code on the Thank-you page", minPlan: "pro" },
  { label: "Custom messages on checkout and Thank-you", minPlan: "premium" },
  { label: "Image banners with links, scheduling", minPlan: "premium" },
];

export function getPlan(handle) {
  return PLANS[handle] || NO_PLAN;
}

export function planIncludes(currentHandle, minHandle) {
  const current = PLAN_ORDER.indexOf(currentHandle);
  const needed = PLAN_ORDER.indexOf(minHandle);
  return current >= 0 && needed >= 0 && current >= needed;
}

/** The cheapest plan that unlocks a feature check, for "Upgrade to X" hints. */
export function cheapestPlanWhere(test) {
  return PLAN_ORDER.map((h) => PLANS[h]).find(test) || null;
}
