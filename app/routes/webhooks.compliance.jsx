import { authenticate } from "../shopify.server";
import db from "../db.server";

/**
 * Mandatory privacy webhooks. Checkout EXT stores no customer data, so
 * customer requests need no action; shop/redact erases everything for the shop.
 */
export const action = async ({ request }) => {
  const { shop, topic } = await authenticate.webhook(request);
  console.log(`Received ${topic} compliance webhook for ${shop}`);

  if (topic === "SHOP_REDACT" || topic === "shop/redact") {
    await db.$transaction([
      db.upsell.deleteMany({ where: { shop } }),
      db.offer.deleteMany({ where: { shop } }),
      db.message.deleteMany({ where: { shop } }),
      db.banner.deleteMany({ where: { shop } }),
      db.shop.deleteMany({ where: { shop } }),
      db.session.deleteMany({ where: { shop } }),
    ]);
  }

  return new Response();
};
