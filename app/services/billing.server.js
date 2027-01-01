/**
 * Plan gating with Shopify App Pricing.
 *
 * Shopify hosts plan selection and charging. Following Shopify's guidance we
 * read the plan the merchant actually pays for from the Partner API
 * `activeSubscription` query, not from billing.check() or the
 * app_subscriptions/update webhook (those reflect the charge, which can run
 * ahead of what the merchant pays). The result is cached on the Shop row.
 *
 * Env:
 *   PARTNER_ORG_ID       Partner organization ID (number in the Partner Dashboard URL)
 *   PARTNER_API_TOKEN    Partner API client token with the "Manage apps" permission
 *   SHOPIFY_APP_GID      gid://shopify/App/<id> of this app
 *   APP_HANDLE           app handle used in the plan selection URL (default "checkout-ext")
 *   DEV_PLAN             optional: force a plan handle while developing
 */
import prisma from "../db.server";
import { gql, adminUrl } from "./admin.server";
import { PLANS, getPlan } from "../lib/plans";

// Only confirmed, active plans are cached (Shopify suggests about 5 minutes).
const PLAN_CACHE_MINUTES = 5;
const PARTNER_API_VERSION = "2026-07";

const SHOP_INFO = `#graphql
  query CheckoutExtShopInfo {
    shop {
      id
      plan { partnerDevelopment shopifyPlus }
    }
  }
`;

const ACTIVE_SUBSCRIPTION = `
  query ActiveSubscription($appId: ID!, $shopId: ID!) {
    activeSubscription(appId: $appId, shopId: $shopId) {
      cancelAtEndOfCycle
      trialEndsAt
      currentBillingCycle { endTime }
      items {
        handle
        price { __typename ... on FlatRatePrice { amount } }
      }
    }
  }
`;

async function fetchActiveSubscription(shopGid) {
  const orgId = process.env.PARTNER_ORG_ID;
  const token = process.env.PARTNER_API_TOKEN;
  const appId = process.env.SHOPIFY_APP_GID;

  if (!orgId || !token || !appId) {
    throw new Error(
      "Billing is not configured: set PARTNER_ORG_ID, PARTNER_API_TOKEN and SHOPIFY_APP_GID",
    );
  }

  const res = await fetch(
    `https://partners.shopify.com/${orgId}/api/${PARTNER_API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": token,
      },
      body: JSON.stringify({
        query: ACTIVE_SUBSCRIPTION,
        variables: { appId, shopId: shopGid },
      }),
    },
  );

  if (!res.ok) throw new Error(`Partner API returned ${res.status}`);
  const body = await res.json();
  if (body.errors?.length) {
    throw new Error(body.errors.map((e) => e.message).join("; "));
  }
  return body.data?.activeSubscription ?? null;
}

/** Matches a subscription item to one of our plans by handle and price. */
function planFromSubscription(subscription) {
  if (!subscription) return "none";
  for (const item of subscription.items || []) {
    const plan = PLANS[item.handle];
    if (!plan) continue;
    const amount = Number(item.price?.amount);
    // A $0 price is fine during a trial; otherwise the price should match.
    if (!Number.isFinite(amount) || amount === 0 || amount >= plan.price - 0.01) {
      return plan.handle;
    }
  }
  return "none";
}

/**
 * Returns { handle, plan, isPlus, isDevStore, trialEndsAt } for the shop.
 * Pass { force: true } to bypass the cache (after the merchant changes plan).
 */
export async function getShopPlan(admin, shopDomain, { force = false } = {}) {
  let row = await prisma.shop.findUnique({ where: { shop: shopDomain } });

  const fresh =
    row?.planCheckedAt &&
    row.planHandle !== "none" &&
    Date.now() - row.planCheckedAt.getTime() < PLAN_CACHE_MINUTES * 60_000;

  // A DEV_PLAN override takes effect immediately, not after the cache expires.
  const devPlan = process.env.DEV_PLAN && PLANS[process.env.DEV_PLAN] ? process.env.DEV_PLAN : null;
  const devPlanChanged = devPlan && row && row.planHandle !== devPlan;

  if (row && fresh && !force && !devPlanChanged) return describe(row);

  const data = await gql(admin, SHOP_INFO);
  const shopGid = data.shop.id;
  const isPlus = Boolean(data.shop.plan?.shopifyPlus);
  const isDevStore = Boolean(data.shop.plan?.partnerDevelopment);

  let planHandle = row?.planHandle || "none";
  let trialEndsAt = row?.trialEndsAt || null;
  let confirmed = true;

  if (devPlan) {
    planHandle = devPlan;
  } else {
    try {
      const subscription = await fetchActiveSubscription(shopGid);
      planHandle = planFromSubscription(subscription);
      trialEndsAt = subscription?.trialEndsAt ? new Date(subscription.trialEndsAt) : null;
    } catch (error) {
      // Keep the last known plan so a Partner API hiccup never locks a
      // paying merchant out, and don't cache it, so the next page load retries.
      confirmed = false;
      console.error("[billing] activeSubscription failed:", error.message);
    }
  }

  const planCheckedAt = confirmed ? new Date() : null;
  row = await prisma.shop.upsert({
    where: { shop: shopDomain },
    create: { shop: shopDomain, shopGid, planHandle, trialEndsAt, isPlus, isDevStore, planCheckedAt },
    update: { shopGid, planHandle, trialEndsAt, isPlus, isDevStore, planCheckedAt },
  });

  return describe(row);
}

function describe(row) {
  return {
    handle: row.planHandle,
    plan: getPlan(row.planHandle),
    isPlus: row.isPlus,
    isDevStore: row.isDevStore,
    trialEndsAt: row.trialEndsAt,
  };
}

/** Shopify-hosted plan selection page. Open it with target="_top". */
export function pricingPageUrl(shopDomain) {
  const appHandle = process.env.APP_HANDLE || "checkout-ext";
  return adminUrl(shopDomain, `/charges/${appHandle}/pricing_plans`);
}

export async function markPlanStale(shopDomain) {
  await prisma.shop.updateMany({
    where: { shop: shopDomain },
    data: { planCheckedAt: null },
  });
}
