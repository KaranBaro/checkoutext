import { authenticate, unauthenticated } from "../shopify.server";
import { getShopPlan } from "../services/billing.server";
import { publish } from "../services/publish.server";

/**
 * Treated only as a signal (per Shopify's guidance): re-read the plan from the
 * Partner API and re-publish so checkout matches what the merchant pays for.
 */
export const action = async ({ request }) => {
  const { shop, topic } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);

  try {
    const { admin } = await unauthenticated.admin(shop);
    const { plan } = await getShopPlan(admin, shop, { force: true });
    await publish(admin, shop, plan);
  } catch (error) {
    // Return 200 anyway; the plan is re-checked when the merchant opens the app.
    console.error(`[webhook] plan refresh failed for ${shop}:`, error.message);
  }

  return new Response();
};
