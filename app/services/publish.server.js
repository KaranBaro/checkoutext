/**
 * Publishes what the extensions need into one shop metafield ($app:config)
 * and keeps the app's discount function configuration in sync.
 *
 * Extensions read the metafield directly (no network call from checkout), so
 * checkout stays fast and keeps working even if the app server is down.
 * Everything is filtered by the shop's plan here, so the metafield never
 * contains a feature the merchant isn't paying for.
 */
import prisma from "../db.server";
import { gql, throwOnUserErrors } from "./admin.server.js";
import { shapeConfig } from "./config-shape.js";

export const CONFIG_METAFIELD = { namespace: "$app", key: "config" };
const FUNCTION_HANDLE = "checkout-ext-discount";

const SET_METAFIELDS = `#graphql
  mutation CheckoutExtSetMetafields($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { id }
      userErrors { field message }
    }
  }
`;

const CREATE_SMART_DISCOUNT = `#graphql
  mutation CheckoutExtCreateSmartDiscount($discount: DiscountAutomaticAppInput!) {
    discountAutomaticAppCreate(automaticAppDiscount: $discount) {
      automaticAppDiscount { discountId }
      userErrors { field message }
    }
  }
`;

export async function buildCheckoutConfig(shopDomain, plan) {
  const [shopRow, upsells, offers, messages, banners] = await Promise.all([
    prisma.shop.findUnique({ where: { shop: shopDomain } }),
    prisma.upsell.findMany({ where: { shop: shopDomain, status: "active" }, orderBy: { position: "asc" } }),
    plan.discounts
      ? prisma.offer.findMany({ where: { shop: shopDomain, status: "active" }, orderBy: { createdAt: "asc" } })
      : [],
    plan.content
      ? prisma.message.findMany({ where: { shop: shopDomain, status: "active" }, orderBy: { position: "asc" } })
      : [],
    plan.content
      ? prisma.banner.findMany({ where: { shop: shopDomain, status: "active" }, orderBy: { position: "asc" } })
      : [],
  ]);

  return shapeConfig(plan, { shopRow, upsells, offers, messages, banners });
}

async function shopIdentity(admin) {
  const data = await gql(admin, `#graphql
    query CheckoutExtShopIdentity { shop { id currencyCode } }`);
  return data.shop;
}

/** Re-publishes everything. Call after any save, delete or plan change. */
export async function publish(admin, shopDomain, plan) {
  const { id: ownerId, currencyCode } = await shopIdentity(admin);
  // Minimums are typed in the store's currency; checkout blocks need to know it.
  const config = { ...(await buildCheckoutConfig(shopDomain, plan)), currency: currencyCode };

  const data = await gql(admin, SET_METAFIELDS, {
    metafields: [
      {
        ownerId,
        ...CONFIG_METAFIELD,
        type: "json",
        value: JSON.stringify(config),
      },
    ],
  });
  throwOnUserErrors(data.metafieldsSet, "Publishing to checkout");

  await syncSmartDiscount(admin, shopDomain, plan, config);
  return config;
}

/**
 * The discount function handles two app-only discounts:
 *  - extra % off an upsell item added from an offer (line attribute _cext_upsell)
 *  - spend-more-save-more tiers on the order subtotal
 * Its settings live in a metafield on one automatic app discount, created the
 * first time the merchant uses either feature.
 */
async function syncSmartDiscount(admin, shopDomain, plan, config) {
  const shop = await prisma.shop.findUnique({ where: { shop: shopDomain } });

  const functionConfig = {
    upsells: Object.fromEntries(
      config.upsells
        .filter((u) => u.discountPercent > 0 && u.pages.includes("checkout"))
        .map((u) => [u.id, { percent: Math.min(100, u.discountPercent) }]),
    ),
    tiers: config.tiers,
    tierMessage: config.tierMessage,
  };

  const needed = Object.keys(functionConfig.upsells).length > 0 || functionConfig.tiers.length > 0;
  if (!needed && !shop?.smartDiscountGid) return;

  const metafield = {
    namespace: "$app",
    key: "function-configuration",
    type: "json",
    value: JSON.stringify(functionConfig),
  };

  if (shop?.smartDiscountGid) {
    const data = await gql(admin, SET_METAFIELDS, {
      metafields: [{ ownerId: shop.smartDiscountGid, ...metafield }],
    });
    const errors = data.metafieldsSet.userErrors;
    if (!errors.length) return;
    // The merchant probably deleted the discount in Shopify admin; recreate it.
    console.warn("[publish] smart discount missing, recreating:", errors[0].message);
  }

  if (!needed) return;

  const data = await gql(admin, CREATE_SMART_DISCOUNT, {
    discount: {
      title: "Checkout EXT smart discounts",
      functionHandle: FUNCTION_HANDLE,
      discountClasses: ["PRODUCT", "ORDER"],
      startsAt: new Date().toISOString(),
      combinesWith: { productDiscounts: true, orderDiscounts: false, shippingDiscounts: true },
      metafields: [metafield],
    },
  });
  throwOnUserErrors(data.discountAutomaticAppCreate, "Creating smart discount");

  await prisma.shop.update({
    where: { shop: shopDomain },
    data: { smartDiscountGid: data.discountAutomaticAppCreate.automaticAppDiscount.discountId },
  });
}
